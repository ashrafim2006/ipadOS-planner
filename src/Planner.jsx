import Timeline from './Timeline'
import {clockMinutes,persianClock} from './studyData'
import { useState } from 'react'
import { BarChart3, CalendarDays, Gift, Plus, Quote, Target, Trash2 } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CardHeading, CheckButton, Empty, Modal, PageHeader, Period, axisStyle, tooltipStyle } from './ui'
import { addDays, dateKey, dayIndex, fa, id, initials, minutesLabel, parseInteger, persianParts, shortDate, weekdays, weekDates } from './data'

const fields = [
  { key: 'focus', title: 'تمرکز این هفته', placeholder: 'مهم‌ترین هدف هفته', icon: Target, tone: 'lilac' },
  { key: 'reward', title: 'پاداش', placeholder: 'پاداش رسیدن به هدف', icon: Gift, tone: 'peach' },
  { key: 'quote', title: 'جمله انگیزشی', placeholder: 'جمله‌ای برای یادآوری', icon: Quote, tone: 'mint' },
]
const blanks = { focus: '', reward: '', quote: '' }

export function TaskForm({ date, save, close }) {
  const [title, setTitle] = useState(date.task?.title ?? '')
  const [minutes, setMinutes] = useState(String(date.task?.minutes ?? 30))
  const [start,setStart]=useState(date.task?.start ?? '')
  const [error, setError] = useState('')
  return <Modal title={'کار برای ' + date.name} onClose={close}>
    <form className="form-grid" onSubmit={(event) => {
      event.preventDefault()
      const duration = parseInteger(minutes, 1, 1440)
      if (!title.trim() || duration === null) {
        setError('عنوان کار را وارد کن و زمان را به‌صورت عدد صحیح بین ۱ تا ۱۴۴۰ دقیقه بنویس.')
        return
      }
      if(start && clockMinutes(start)+duration>1440) return setError('پایان کار باید در همین روز باشد.')
      save({ start, title: title.trim(), minutes: duration, date: date.key, id: date.task?.id ?? id(), done: date.task?.done ?? false })
    }}>
      <label>عنوان کار<input required autoFocus maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="مثل مرور یادداشت‌ها" /></label>
      <label>شروع (اختیاری)<input type="time" value={start} onChange={e=>setStart(e.target.value)}/></label><label>زمان تخمینی به دقیقه<input required inputMode="numeric" value={minutes} onChange={(event) => setMinutes(event.target.value)} placeholder="۲۵" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" type="submit"><Plus size={19} /> افزودن کار</button>
    </form>
  </Modal>
}

export default function Planner({ data, today, update, visibleTabs, calendarDay:selected,setCalendarDay:setSelected }) {

  const [adding, setAdding] = useState(null)
  const dates = weekDates(selected)
  const key = dateKey(dates[0])
  const summary = data.weeks[key] ?? blanks
  const days = dates.map((date, index) => {
    const key = dateKey(date)
    const tasks = data.tasks.filter((task) => task.date === key)
    return {
      key, name: weekdays[index], initial: initials[dayIndex(date)], number: persianParts(date).day, tasks,
      planned: tasks.reduce((sum, task) => sum + task.minutes, 0),
      completed: tasks.reduce((sum, task) => sum + (task.done ? task.minutes : 0), 0),
    }
  })
  return <>
    <PageHeader title="برنامه‌ریز هفتگی" description="برای هر روز وقت بگذار و کارهای انجام‌شده را علامت بزن.">
      <Period label={shortDate(dates[0]) + ' تا ' + shortDate(dates[6])}
        previous={() => setSelected(addDays(selected, -7))} next={() => setSelected(addDays(selected, 7))} />
    <button className="secondary" onClick={()=>setSelected(today)}>امروز</button></PageHeader>
    <details><summary>تمرکز و پاداش هفته</summary><div className="weekly-focus">
      {fields.map(({ key: field, title, placeholder, icon: Icon, tone }) => <label className="card focus-field" key={field}>
        <span className={'metric-icon ' + tone}><Icon size={20} /></span>
        <span><strong>{title}</strong><textarea rows={2} maxLength={220} placeholder={placeholder} value={summary[field]}
          onChange={(event) => {
            const value = event.target.value
            update((state) => ({ ...state, weeks: { ...state.weeks, [key]: { ...(state.weeks[key] ?? blanks), [field]: value } } }))
          }} /></span>
      </label>)}
    </div>

    </details><section className="card section-card">
      <CardHeading title="کارهای هفته" detail="شنبه تا جمعه" icon={CalendarDays} />
      <div className="seven">{days.map((d,i)=><button key={d.key} aria-label={d.name} aria-pressed={d.key===dateKey(selected)} onClick={()=>setSelected(dates[i])}>{d.initial}<b>{fa(d.number)}</b></button>)}</div>
      <Timeline data={data} day={dateKey(selected)} visibleTabs={visibleTabs}/>
      <div className="planner-scroll" tabIndex={0} aria-label="برنامه هفتگی قابل پیمایش">
        <div className="planner-days">
          {days.filter(d=>d.key===dateKey(selected)).map((day) => <article className={'planner-day' + (day.key === dateKey(today) ? ' current-day' : '')} key={day.key}>
            <div className="planner-day-title"><div><strong>{day.name}</strong><span>{fa(day.number)}</span></div>
              <button type="button" className="icon-btn" onClick={() => setAdding(day)} aria-label={'افزودن کار برای ' + day.name}><Plus size={18} /></button>
            </div>
            <div className="planner-tasks">
              {!day.tasks.length && <Empty>کاری ثبت نشده است.</Empty>}
              {day.tasks.map((task) => <div className={'planner-task' + (task.done ? ' completed' : '')} key={task.id}>
                <CheckButton label={task.title} checked={task.done} onClick={() => update((state) => ({
                  ...state, tasks: state.tasks.map((item) => item.id === task.id ? { ...item, done: !item.done } : item),
                }))} />
                <div><button className="entry-title" onClick={()=>setAdding({...day,task})}>{task.title} ✎</button><small>{task.start ? persianClock(task.start)+' · ' : ''}{fa(task.minutes)} دقیقه</small></div>
                <button className="icon-btn subtle" type="button" aria-label={'حذف ' + task.title} onClick={() => update((state) => ({
                  ...state, tasks: state.tasks.filter((item) => item.id !== task.id),
                }))}><Trash2 size={15} /></button>
              </div>)}
            </div>
            <div className="day-totals"><small>برنامه‌ریزی {minutesLabel(day.planned)}</small><small>انجام‌شده {minutesLabel(day.completed)}</small></div>
          </article>)}
        </div>
      </div>
    </section>
    <section className="card section-card planner-chart">
      <CardHeading title="بهره‌وری هفته" detail="زمان برنامه‌ریزی‌شده و انجام‌شده" icon={BarChart3} />
      <div className="chart-legend"><span><i style={{ background: '#c4b5ef' }} /> برنامه‌ریزی‌شده</span><span><i style={{ background: '#8466d7' }} /> انجام‌شده</span></div>
      <div className="chart" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={days} margin={{ left: 0, right: 12, top: 8 }} barGap={5}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
            <XAxis reversed dataKey="name" tick={axisStyle} tickLine={false} axisLine={false} interval={0} tickFormatter={(name) => days.find((day) => day.name === name)?.initial} />
            <YAxis orientation="right" width={47} tickFormatter={(minutes) => fa(minutes / 60)} tick={axisStyle} tickLine={false} axisLine={false} />
            <Tooltip formatter={(value, name) => [minutesLabel(value), name]} contentStyle={tooltipStyle} />
            <Bar dataKey="planned" name="برنامه‌ریزی‌شده" fill="#c4b5ef" radius={[5, 5, 0, 0]} maxBarSize={27} isAnimationActive={false} />
            <Bar dataKey="completed" name="انجام‌شده" fill="#8466d7" radius={[5, 5, 0, 0]} maxBarSize={27} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
    {adding && <TaskForm date={adding} close={() => setAdding(null)} save={(task) => {
      update((state) => ({ ...state, tasks: adding.task ? state.tasks.map(t=>t.id===task.id?task:t) : [...state.tasks, task] }))
      setAdding(null)
    }} />}
  </>
}
