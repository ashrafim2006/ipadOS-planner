import { CalendarCheck, CalendarDays, CircleCheckBig, Clock3, Flame, ListTodo, NotebookPen, Sparkles, Target, Trash2, Trophy, Wallet } from 'lucide-react'
import { AddLine, CardHeading, CheckButton, Empty, Metric, PageHeader, Ring, TextLink } from './ui'
import { completion, dateKey, fa, finances, fullDate, habitDone, id, monthlyProgress, monthInfo, percent, streaks, weekDates } from './data'

export default function Dashboard({ data, today, update, toggleHabit, navigate, visibleTabs }) {
  const key = dateKey(today)
  const month = monthInfo(today)
  const progress = monthlyProgress(data, month)
  const rate = completion(progress.done, progress.total)
  const { current, best } = streaks(data, today)
  const { income, savings } = finances(data, month)
  const dates = weekDates(today).map(dateKey)
  const focus = data.sessions.filter((session) => dates.includes(session.date)).reduce((sum, session) => sum + session.minutes, 0)
  const tasks = data.tasks.filter((task) => task.date === key)
  const habits = data.habits.filter((habit) => habit.start <= key)
  const entries = [
    ...tasks.map((task) => ({ ...task, detail: fa(task.minutes) + ' دقیقه', icon: ListTodo, toggle: () => update((state) => ({
      ...state, tasks: state.tasks.map((item) => item.id === task.id ? { ...item, done: !item.done } : item),
    })) })),
    ...habits.map((habit) => ({ ...habit, done: habitDone(data, habit.id, key), detail: 'عادت روزانه', toggle: () => toggleHabit(habit.id, key) })),
  ]
  const done = entries.filter((entry) => entry.done).length
  return <>
    <PageHeader title="داشبورد" description="برنامه و پیشرفت امروزت در یک نگاه.">
      <span className="date-pill"><CalendarDays size={18} />{fullDate(today)}</span>
    </PageHeader>

    <section className="hero">
      <div className="hero-copy">
        <span className="hero-label"><Sparkles size={16} /> پیشرفت ماهانه</span>
        <h2>پیشرفت عادت‌ها و هدف‌ها</h2>
        <p>در {month.label}، {fa(progress.done)} مورد از {fa(progress.total)} مورد برنامه‌ریزی‌شده تکمیل شده است.</p>
        {visibleTabs.includes('habits') && <button type="button" className="hero-link" onClick={() => navigate('habits')}><Target size={17} /> مشاهده عادت‌ها</button>}
      </div>
      <div className="hero-graphic">
        <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
        <div className="hero-spark"><Sparkles size={23} strokeWidth={1.5} /></div>
        <Ring value={rate} size={172} thickness={13} color="#f4d7ff" track="#ffffff2b">
          <strong>{percent(rate)}</strong><small>{fa(progress.done)} از {fa(progress.total)}</small>
        </Ring>
      </div>
    </section>

    <section className="metrics" aria-label="شاخص‌های عملکرد">
      <Metric title="تداوم فعلی" value={fa(current)} unit="روز" detail="انجام عادت در روزهای پیاپی" icon={Flame} tone="peach" />
      <Metric title="بیشترین تداوم" value={fa(best)} unit="روز" detail="رکورد انجام عادت‌ها" icon={Trophy} tone="lilac" />
      <Metric title="تمرکز این هفته" value={fa(focus / 60)} unit="ساعت" detail="زمان ثبت‌شده با تایمر" icon={Clock3} tone="blue" />
      <Metric title="نرخ پس‌انداز" value={income ? percent(savings / income * 100) : '—'} detail="سهم پس‌انداز از درآمد ماه" icon={Wallet} tone="mint" />
    </section>

    <div className="dashboard-grid">
      <section className="card section-card">
        <CardHeading title="برنامه امروز" detail={fa(done) + ' از ' + fa(entries.length) + ' مورد انجام شده'} icon={CalendarCheck}
          action={visibleTabs.includes('planner') && <TextLink onClick={() => navigate('planner')}>برنامه هفتگی</TextLink>} />
        <div className="today-progress" aria-hidden="true"><span style={{ width: completion(done, entries.length) + '%' }} /></div>
        <div className="activity-list">
          {entries.length === 0 && <Empty>برای امروز کاری یا عادتی ثبت نشده است.</Empty>}
          {entries.map((item) => <div className={'activity-row' + (item.done ? ' completed' : '')} key={item.id}>
            <span className="activity-icon">{item.emoji || <item.icon size={16} />}</span>
            <span className="entry-title">{item.title}</span><span className="activity-detail">{item.detail}</span>
            <CheckButton label={item.title} checked={item.done} onClick={item.toggle} />
          </div>)}
        </div>
      </section>

      <section className="card section-card notes-card">
        <CardHeading title="یادداشت‌ها" detail="چک‌لیست سریع" icon={NotebookPen} />
        {data.notes.length === 0 && <Empty>چک‌لیست هنوز خالی است.</Empty>}
        <div className="note-list">
          {data.notes.map((note) => <div className={'note-row' + (note.done ? ' completed' : '')} key={note.id}>
            <CheckButton label={note.title} checked={note.done} onClick={() => update((state) => ({
              ...state, notes: state.notes.map((item) => item.id === note.id ? { ...item, done: !item.done } : item),
            }))} />
            <span className="entry-title">{note.title}</span>
            <button type="button" className="icon-btn subtle" aria-label={'حذف ' + note.title} onClick={() => update((state) => ({
              ...state, notes: state.notes.filter((item) => item.id !== note.id),
            }))}><Trash2 size={16} /></button>
          </div>)}
        </div>
        <AddLine placeholder="افزودن یادداشت" onAdd={(title) => update((state) => ({
          ...state, notes: [...state.notes, { id: id(), title, done: false }],
        }))} />
        <div className="notes-summary"><CircleCheckBig size={16} />{fa(data.notes.filter((note) => note.done).length)} یادداشت انجام شده</div>
      </section>
    </div>
  </>
}
