import {weekDates, addDays, shortDate, persianParts} from "./data"
import { useState } from 'react'
import { Activity, Check, Grid2X2, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CardHeading, Empty, Modal, PageHeader, Period, Ring, axisStyle, tooltipStyle } from './ui'
import { applicable, completion, dateKey, dayIndex, fa, habitCount, habitDone, id, initials, monthInfo, parseInteger, percent, shiftMonth, weekNames } from './data'

const palette = ['#9a77df', '#e58db6', '#7897dc', '#58a995', '#d99959']

function HabitForm({ habit, close, save, remove }) {
  const [title, setTitle] = useState(habit.title ?? '')
  const [emoji, setEmoji] = useState(habit.emoji ?? '🌱')
  const [target, setTarget] = useState(String(habit.target ?? 30))
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)
  return <Modal title={habit.id ? 'ویرایش عادت' : 'عادت جدید'} onClose={close}>
    <form className="form-grid" onSubmit={(event) => {
      event.preventDefault()
      const count = parseInteger(target, 1, 31)
      if (!title.trim() || !emoji.trim() || count === null) {
        setError('نام و نماد عادت را وارد کن و هدف را بین ۱ تا ۳۱ روز تعیین کن.')
        return
      }
      save({ ...habit, title: title.trim(), emoji: emoji.trim(), target: count })
    }}>
      <label>نام عادت<input required autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} placeholder="مثل مطالعه کتاب" /></label>
      <label>نماد عادت<input required maxLength={12} value={emoji} onChange={(event) => setEmoji(event.target.value)} /></label>
      <label>هدف ماهانه به روز<input required inputMode="numeric" value={target} onChange={(event) => setTarget(event.target.value)} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      {confirm && <p className="error" role="alert">با حذف عادت، همه تیک‌های ثبت‌شده برای آن هم حذف می‌شوند.</p>}
      <div className="form-actions">
        <button type="submit" className="primary">ذخیره عادت</button>
        {habit.id && <button type="button" className="danger-btn" onClick={() => confirm ? remove(habit.id) : setConfirm(true)}>
          <Trash2 size={17} />{confirm ? 'تأیید حذف' : 'حذف عادت'}
        </button>}
      </div>
    </form>
  </Modal>
}

export default function Habits({ data, today, update, toggleHabit }) {
  const [selected, setSelected] = useState(today)
  const [editing, setEditing] = useState(null)
  const month = monthInfo(selected)
  const days = month.days, week = weekDates(selected)
  const habits = data.habits.filter((habit) => applicable(habit, month.days).length)
  const todayKey = dateKey(today)
  const groups = weekNames.map((name, index) => {
    const dates = month.days.slice(index * 7, index * 7 + 7)
    const total = habits.reduce((sum, habit) => sum + applicable(habit, dates).length, 0)
    const done = habits.reduce((sum, habit) => sum + habitCount(data, habit, dates), 0)
    return { name: 'هفته ' + name, total, done }
  })
  const daily = days.map((date, index) => {
    const eligible = date ? habits.filter((habit) => habit.start <= dateKey(date)) : []
    const checked = date ? eligible.filter((habit) => habitDone(data, habit.id, dateKey(date))).length : 0
    return { day: index + 1, progress: dateKey(date)<=todayKey && eligible.length ? Math.round(completion(checked, eligible.length)) : null }
  })
  return <>
    <PageHeader title="ردیاب عادت‌ها" description="عادت‌هایت را ثبت کن و روند پیشرفتت را ببین.">
      <Period label={month.label} previous={() => setSelected(shiftMonth(selected, -1))} next={() => setSelected(shiftMonth(selected, 1))} />
      <button type="button" className="primary" onClick={() => setEditing({ start: todayKey })}><Plus size={20} /> عادت جدید</button>
    </PageHeader>


    <section className="card section-card">
      <div className="strip"><Period label={shortDate(week[0])+' تا '+shortDate(week[6])} previous={()=>setSelected(addDays(selected,-7))} next={()=>setSelected(addDays(selected,7))}/><button className="secondary" onClick={()=>setSelected(today)}>این هفته</button></div>
      {data.habits.filter(h=>h.start<=dateKey(week[6])).map(h=><article className="habitWeek" key={h.id}>
        <button className="strip" onClick={()=>setEditing(h)}>{h.emoji} {h.title} <Pencil size={15}/><small>{fa(habitCount(data,h,month.days))} از {fa(h.target)} روز ماه</small></button>
        <div className="seven">{week.map(d=>{
          const k=dateKey(d), checked=Boolean(habitDone(data,h.id,k))
          return <button key={k} aria-label={h.title+' '+shortDate(d)} aria-current={k===todayKey?'date':undefined} aria-pressed={checked} disabled={k<h.start||k>todayKey} onClick={()=>toggleHabit(h.id,k)}>
            <small>{initials[dayIndex(d)]} {fa(persianParts(d).day)}</small>{checked?<Check size={20}/>:<span>○</span>}
          </button>
        })}</div>
      </article>)}
      <button className="secondary" onClick={()=>setEditing({start:todayKey})}><Plus size={18}/>افزودن عادت</button>
    </section>
    <div className="analytics-grid">
      <section className="card section-card">
        <CardHeading title="نمودار پیشرفت روزانه" detail="درصد عادت‌های انجام‌شده در هر روز" icon={Activity} />
        <div className="chart" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={daily} margin={{ left: 0, right: 12, top: 10, bottom: 0 }}>
              <defs><linearGradient id="habit-area-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#d38ee0" stopOpacity=".55" /><stop offset="100%" stopColor="#d38ee0" stopOpacity=".03" /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
              <XAxis reversed dataKey="day" ticks={[1, 5, 10, 15, 20, 25, days.length]} tickFormatter={fa} tick={axisStyle} axisLine={false} tickLine={false} />
              <YAxis orientation="right" width={48} domain={[0, 100]} tickFormatter={percent} tick={axisStyle} axisLine={false} tickLine={false} />
              <Tooltip labelFormatter={(day) => 'روز ' + fa(day)} formatter={(value) => [percent(value), 'پیشرفت']} contentStyle={tooltipStyle} />
              <Area dot={{r:2}} type="monotone" dataKey="progress" stroke="#ad73cf" strokeWidth={3} fill="url(#habit-area-fill)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="card section-card">
        <CardHeading title="بازه‌های هفت‌روزه از ابتدای ماه" icon={Target} />
        <div className="weekly-rings">{groups.map(({ name, done, total }, index) => <div key={name}>
          <Ring value={completion(done, total)} color={palette[index]} size={63} />
          <span>{name}</span><small>{fa(done)} از {fa(total)}</small>
        </div>)}</div>
      </section>
    </div>

    {editing && <HabitForm habit={editing} close={() => setEditing(null)} save={(habit) => {
      update((state) => ({
        ...state, habits: habit.id ? state.habits.map((item) => item.id === habit.id ? habit : item) : [{ ...habit, id: id() }, ...state.habits],
      }))
      if (!habit.id) setSelected(today)
      setEditing(null)
    }} remove={(habitId) => {
      update((state) => {
        const checks = { ...state.checks }
        delete checks[habitId]
        return { ...state, habits: state.habits.filter((habit) => habit.id !== habitId), checks }
      })
      setEditing(null)
    }} />}
  </>
}
