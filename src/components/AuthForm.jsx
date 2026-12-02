import { useState } from 'react';import { Eye, EyeOff } from 'lucide-react';
export function Field({id,label,type='text',value,onChange,error,autoComplete}){
 const [show,setShow]=useState(false);const pw=type==='password';
 return <div className="field"><input id={id} type={pw&&show?'text':type} placeholder=" " value={value} onChange={onChange} autoComplete={autoComplete} aria-invalid={!!error} aria-describedby={error?id+'-e':undefined}/>
  <label htmlFor={id}>{label}</label>
  {pw&&<button type="button" className="eye" aria-pressed={show} aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button>}
  {error&&<div className="err" id={id+'-e'}>{error}</div>}</div>;}
export function AuthShell({title,welcome,children}){return <div className="auth"><div className="auth-shell"><div className="gold-frame"><div className="inner auth-card">
 <aside className="auth-curtain"><div><span className="eyebrow">Heritage Route</span><h2>{welcome}</h2></div></aside>
 <section className="auth-form"><h1 style={{fontSize:'2rem'}}>{title}</h1><div className="divider left" aria-hidden="true">◆</div>{children}</section></div></div></div></div>;}
