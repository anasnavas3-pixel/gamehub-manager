import { useState, type FormEvent } from 'react';
import { Gamepad2, Loader2, ShieldCheck } from 'lucide-react';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import GamingPage from '@/pages/GamingPage';
import Billing from '@/pages/Billing';
import Customers from '@/pages/Customers';
import Memberships from '@/pages/Memberships';
import Inventory from '@/pages/Inventory';
import Expenses from '@/pages/Expenses';
import Reports from '@/pages/Reports';
import Settings from '@/pages/Settings';
import Profile from '@/pages/Profile';
import DeviceControl from '@/pages/DeviceControl';
import TeamAccess from '@/pages/TeamAccess';
import { StoreProvider, useStore } from '@/store';
import type { PageKey } from '@/types';

function AuthScreen() {
  const { signInWithGoogle, sendPhoneOtp, verifyPhoneOtp } = useStore();
  const [fullName,setFullName]=useState(''); const [phone,setPhone]=useState('');
  const [otp,setOtp]=useState(''); const [otpSent,setOtpSent]=useState(false);
  const [error,setError]=useState<string|null>(null); const [info,setInfo]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const handleGoogle=async()=>{setBusy(true);setError(null);try{const r=await signInWithGoogle();if(r.error)setError(r.error);}finally{setBusy(false);}};
  const handlePhone=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setError(null);setInfo(null);try{
    if(!otpSent){if(!/^[6-9]\d{9}$/.test(phone)){setError('Enter a valid 10-digit Indian mobile number.');return;}
      const r=await sendPhoneOtp(phone,fullName);if(r.error)setError(r.error);else{setOtpSent(true);setInfo('WhatsApp code sent. Enter the 6-digit code from WhatsApp.');}
    }else{const r=await verifyPhoneOtp(phone,otp);if(r.error)setError(r.error);}
  }finally{setBusy(false);}};
  return <div className="flex min-h-screen items-center justify-center bg-ink-950 bg-grid-dark px-4 py-8">
    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-ink-900/95 p-6 shadow-2xl">
      <div className="mb-6 flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neon-500 text-ink-950"><Gamepad2 className="h-5 w-5"/></div><div><h1 className="text-xl font-semibold text-white">GameHub Manager</h1><p className="text-xs text-slate-400">Private access for registered gaming stores</p></div></div>
      <div className="mb-5 flex items-center gap-2 rounded-lg border border-neon-500/20 bg-neon-500/5 p-3 text-xs text-neon-200"><ShieldCheck className="h-4 w-4"/>Google or verified Indian mobile number only.</div>
      <button disabled={busy} onClick={()=>void handleGoogle()} className="w-full rounded-lg bg-white py-3 text-sm font-semibold text-slate-900 disabled:opacity-60">Continue with Google</button>
      <div className="my-5 text-center text-xs text-slate-500">OR SIGN IN WITH INDIAN MOBILE</div>
      <form onSubmit={handlePhone} className="space-y-3">
        {!otpSent&&<div><label className="mb-1 block text-xs text-slate-300">Full name</label><input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your name" className="w-full rounded-lg border border-white/10 bg-ink-950 p-3 text-sm text-white"/></div>}
        <div><label className="mb-1 block text-xs text-slate-300">Mobile number</label><div className="flex gap-2"><span className="rounded-lg border border-white/10 bg-ink-950 p-3 text-sm text-slate-300">+91</span><input required disabled={otpSent} inputMode="numeric" maxLength={10} value={phone} onChange={e=>setPhone(e.target.value.replace(/\D/g,'').slice(0,10))} placeholder="10-digit number" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-ink-950 p-3 text-sm text-white"/></div></div>
        {otpSent&&<div><label className="mb-1 block text-xs text-slate-300">WhatsApp verification code</label><input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="6-digit code" className="w-full rounded-lg border border-white/10 bg-ink-950 p-3 text-sm tracking-widest text-white"/></div>}
        {error&&<p className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-300">{error}</p>}{info&&<p className="rounded-lg bg-neon-500/10 p-3 text-xs text-neon-300">{info}</p>}
        <button disabled={busy} type="submit" className="btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm disabled:opacity-60">{busy&&<Loader2 className="h-4 w-4 animate-spin"/>}{otpSent?'Verify and sign in':'Send WhatsApp code'}</button>
        {otpSent&&<button type="button" onClick={()=>{setOtpSent(false);setOtp('');setInfo(null);setError(null);}} className="w-full text-xs text-slate-400">Change number</button>}
      </form><p className="mt-5 text-center text-[11px] text-slate-500">Managers and staff need a valid, single-use store invitation code.</p>
    </div></div>;
}

function BusinessSetupScreen() {
  const {createBusiness,redeemStoreInvite,signOut,user}=useStore();
  const [mode,setMode]=useState<'create'|'join'>('create');const [name,setName]=useState('');
  const [code,setCode]=useState('');const [error,setError]=useState<string|null>(null);const [busy,setBusy]=useState(false);
  const submit=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setError(null);try{const r=mode==='create'?await createBusiness(name):await redeemStoreInvite(code);if(r.error)setError(r.error);}finally{setBusy(false);}};
  return <div className="flex min-h-screen items-center justify-center bg-ink-950 bg-grid-dark px-4 py-8"><div className="w-full max-w-md rounded-2xl border border-white/10 bg-ink-900 p-6">
    <h1 className="text-xl font-semibold text-white">Connect to a store</h1><p className="mt-1 text-xs text-slate-400">Signed in as {user?.email||user?.phone||'verified account'}</p>
    <div className="my-5 grid grid-cols-2 gap-2"><button onClick={()=>{setMode('create');setError(null);}} className={`rounded-lg p-3 text-xs ${mode==='create'?'bg-neon-500/20 text-neon-300':'bg-ink-950 text-slate-400'}`}>Register my store</button><button onClick={()=>{setMode('join');setError(null);}} className={`rounded-lg p-3 text-xs ${mode==='join'?'bg-neon-500/20 text-neon-300':'bg-ink-950 text-slate-400'}`}>Join with code</button></div>
    <form onSubmit={submit} className="space-y-4">{mode==='create'?<div><label className="mb-1 block text-xs text-slate-300">Store name</label><input required value={name} onChange={e=>setName(e.target.value)} placeholder="Gaming café name" className="w-full rounded-lg border border-white/10 bg-ink-950 p-3 text-sm text-white"/><p className="mt-2 text-[11px] text-slate-500">This account becomes the only owner account. One account can belong to one store only.</p></div>:<div><label className="mb-1 block text-xs text-slate-300">Secret store invitation code</label><input required minLength={20} value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/\s/g,''))} placeholder="Enter the code shared by your store" className="w-full rounded-lg border border-white/10 bg-ink-950 p-3 text-sm uppercase tracking-wider text-white"/><p className="mt-2 text-[11px] text-slate-500">The store owner decides whether this code grants manager or staff access.</p></div>}
    {error&&<p className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-300">{error}</p>}<button disabled={busy} className="btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm">{busy&&<Loader2 className="h-4 w-4 animate-spin"/>}{mode==='create'?'Create private store':'Join store securely'}</button></form>
    <button onClick={()=>void signOut()} className="mt-4 w-full text-xs text-slate-400">Sign out</button></div></div>;
}

function AppContent() {
  const {user,authLoading,businessId,role}=useStore();const [page,setPage]=useState<PageKey>('dashboard');
  if(authLoading)return <div className="flex min-h-screen items-center justify-center bg-ink-950 text-slate-300"><Loader2 className="mr-2 h-5 w-5 animate-spin"/>Loading session…</div>;
  if(!user)return <AuthScreen/>;if(!businessId)return <BusinessSetupScreen/>;
  const staffPages:PageKey[]=['dashboard','pc','ps5','xbox','billing','profile'];
  const safePage=role==='staff'&&!staffPages.includes(page)?'dashboard':page==='settings'&&role!=='owner'?'dashboard':page==='devices'&&role==='staff'?'dashboard':page;
  const render=()=>{switch(safePage){case'dashboard':return <Dashboard onNavigate={setPage}/>;case'pc':return <GamingPage type="pc"/>;case'ps5':return <GamingPage type="ps5"/>;case'xbox':return <GamingPage type="xbox"/>;case'billing':return <Billing/>;case'customers':return <Customers/>;case'memberships':return <Memberships/>;case'inventory':return <Inventory/>;case'expenses':return <Expenses/>;case'reports':return <Reports/>;case'settings':return <Settings/>;case'profile':return <Profile/>;case'devices':return <DeviceControl/>;case'team':return <TeamAccess/>;default:return <Dashboard onNavigate={setPage}/>;}};
  return <Layout current={safePage} onNavigate={setPage}>{render()}</Layout>;
}
export default function App(){return <StoreProvider><AppContent/></StoreProvider>;}
