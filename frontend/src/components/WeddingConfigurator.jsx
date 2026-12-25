import {useEffect,useState} from 'react';
import ShowraWedding3D from './ShowraWedding3D';

const OUTFIT_COLORS=[
 {name:'Royal red',value:'#8f1d31'},
 {name:'Regal maroon',value:'#5a1424'},
 {name:'Royal blue',value:'#173d77'},
 {name:'Emerald',value:'#0f6b55'},
 {name:'Ivory gold',value:'#d7b46a'}
];

export default function WeddingConfigurator({place,placingOrder,user,toast}){
 const[gender,setGender]=useState('female');
 const[color,setColor]=useState(OUTFIT_COLORS[0]);
 const[photoFile,setPhotoFile]=useState(null);
 const[photoUrl,setPhotoUrl]=useState('');
 const[referenceFiles,setReferenceFiles]=useState([]);
 const[details,setDetails]=useState('');
 const[address,setAddress]=useState(user?.address||'');
 const[pickup,setPickup]=useState(true);

 useEffect(()=>{if(user?.address)setAddress(user.address)},[user]);
 useEffect(()=>()=>{if(photoUrl)URL.revokeObjectURL(photoUrl)},[photoUrl]);

 const choosePhoto=e=>{
  const file=e.target.files?.[0];
  if(!file)return;
  if(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){
   toast('Choose a JPG, PNG, or WebP photo no larger than 5 MB.');
   e.target.value='';
   return;
  }
  setPhotoFile(file);
  setReferenceFiles(current=>current.slice(0,4));
  setPhotoUrl(current=>{if(current)URL.revokeObjectURL(current);return URL.createObjectURL(file)});
 };

 const chooseReferences=e=>{
  const files=Array.from(e.target.files||[]);
  const limit=photoFile?4:5;
  if(files.length>limit||files.some(file=>file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))){
   toast(`Choose up to ${limit} JPG, PNG, or WebP reference images, no larger than 5 MB each.`);
   e.target.value='';
   setReferenceFiles([]);
   return;
  }
  setReferenceFiles(files);
 };

 const submit=e=>{
  e.preventDefault();
  const outfit=gender==='female'?'Lehenga':'Sherwani';
  const message=`Wedding outfit preview: ${outfit}; colour: ${color.name}. ${details.trim()}`.trim();
  place({
   type:'CUSTOM',
   service:'Wedding shoes',
   description:message,
   pickup,
   address
  },[photoFile,...referenceFiles].filter(Boolean));
 };

 return <div className="wedding-page">
  <section className="wedding-hero">
   <div>
    <span className="wedding-kicker">Wedding collection · 3D preview</span>
    <h1>See your wedding look before it is made</h1>
    <p>Choose a lehenga or sherwani, rotate and zoom the 3D look, and upload your outfit photo.</p>
   </div>
   <div className="wedding-visual">
    <ShowraWedding3D gender={gender} color={color.value} photoUrl={photoUrl} onError={toast}/>
    <div className="model-hint">Drag to rotate · Scroll to zoom</div>
   </div>
  </section>

  <div className="wedding-config-grid">
   <section className="sec wedding-controls">
    <h2>Design your wedding outfit</h2>
    <fieldset>
     <legend>Choose your look</legend>
     <div className="wedding-gender">
      <button type="button" className={gender==='female'?'active':''} onClick={()=>{setGender('female');setPhotoFile(null);setPhotoUrl('')}}><span>👗</span><b>Female</b><small>Lehenga & wedding shoes</small></button>
      <button type="button" className={gender==='male'?'active':''} onClick={()=>{setGender('male');setPhotoFile(null);setPhotoUrl('')}}><span>🤵</span><b>Male</b><small>Sherwani & wedding shoes</small></button>
     </div>
    </fieldset>
    <fieldset>
     <legend>Outfit colour</legend>
     <div className="wedding-colors">{OUTFIT_COLORS.map(option=><button key={option.name} type="button" className={color.name===option.name?'active':''} onClick={()=>setColor(option)} aria-label={option.name}><span style={{background:option.value}}/><small>{option.name}</small></button>)}</div>
    </fieldset>
    <label>Upload your outfit photo
     <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto}/>
    </label>
    {photoUrl&&<div className="wedding-photo-preview"><img src={photoUrl} alt="Uploaded outfit preview"/><span>{photoFile?.name}</span></div>}
    <p className="mut">The selected outfit is shown with matching wedding shoes in one rotatable 3D preview.</p>
   </section>

   <section className="sec wedding-order">
    <h2>Request your custom wedding shoes</h2>
    <form onSubmit={submit}>
     <label>Shoe and outfit details
      <textarea rows={5} maxLength={700} value={details} onChange={e=>setDetails(e.target.value)} placeholder="Example: Gold embroidery, pointed shoes, heel height, size, matching colour, or any special design"/>
     </label>
     <label>Reference photos (up to {photoFile?4:5})
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={chooseReferences}/>
     </label>
     {referenceFiles.length>0&&<p className="mut">{referenceFiles.length} reference image(s) attached.</p>}
     <label className="wedding-pickup"><input type="checkbox" checked={pickup} onChange={e=>setPickup(e.target.checked)}/> Pickup & delivery</label>
     <label htmlFor="wedding-address">Pickup / delivery address (required)
      <textarea id="wedding-address" rows={3} required minLength={5} maxLength={500} value={address} onChange={e=>setAddress(e.target.value)} placeholder="House / shop, street, area, city and PIN code"/>
     </label>
     <button className="btn d wedding-submit" type="submit" disabled={address.trim().length<5||placingOrder}>{placingOrder?'Submitting request…':'Request wedding design quote'}</button>
     <p className="mut">The owner will review your 3D look, photos and details, then send a custom quote for approval.</p>
    </form>
   </section>
  </div>
 </div>;
}
