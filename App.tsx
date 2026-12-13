import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react'
import {House,ArrowLeftRight,ChartColumn,Wallet,Target,CalendarDays,Landmark,FileText,ShieldCheck,Settings as Cog,Eye,EyeOff,Ellipsis,X,type LucideIcon} from 'lucide-react'
import {TatenLogo,Splash} from './TatenLogo'
import {ErrorBoundary} from './ErrorBoundary'
import {LockScreen} from './LockScreen'
import {getSetting,setSetting} from './db'
import {hasLock,setPin,biometricSupported,enrollBiometric} from './security'

type Theme='system'|'light'|'dark'
type Ctx={theme:Theme;setTheme:(t:Theme)=>void;accent:string;setAccent:(a:string)=>void;hidden:boolean;toggleHidden:()=>void}
const AppCtx=createContext<Ctx|null>(null)
export const useApp=()=>{const c=useContext(AppCtx);if(!c) throw new Error('AppCtx hilang');return c}
export const ACCENTS=['#0E7C66','#2F5BEA','#B4532A','#7A4E9C','#3A3A3C'] as const

const NAV:{id:string;label:string;icon:LucideIcon;stage:number}[]=[
  {id:'home',label:'Beranda',icon:House,stage:3},{id:'tx',label:'Transaksi',icon:ArrowLeftRight,stage:3},
  {id:'analytics',label:'Analitik',icon:ChartColumn,stage:5},{id:'wallets',label:'Dompet',icon:Wallet,stage:3},
  {id:'planning',label:'Perencanaan',icon:Target,stage:4},{id:'calendar',label:'Kalender',icon:CalendarDays,stage:4},
  {id:'assets',label:'Aset',icon:Landmark,stage:4},{id:'reports',label:'Laporan',icon:FileText,stage:5},
  {id:'backup',label:'Cadangan',icon:ShieldCheck,stage:5},{id:'settings',label:'Pengaturan',icon:Cog,stage:2}]
const PRIMARY=['home','tx','wallets','planning']

function applyTheme(t:Theme,a:string){
  const dark=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)
  const r=document.documentElement; r.dataset.theme=dark?'dark':'light'; r.style.setProperty('--accent',a)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',dark?'#000000':'#F5F5F7')
}
function Pending({label,stage}:{label:string;stage:number}){
  return (<div className="card p-8 max-w-lg"><h2 className="text-lg font-semibold">{label}</h2>
    <p className="mt-2 text-sm text-mute">Modul ini dibangun pada Tahap {stage}. Kerangka, rute, dan penyimpanan datanya sudah siap.</p></div>)
}
function SettingsPage(){
  const {theme,setTheme,accent,setAccent,hidden,toggleHidden}=useApp()
  const [msg,setMsg]=useState(''),[pin,setPinV]=useState(''),[bio,setBio]=useState(false)
  useEffect(()=>{void biometricSupported().then(setBio)},[])
  return (<div className="space-y-4 max-w-lg">
    <section className="card p-5"><div className="mb-4"><TatenLogo size={44} variant="full" tagline/></div>
      <h3 className="text-sm font-semibold">Tampilan</h3>
      <div className="mt-3 flex gap-2" role="group" aria-label="Tema">{(['system','light','dark'] as Theme[]).map(t=>
        <button key={t} aria-pressed={theme===t} onClick={()=>setTheme(t)} className="btn btn-ghost h-10 flex-1 text-sm" style={theme===t?{borderColor:'var(--accent)',color:'var(--accent)'}:undefined}>
          {t==='system'?'Otomatis':t==='light'?'Terang':'Gelap'}</button>)}</div>
      <div className="mt-4 flex items-center gap-3" role="group" aria-label="Warna aksen">{ACCENTS.map(c=>
        <button key={c} aria-label={`Aksen ${c}`} aria-pressed={accent===c} onClick={()=>setAccent(c)} className="h-8 w-8 rounded-full border border-hair"
          style={{background:c,outline:accent===c?'2px solid var(--ink)':'none',outlineOffset:2}}/>)}</div></section>
    <section className="card p-5"><h3 className="text-sm font-semibold">Privasi & keamanan</h3>
      <button className="btn btn-ghost mt-3 w-full justify-between" onClick={toggleHidden}>Sembunyikan saldo {hidden?<EyeOff size={20} strokeWidth={1.75}/>:<Eye size={20} strokeWidth={1.75}/>}</button>
      <label className="mt-4 block text-sm text-mute" htmlFor="pin">PIN baru (6 digit)</label>
      <div className="mt-1 flex gap-2"><input id="pin" inputMode="numeric" maxLength={6} value={pin} onChange={e=>setPinV(e.target.value.replace(/\D/g,''))}
        className="num h-11 flex-1 rounded-ctl border border-hair bg-canvas px-3"/>
        <button className="btn btn-primary" disabled={pin.length!==6} style={{opacity:pin.length===6?1:.4}} onClick={async()=>{await setPin(pin);setPinV('');setMsg('PIN disimpan.')}}>Simpan PIN</button></div>
      {bio&&<button className="btn btn-ghost mt-3 w-full" onClick={async()=>setMsg(await enrollBiometric()?'Biometrik aktif.':'Biometrik dibatalkan atau gagal.')}>Aktifkan biometrik</button>}
      <p className="mt-3 h-5 text-sm text-mute" role="status">{msg}</p></section></div>)
}
export default function App(){
  const [theme,setThemeS]=useState<Theme>(()=>(localStorage.getItem('taten.theme') as Theme)||'system')
  const [accent,setAccentS]=useState(()=>localStorage.getItem('taten.accent')||ACCENTS[0])
  const [hidden,setHidden]=useState(false),[locked,setLocked]=useState<boolean|null>(null),[splash,setSplash]=useState(true)
  const [route,setRoute]=useState(()=>NAV.find(n=>n.id===location.hash.slice(1))?.id??'home'),[more,setMore]=useState(false)
  const hideAt=useRef(0)
  useEffect(()=>{applyTheme(theme,accent)},[theme,accent])
  useEffect(()=>{const m=matchMedia('(prefers-color-scheme: dark)'),f=()=>theme==='system'&&applyTheme(theme,accent);m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[theme,accent])
  useEffect(()=>{(async()=>{setHidden(await getSetting('hideBalance',false));setLocked(await hasLock());setTimeout(()=>setSplash(false),700)})().catch(()=>setLocked(false))},[])
  useEffect(()=>{ // auto-lock 60 dtk setelah aplikasi di latar belakang
    const f=async()=>{if(document.hidden) hideAt.current=Date.now(); else if(hideAt.current&&Date.now()-hideAt.current>60000&&await hasLock()) setLocked(true)}
    document.addEventListener('visibilitychange',f);return()=>document.removeEventListener('visibilitychange',f)},[])
  useEffect(()=>{const f=()=>setRoute(NAV.find(n=>n.id===location.hash.slice(1))?.id??'home');addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[])
  const setTheme=useCallback((t:Theme)=>{localStorage.setItem('taten.theme',t);setThemeS(t)},[])
  const setAccent=useCallback((a:string)=>{localStorage.setItem('taten.accent',a);setAccentS(a)},[])
  const toggleHidden=useCallback(()=>setHidden(h=>{void setSetting('hideBalance',!h);return !h}),[])
  const ctx=useMemo(()=>({theme,setTheme,accent,setAccent,hidden,toggleHidden}),[theme,setTheme,accent,setAccent,hidden,toggleHidden])
  const go=(id:string)=>{location.hash=id;setMore(false)}
  const cur=NAV.find(n=>n.id===route)!
  const Item=({n,side}:{n:typeof NAV[number];side?:boolean})=>{const A=n.icon,on=n.id===route
    return (<button onClick={()=>go(n.id)} aria-current={on?'page':undefined} className={side?'flex w-full items-center gap-3 rounded-ctl px-3 h-10 text-sm':'flex flex-1 flex-col items-center gap-1 py-2 text-[11px]'}
      style={{color:on?'var(--accent)':'var(--mute)',background:side&&on?'var(--canvas)':undefined}}><A size={side?20:22} strokeWidth={1.75}/>{n.label}</button>)}
  let body:ReactNode=cur.id==='settings'?<SettingsPage/>:<Pending label={cur.label} stage={cur.stage}/>
  return (<AppCtx.Provider value={ctx}>
    <Splash show={splash||locked===null}/>
    {locked&&<LockScreen onUnlock={()=>setLocked(false)}/>}
    <div className="flex h-full" aria-hidden={!!locked}>
      <aside className="hidden lg:flex w-60 shrink-0 flex-col gap-1 border-r border-hair bg-surface p-4">
        <div className="mb-6 px-1"><TatenLogo size={36} variant="full"/></div>{NAV.map(n=><Item key={n.id} n={n} side/>)}</aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-hair px-4 lg:px-8" style={{paddingTop:'env(safe-area-inset-top)'}}>
          <h1 className="text-lg font-semibold tracking-tight">{cur.label}</h1>
          <button className="btn btn-ghost h-10 w-10 p-0" aria-label={hidden?'Tampilkan saldo':'Sembunyikan saldo'} onClick={toggleHidden}>{hidden?<EyeOff size={20} strokeWidth={1.75}/>:<Eye size={20} strokeWidth={1.75}/>}</button></header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-8"><ErrorBoundary key={route} name={cur.label}>{body}</ErrorBoundary></main>
        <nav className="lg:hidden flex border-t border-hair bg-surface" style={{paddingBottom:'env(safe-area-inset-bottom)'}} aria-label="Navigasi utama">
          {NAV.filter(n=>PRIMARY.includes(n.id)).map(n=><Item key={n.id} n={n}/>)}
          <button onClick={()=>setMore(true)} className="flex flex-1 flex-col items-center gap-1 py-2 text-[11px] text-mute"><Ellipsis size={22} strokeWidth={1.75}/>Lainnya</button></nav></div></div>
    {more&&<div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={()=>setMore(false)}><div className="absolute inset-x-0 bottom-0 rounded-t-card bg-surface p-4 border-t border-hair" onClick={e=>e.stopPropagation()} style={{paddingBottom:'calc(env(safe-area-inset-bottom) + 16px)'}}>
      <div className="mb-2 flex items-center justify-between"><span className="text-sm font-semibold">Menu</span><button aria-label="Tutup" onClick={()=>setMore(false)}><X size={20} strokeWidth={1.75}/></button></div>
      <div className="grid grid-cols-3 gap-1">{NAV.filter(n=>!PRIMARY.includes(n.id)).map(n=><Item key={n.id} n={n}/>)}</div></div></div>}
  </AppCtx.Provider>)
}
