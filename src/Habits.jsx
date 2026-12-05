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
  const days = Array.from({ length: 31 }, (_, index) => month.days[index])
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
    return { day: index + 1, progress: date ? Math.round(completion(checked, eligible.length)) : null }
  })
  return <>
    <PageHeader title="ردیاب عادت‌ها" description="عادت‌هایت را ثبت کن و روند پیشرفتت را ببین.">
      <Period label={month.label} previous={() => setSelected(shiftMonth(selected, -1))} next={() => setSelected(shiftMonth(selected, 1))} />
      <button type="button" className="primary" onClick={() => setEditing({ start: todayKey })}><Plus size={20} /> عادت جدید</button>
    </PageHeader>

    <div className="analytics-grid">
      <section className="card section-card">
        <CardHeading title="نمودار پیشرفت روزانه" detail="درصد عادت‌های انجام‌شده در هر روز" icon={Activity} />
        <div className="chart" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={daily} margin={{ left: 0, right: 12, top: 10, bottom: 0 }}>
              <defs><linearGradient id="habit-area-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#d38ee0" stopOpacity=".55" /><stop offset="100%" stopColor="#d38ee0" stopOpacity=".03" /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
              <XAxis reversed dataKey="day" ticks={[1, 5, 10, 15, 20, 25, 31]} tickFormatter={fa} tick={axisStyle} axisLine={false} tickLine={false} />
              <YAxis orientation="right" width={48} domain={[0, 100]} tickFormatter={percent} tick={axisStyle} axisLine={false} tickLine={false} />
              <Tooltip labelFormatter={(day) => 'روز ' + fa(day)} formatter={(value) => [percent(value), 'پیشرفت']} contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="progress" stroke="#ad73cf" strokeWidth={3} fill="url(#habit-area-fill)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="card section-card">
        <CardHeading title="پیشرفت هفتگی" icon={Target} />
        <div className="weekly-rings">{groups.map(({ name, done, total }, index) => <div key={name}>
          <Ring value={completion(done, total)} color={palette[index]} size={63} />
          <span>{name}</span><small>{fa(done)} از {fa(total)}</small>
        </div>)}</div>
      </section>
    </div>

    <section className="card section-card matrix-card">
      <CardHeading title="جدول عادت‌های روزانه" detail="جدول را افقی پیمایش کن تا همه روزها را ببینی." icon={Grid2X2} />
      {habits.length === 0 ? <Empty>برای این ماه عادتی ثبت نشده است.</Empty> :
        <div className="matrix-scroll" tabIndex={0} aria-label="جدول قابل پیمایش عادت‌ها">
          <table className="matrix">
            <thead>
              <tr><th className="habit-column" scope="col" rowSpan={2}>عادت</th>
                {groups.map(({ name }, index) => <th className="week-heading" scope="colgroup" key={name} colSpan={index === 4 ? 3 : 7} style={{ '--week': palette[index] }}>{name}</th>)}
                <th scope="col" className="progress-column" rowSpan={2}>پیشرفت</th></tr>
              <tr>{days.map((date, index) => <th scope="col" className={date && dateKey(date) === todayKey ? 'matrix-today' : ''} key={index} style={{ '--week': palette[Math.floor(index / 7)] }}>
                {fa(index + 1)}<small>{date ? initials[dayIndex(date)] : '–'}</small>
              </th>)}</tr>
            </thead>
            <tbody>{habits.map((habit) => {
              const count = habitCount(data, habit, month.days)
              const target = habit.target
              return <tr key={habit.id}>
                <th scope="row" className="habit-column"><button type="button" className="habit-edit" onClick={() => setEditing(habit)} aria-label={'ویرایش ' + habit.title}>
                  <span>{habit.emoji}</span><span><strong>{habit.title}</strong><small>هدف {fa(habit.target)} روز</small></span><Pencil size={14} />
                </button></th>
                {days.map((date, index) => {
                  const key = date && dateKey(date)
                  const checked = key && habitDone(data, habit.id, key)
                  return <td key={index} style={{ '--week': palette[Math.floor(index / 7)] }}>
                    <button type="button" className={'matrix-check' + (checked ? ' marked' : '')} disabled={!key || key < habit.start}
                      aria-label={habit.title + '، روز ' + fa(index + 1)} aria-pressed={Boolean(checked)} onClick={() => toggleHabit(habit.id, key)}><Check size={16} /></button>
                  </td>
                })}
                <td className="progress-column"><div className="habit-progress"><span style={{ width: Math.min(100, completion(count, target)) + '%' }} /></div><small>{fa(count)} از {fa(target)}</small></td>
              </tr>
            })}</tbody>
          </table>
        </div>}
    </section>
    {editing && <HabitForm habit={editing} close={() => setEditing(null)} save={(habit) => {
      update((state) => ({
        ...state, habits: habit.id ? state.habits.map((item) => item.id === habit.id ? habit : item) : [...state.habits, { ...habit, id: id() }],
      }))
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
