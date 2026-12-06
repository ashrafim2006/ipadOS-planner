import {useRef,useLayoutEffect} from 'react'
import {fa} from './data'
import {occursOn, clockMinutes, studyDuration, persianClock} from './studyData'

export default function Timeline({data, day, visibleTabs}) {
  const ref=useRef(null)
  const rows=[
    ...(visibleTabs.includes('planner') ? data.tasks.filter(t=>t.date===day).map(t=>({...t,type:'کار'})):[]),
    ...(visibleTabs.includes('study') ? data.study.filter(t=>occursOn(t,day)).map(t=>({...t,type:t.kind==='class'?'کلاس':'مطالعه', start:t.mode==='fixed'?t.start:'', minutes:studyDuration(t),done:t.done[day]})):[])
  ]
  const lanes=[]
  const timed=rows.filter(t=>t.start).sort((a,b)=>a.start.localeCompare(b.start)).map(t=>{
    const x=clockMinutes(t.start)*2
    let lane=lanes.findIndex(end=>end<=x)
    if(lane<0)lane=lanes.length
    lanes[lane]=x+Math.max(140,t.minutes*2)+6
    return {...t,x,lane}
  })
  const first=timed[0]?.x ?? 960
  useLayoutEffect(()=>{ref.current.scrollLeft=Math.max(0,first-42)},[first,day])
  return <>
    <div className="axis" dir="ltr" tabIndex={0} aria-label="ساعت‌های روز" ref={ref}>
      <div style={{width:3040,height:38+68*Math.max(1,lanes.length),position:'relative'}}>
        {Array.from({length:25},(_,i)=><small key={i} style={{left:i*120}}>{fa(i)}:۰۰</small>)}
        {timed.map(t=><div className="slot" dir="rtl" key={t.type+t.id} title={t.title} style={{left:t.x,top:32+t.lane*68,width:Math.max(140,t.minutes*2),'--duration':t.minutes*2+'px','--ink':t.type==='کار'?'#378871':'#8970d5'}}>
          <b>{t.done?'✓ ':''}{t.title}</b>{t.type} · {persianClock(t.start)} · {fa(t.minutes)} د
        </div>)}
      </div>
    </div>
    {!timed.length && <small>با تعیین ساعت شروع، برنامه روی محور قرار می‌گیرد.</small>}
    {rows.some(t=>!t.start)&&<details><summary>بدون ساعت · {fa(rows.filter(t=>!t.start).length)}</summary>{rows.filter(t=>!t.start).map(t=><p key={t.type+t.id}>{t.title} · {fa(t.minutes)} دقیقه</p>)}</details>}
  </>
}
