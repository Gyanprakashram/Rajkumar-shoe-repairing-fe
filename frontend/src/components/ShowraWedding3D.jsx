import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import brideReference from '../assets/images/showra-bride.webp';
import groomReference from '../assets/images/showra-groom.webp';
import jutiReference from '../assets/images/showra-juti.jpg';
import mojriReference from '../assets/images/showra-mojri.jpg';

const load=src=>new Promise((resolve,reject)=>{
 const image=new Image();
 image.onload=()=>resolve(image);
 image.onerror=()=>reject(new Error('The 3D reference image could not be loaded.'));
 image.src=src;
});

function pixels(image,width){
 const canvas=document.createElement('canvas');
 canvas.width=width;
 canvas.height=Math.round(width*image.height/image.width);
 const context=canvas.getContext('2d',{willReadFrequently:true});
 context.drawImage(image,0,0,canvas.width,canvas.height);
 return {canvas,context,data:context.getImageData(0,0,canvas.width,canvas.height)};
}

function toHsl(r,g,b){
 r/=255;g/=255;b/=255;
 const max=Math.max(r,g,b),min=Math.min(r,g,b),light=(max+min)/2,diff=max-min;
 if(!diff)return [0,0,light];
 const hue=max===r?(g-b)/diff+(g<b?6:0):max===g?(b-r)/diff+2:(r-g)/diff+4;
 return [hue*60,diff/(1-Math.abs(2*light-1)),light];
}

function toRgb(h,s,l){
 const channel=n=>{
  const k=(n+h/30)%12;
  return 255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)));
 };
 return [channel(0),channel(8),channel(4)];
}

function hexToHsl(hex){
 const value=hex.replace('#','');
 const r=parseInt(value.slice(0,2),16),g=parseInt(value.slice(2,4),16),b=parseInt(value.slice(4,6),16);
 return toHsl(r,g,b);
}

function cutOut(image){
 const {canvas,context,data}=pixels(image,Math.min(700,image.width));
 const pixelsData=data.data,width=canvas.width,height=canvas.height;
 if(pixelsData[3]<20)return canvas;
 const seen=new Uint8Array(width*height),stack=[];
 const visit=(index,from)=>{
  if(seen[index])return;
  const a=index*4,b=from*4;
  if(Math.abs(pixelsData[a]-pixelsData[b])+Math.abs(pixelsData[a+1]-pixelsData[b+1])+Math.abs(pixelsData[a+2]-pixelsData[b+2])>16)return;
  seen[index]=1;stack.push(index);
 };
 for(let x=0;x<width;x++){visit(x,x);visit((height-1)*width+x,(height-1)*width+x);}
 for(let y=0;y<height;y++){visit(y*width,y*width);visit(y*width+width-1,y*width+width-1);}
 let count=0;
 while(stack.length){
  const index=stack.pop(),x=index%width;
  count++;
  if(x>0)visit(index-1,index);
  if(x<width-1)visit(index+1,index);
  if(index>=width)visit(index-width,index);
  if(index<width*(height-1))visit(index+width,index);
 }
 if(count>width*height*.15&&count<width*height*.82){
  for(let index=0;index<width*height;index++)if(seen[index])pixelsData[index*4+3]=0;
  const done=new Uint8Array(width*height);
  for(let first=0;first<width*height;first++){
   if(done[first]||!pixelsData[first*4+3])continue;
   const part=[first];
   done[first]=1;
   for(let n=0;n<part.length;n++){
    const index=part[n],x=index%width;
    [x>0?index-1:-1,x<width-1?index+1:-1,index-width,index+width].forEach(next=>{
     if(next>=0&&next<width*height&&!done[next]&&pixelsData[next*4+3]){
      done[next]=1;part.push(next);
     }
    });
   }
   if(part.length<width*height*.005)part.forEach(index=>{pixelsData[index*4+3]=0;});
  }
  context.putImageData(data,0,0);
 }
 return canvas;
}

function figure(canvas){
 const columns=180,rows=280;
 const small=document.createElement('canvas');
 small.width=columns+1;small.height=rows+1;
 const context=small.getContext('2d',{willReadFrequently:true});
 context.drawImage(canvas,0,0,columns+1,rows+1);
 const source=context.getImageData(0,0,columns+1,rows+1).data;
 const height=Math.min(4.6,(3.4*canvas.height)/canvas.width);
 const width=(height*canvas.width)/canvas.height;
 const widthWithOne=columns+1,total=widthWithOne*(rows+1);
 const distance=new Float32Array(total).map((_,index)=>source[index*4+3]>100?1e3:0);
 const relax=(index,x,dx,dy)=>{
  const next=index+dy*widthWithOne+dx;
  if(x+dx>=0&&x+dx<=columns&&next>=0&&next<total)
   distance[index]=Math.min(distance[index],distance[next]+Math.hypot(dx,dy));
 };
 for(let index=0;index<total;index++)
  [[-1,0],[0,-1],[-1,-1],[1,-1]].forEach(([x,y])=>relax(index,index%widthWithOne,x,y));
 for(let index=total-1;index>=0;index--)
  [[1,0],[0,1],[1,1],[-1,1]].forEach(([x,y])=>relax(index,index%widthWithOne,x,y));
 const radius=28;
 let depth=distance.map(value=>.36*Math.sqrt(1-Math.pow(1-Math.min(value,radius)/radius,2)));
 for(let pass=0;pass<24;pass++)
  depth=depth.map((value,index)=>(value*4+(depth[index-1]??value)+(depth[index+1]??value)+(depth[index-widthWithOne]??value)+(depth[index+widthWithOne]??value))/8);
 depth=depth.map((value,index)=>value*Math.min(1,Math.max(0,distance[index]-3)/10));

 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.flipY=true;
 texture.anisotropy=8;
 const group=new THREE.Group();
 [[1,0xffffff],[-.8,0xb8b0ac]].forEach(([side,tint])=>{
  const geometry=new THREE.PlaneGeometry(width,height,columns,rows);
  const positions=geometry.attributes.position;
  for(let index=0;index<positions.count;index++)positions.setZ(index,depth[index]*side);
  group.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
   map:texture,color:new THREE.Color(tint).convertSRGBToLinear(),
   alphaTest:.6,toneMapped:false,
   side:side>0?THREE.FrontSide:THREE.BackSide
  })));
 });
 const wallVertices=[],wallUvs=[];
 const addWall=(x0,y0,z0,x1,y1,z1,x2,y2,z2,x3,y3,z3)=>{
  wallVertices.push(x0,y0,z0,x1,y1,z1,x2,y2,z2,x0,y0,z0,x2,y2,z2,x3,y3,z3);
  const uv=(x,y)=>[(x/width)+.5,.5-(y/height)];
  const [uv0,uv1,uv2,uv3]=[uv(x0,y0),uv(x1,y1),uv(x2,y2),uv(x3,y3)];
  wallUvs.push(...uv0,...uv1,...uv2,...uv0,...uv2,...uv3);
 };
 const cellWidth=width/columns,cellHeight=height/rows;
 for(let row=0;row<rows;row++){
  for(let column=0;column<columns;column++){
  const index=row*(columns+1)+column;
  if(source[index*4+3]<=100)continue;
  const opaqueLeft=column>0&&source[(row*(columns+1)+column-1)*4+3]>100;
  const opaqueRight=column<columns-1&&source[(row*(columns+1)+column+1)*4+3]>100;
  const opaqueTop=row>0&&source[((row-1)*(columns+1)+column)*4+3]>100;
  const opaqueBottom=row<rows-1&&source[((row+1)*(columns+1)+column)*4+3]>100;
  if(opaqueLeft&&opaqueRight&&opaqueTop&&opaqueBottom)continue;
  const x=(column/columns-.5)*width;
  const y=(.5-row/rows)*height;
  const x0=x-cellWidth*.6,x1=x+cellWidth*.6;
  const y0=y-cellHeight*.6,y1=y+cellHeight*.6;
  const front=depth[index],back=depth[index]*-.8;
  if(!opaqueLeft)addWall(x0,y0,front,x0,y1,front,x0,y1,back,x0,y0,back);
  if(!opaqueRight)addWall(x1,y0,front,x1,y0,back,x1,y1,back,x1,y1,front);
  if(!opaqueTop)addWall(x0,y1,front,x1,y1,front,x1,y1,back,x0,y1,back);
  if(!opaqueBottom)addWall(x0,y0,front,x0,y0,back,x1,y0,back,x1,y0,front);
  }
 }
 if(wallVertices.length){
  const wallGeometry=new THREE.BufferGeometry();
  wallGeometry.setAttribute('position',new THREE.Float32BufferAttribute(wallVertices,3));
   wallGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(wallUvs,2));
  wallGeometry.computeVertexNormals();
  group.add(new THREE.Mesh(wallGeometry,new THREE.MeshBasicMaterial({
  map:texture,alphaTest:.6,side:THREE.DoubleSide,toneMapped:false
  })));
 }
 group.position.y=height/2;
 return {group,height,width};
}

function recolourShoe(image,color,kind){
 const {canvas,context,data}=pixels(image,image.width);
 const values=data.data;
 const [targetHue,targetSat,targetLight]=hexToHsl(color);
 for(let index=0;index<values.length;index+=4){
  const [hue,saturation,light]=toHsl(values[index],values[index+1],values[index+2]);
  const normalizedHue=hue>180?hue-360:hue;
  let mix=0;
  if(kind==='juti'){
   mix=Math.min(1,Math.max(0,(14-normalizedHue)/8))*Math.min(1,Math.max(0,(saturation-.4)/.2))*(normalizedHue>-35?1:0);
  }else{
   mix=Math.min(1,Math.max(0,(light-.42)/.18))*Math.min(1,Math.max(0,(.28-saturation)/.16))*Math.min(1,Math.max(0,(65-hue)/25));
  }
  if(!mix)continue;
  const rgb=toRgb(targetHue,targetSat,Math.min(.9,light*Math.min(2,Math.max(.6,targetLight/.27))));
  for(let channel=0;channel<3;channel++)
   values[index+channel]+=(rgb[channel]-values[index+channel])*mix;
 }
 context.putImageData(data,0,0);
 return canvas.toDataURL(kind==='juti'?'image/jpeg':'image/jpeg',.92);
}

function recolourOutfit(image,color,kind){
 const {canvas,context,data}=pixels(image,image.width);
 const values=data.data;
 const [targetHue,targetSat,targetLight]=hexToHsl(color);
 for(let index=0;index<values.length;index+=4){
  const [hue,saturation,light]=toHsl(values[index],values[index+1],values[index+2]);
  const normalizedHue=hue>180?hue-360:hue;
  let mix=0;
  if(kind==='female'){
   mix=Math.min(1,Math.max(0,(14-normalizedHue)/8))*Math.min(1,Math.max(0,(saturation-.35)/.18))*(normalizedHue>-35?1:0);
  }else{
   const redMix=Math.min(1,Math.max(0,(14-normalizedHue)/8))*Math.min(1,Math.max(0,(saturation-.35)/.18))*(normalizedHue>-35?1:0);
   const ivoryMix=Math.min(1,Math.max(0,(light-.72)/.12))*Math.min(1,Math.max(0,(.25-saturation)/.14))*Math.min(1,Math.max(0,(65-hue)/25));
   mix=Math.max(redMix,ivoryMix);
  }
  if(!mix)continue;
  const rgb=toRgb(targetHue,targetSat,Math.min(.9,light*Math.min(2,Math.max(.65,targetLight/.27))));
  for(let channel=0;channel<3;channel++)
   values[index+channel]+=(rgb[channel]-values[index+channel])*mix;
 }
 context.putImageData(data,0,0);
 return canvas.toDataURL('image/webp',.94);
}

export default function ShowraWedding3D({gender,color,photoUrl,onError}){
 const mountRef=useRef(null);
 const errorRef=useRef(onError);
 useEffect(()=>{errorRef.current=onError},[onError]);
 useEffect(()=>{
  const mount=mountRef.current;
  if(!mount)return;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(38,1,.1,60);
  camera.position.set(0,2.2,16);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  mount.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enablePan=false;
  controls.enableDamping=true;
  controls.dampingFactor=.06;
  controls.autoRotate=false;
  controls.minAzimuthAngle=-Math.PI/2;
  controls.maxAzimuthAngle=Math.PI/2;
  controls.minDistance=8;
  controls.maxDistance=22;
  controls.target.set(0,2.2,0);
  let swingAngle=0,swingDirection=1;

  const root=new THREE.Group();
  scene.add(root);
  let disposed=false;
  const source=photoUrl||(gender==='female'?brideReference:groomReference);
  const shoeSource=gender==='female'?jutiReference:mojriReference;
  const shoeKind=gender==='female'?'juti':'mojri';

  Promise.all([load(source),load(shoeSource)]).then(([outfitImage,shoeImage])=>{
   if(disposed)return;
   const recolouredOutfit=recolourOutfit(outfitImage,color,gender);
   return load(recolouredOutfit).then(outfitImageResult=>{
    if(disposed)return;
    const outfit=cutOut(outfitImageResult);
    const outfitModel=figure(outfit);
    outfitModel.group.position.y=outfitModel.height/2+.2;
    root.add(outfitModel.group);

    const recolouredShoe=recolourShoe(shoeImage,color,shoeKind);
    return load(recolouredShoe).then(shoeImageResult=>{
     if(disposed)return;
     const shoeModel=figure(cutOut(shoeImageResult));
     shoeModel.group.scale.setScalar(.35);
     shoeModel.group.position.y=-.2;
     root.add(shoeModel.group);
    });
   });
  }).catch(error=>errorRef.current(error.message||'The 3D wedding preview could not be created.'));

  const resize=()=>{
   const width=mount.clientWidth,height=mount.clientHeight;
   renderer.setSize(width,height,false);
   camera.aspect=width/Math.max(height,1);
   camera.updateProjectionMatrix();
  };
  const observer=new ResizeObserver(resize);
  observer.observe(mount);
  resize();

  let frame;
  const animate=()=>{
   const distance=camera.position.distanceTo(controls.target);
   swingAngle+=swingDirection*.003;
   if(swingAngle>=Math.PI/2){swingAngle=Math.PI/2;swingDirection=-1;}
   if(swingAngle<=-Math.PI/2){swingAngle=-Math.PI/2;swingDirection=1;}
   camera.position.set(
    controls.target.x+Math.sin(swingAngle)*distance,
    controls.target.y,
    controls.target.z+Math.cos(swingAngle)*distance
   );
   controls.update();
   renderer.render(scene,camera);
   frame=requestAnimationFrame(animate);
  };
  animate();

  return()=>{
   disposed=true;
   cancelAnimationFrame(frame);
   observer.disconnect();
   controls.dispose();
   scene.traverse(object=>{
    if(!object.isMesh)return;
    object.geometry?.dispose();
    if(Array.isArray(object.material))object.material.forEach(material=>{material.map?.dispose();material.dispose();});
    else{object.material?.map?.dispose();object.material?.dispose();}
   });
   renderer.dispose();
   renderer.forceContextLoss();
   renderer.domElement.remove();
  };
 },[gender,color,photoUrl]);

 return <div ref={mountRef} className="wedding-model" role="img" aria-label={`Interactive 3D ${gender==='female'?'lehenga':'sherwani'} outfit and shoes`}/>;
}
