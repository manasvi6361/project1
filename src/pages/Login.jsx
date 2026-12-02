import { useState } from 'react';import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthShell, Field } from '../components/AuthForm';import Toast from '../components/Toast';import { useAuth } from '../context/AuthContext';
export default function Login(){
 const {login}=useAuth();const nav=useNavigate();const from=useLocation().state?.from||'/';
 const [f,setF]=useState({email:'',password:''});const [err,setErr]=useState({});const [busy,setBusy]=useState(false);const [toast,setToast]=useState('');
 const submit=async e=>{e.preventDefault();const x={};
  if(!/^\S+@\S+\.\S+$/.test(f.email))x.email='Enter a valid email address.';if(!f.password)x.password='Enter your password.';setErr(x);if(Object.keys(x).length)return;
  setBusy(true);try{await login(f);setToast('Welcome back');setTimeout(()=>nav(from,{replace:true}),700);}catch(ex){setErr({...(ex.fields||{}),form:ex.message});}finally{setBusy(false);}};
 return <AuthShell title="Sign in" welcome={<>Walk through <em className="accent" style={{color:'var(--gold-500)'}}>centuries</em> of history.</>}>
  <form onSubmit={submit} noValidate>
   <Field id="email" label="Email" type="email" autoComplete="email" value={f.email} onChange={e=>setF({...f,email:e.target.value})} error={err.email}/>
   <Field id="password" label="Password" type="password" autoComplete="current-password" value={f.password} onChange={e=>setF({...f,password:e.target.value})} error={err.password}/>
   {err.form&&<p role="alert" className="err">{err.form}</p>}
   <button className="btn btn-primary btn-block" disabled={busy}>{busy?'Signing in…':'Sign in'}</button>
   <p style={{textAlign:'center',margin:'1.2rem 0 0',fontSize:'.92rem'}}>New here? <Link to="/register">Create an account</Link></p></form>
  {toast&&<Toast msg={toast} onDone={()=>setToast('')}/>}</AuthShell>;}
