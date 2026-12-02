import { useState } from 'react';import { Link, useNavigate } from 'react-router-dom';
import { AuthShell, Field } from '../components/AuthForm';import Toast from '../components/Toast';import { useAuth } from '../context/AuthContext';
export default function Register(){
 const {register}=useAuth();const nav=useNavigate();
 const [f,setF]=useState({name:'',email:'',password:'',confirm:''});const [err,setErr]=useState({});const [busy,setBusy]=useState(false);const [toast,setToast]=useState('');
 const set=k=>e=>setF({...f,[k]:e.target.value});
 const submit=async e=>{e.preventDefault();const x={};
  if(f.name.trim().length<2)x.name='Enter your full name.';if(!/^\S+@\S+\.\S+$/.test(f.email))x.email='Enter a valid email address.';
  if(f.password.length<8)x.password='Use at least 8 characters.';if(f.confirm!==f.password)x.confirm='Passwords do not match.';setErr(x);if(Object.keys(x).length)return;
  setBusy(true);try{await register({name:f.name.trim(),email:f.email,password:f.password});setToast('Account created');setTimeout(()=>nav('/explore'),700);}catch(ex){setErr({...(ex.fields||{}),form:ex.message});}finally{setBusy(false);}};
 return <AuthShell title="Create account" welcome={<>Begin your <em className="accent" style={{color:'var(--gold-500)'}}>journey</em> across India.</>}>
  <form onSubmit={submit} noValidate>
   <Field id="name" label="Full name" autoComplete="name" value={f.name} onChange={set('name')} error={err.name}/>
   <Field id="email" label="Email" type="email" autoComplete="email" value={f.email} onChange={set('email')} error={err.email}/>
   <Field id="password" label="Password" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} error={err.password}/>
   <Field id="confirm" label="Confirm password" type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} error={err.confirm}/>
   {err.form&&<p role="alert" className="err">{err.form}</p>}
   <button className="btn btn-primary btn-block" disabled={busy}>{busy?'Creating…':'Register'}</button>
   <p style={{textAlign:'center',margin:'1.2rem 0 0',fontSize:'.92rem'}}>Already registered? <Link to="/login">Sign in</Link></p></form>
  {toast&&<Toast msg={toast} onDone={()=>setToast('')}/>}</AuthShell>;}
