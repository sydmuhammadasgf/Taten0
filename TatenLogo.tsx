import {useId} from 'react'
type P={size?:number;variant?:'mark'|'full'|'icon';tone?:'auto'|'light'|'dark';tagline?:boolean}
/** Dompet modern + monogram T + kait. 'auto' mengikuti tema via currentColor/--accent. */
export function TatenLogo({size=40,variant='mark',tone='auto',tagline=false}:P){
  const id=useId(),ink=tone==='light'?'#fff':tone==='dark'?'#1D1D1F':'var(--ink)',bg=tone==='light'?'#0E7C66':'var(--accent)'
  const mark=(<svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-labelledby={id}><title id={id}>Taten</title>
    <rect width="64" height="64" rx="15" fill={variant==='icon'?bg:'none'} stroke={variant==='icon'?'none':'var(--hair)'}/>
    <g fill="none" stroke={variant==='icon'?'#fff':'var(--accent)'} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21 38 14"/><rect x="12" y="21" width="40" height="31" rx="9"/><path d="M22 32h12M28 32v10"/></g>
    <circle cx="43.5" cy="37" r="2.6" fill={variant==='icon'?'#fff':'var(--accent)'}/></svg>)
  if(variant!=='full') return mark
  return (<div className="flex items-center gap-3">{mark}<div style={{color:ink}}><div className="text-xl font-semibold tracking-tight leading-none">Taten</div>
    {tagline&&<div className="mt-1 text-[10px] text-mute tracking-wide">Personal Financial Control Center</div>}</div></div>)
}
export function Splash({show}:{show:boolean}){
  return (<div aria-hidden={!show} className="fixed inset-0 z-[100] grid place-items-center bg-canvas transition-opacity duration-500 ease-spring"
    style={{opacity:show?1:0,pointerEvents:show?'auto':'none'}}><TatenLogo size={72} variant="full" tagline/></div>)
}
