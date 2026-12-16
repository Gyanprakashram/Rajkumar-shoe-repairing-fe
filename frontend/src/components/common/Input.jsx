import { useState } from 'react';

export default function Input({ label, className = '', ...props }) {
  return (
    <label className="rk-field">
      {label ? <span>{label}</span> : null}
      <input className={`rk-input ${className}`.trim()} {...props} />
    </label>
  );
}

export function PasswordInput({ label, className = '', ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="rk-field password-field">
      {label ? <span>{label}</span> : null}
      <span className="password-control">
        <input
          className={`rk-input ${className}`.trim()}
          type={visible ? 'text' : 'password'}
          {...props}
        />
        <button
          type="button"
          className="password-toggle"
          aria-label={visible ? 'Hide password' : 'Show password'}
          title={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible((current) => !current)}
        >
          <span aria-hidden="true">{visible ? '◉' : '◎'}</span>
        </button>
      </span>
    </label>
  );
}
