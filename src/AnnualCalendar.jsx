import { useRef } from 'react'
import { CalendarDays } from 'lucide-react'
import { CardHeading, Empty, PageHeader } from './ui'
import { dateKey, dayIndex, fa, fullDate, initials, monthInfo, parsePersianDate, persianParts, shiftMonth, weekdays } from './data'
import { lunarDate, occursOn } from './studyData.js'

const yearNumber = new Intl.NumberFormat('fa-IR', { useGrouping: false })

export default function AnnualCalendar({ today, data, calendarDay: day, setCalendarDay: setDay, navigate, visibleTabs }) {
  const summary = useRef(null)
  const thisYear = persianParts(today).year
  const year = persianParts(day).year
  const selected = dateKey(day)
  const todayKey = dateKey(today)
  const months = []
  let current = parsePersianDate(year + '/1/1')
  for (let index = 0; index < 12; index++) {
    months.push(monthInfo(current))
    current = shiftMonth(current, 1)
  }
  const entries = data.study.filter((item) => occursOn(item, selected))
  const tasks = data.tasks.filter((item) => item.date === selected)
  return <>
    <PageHeader title="تقویم سالانه">
      <div className="segmented" aria-label="سال تقویم">
        {[thisYear, thisYear + 1].map((value) => <button key={value} type="button" aria-pressed={year === value}
          onClick={() => setDay(value === thisYear ? today : parsePersianDate(value + '/1/1'))}>{yearNumber.format(value)}</button>)}
      </div>
      <button type="button" className="secondary" onClick={() => setDay(today)}>امروز</button>
    </PageHeader>
    <section ref={summary} tabIndex={-1} aria-label="برنامهٔ روز انتخاب‌شده" className="card section-card calendar-day">
      <CardHeading title={fullDate(day)} detail={lunarDate(day) + ' قمری، بر پایهٔ تقویم محاسباتی'} icon={CalendarDays}
        action={visibleTabs.includes('study') && <button type="button" className="primary" onClick={() => navigate('study')}>برنامهٔ درسی این روز</button>} />
      {entries.length + tasks.length === 0 ? <Empty>برای این روز برنامه‌ای ثبت نشده است.</Empty>
        : <ul>{[...entries, ...tasks].map((item) => <li key={(item.kind || 'task') + item.id}>{item.title}</li>)}</ul>}
    </section>
    <div className="year-calendar">
      {months.map(({ label, start, days }) => <section key={label} className="card calendar-month" aria-label={label}>
        <h2>{label}</h2>
        <div className="calendar-grid">
          {initials.map((initial, index) => <span className="calendar-weekday" key={initial} title={weekdays[index]}>{initial}</span>)}
          {Array.from({ length: dayIndex(start) }, (_, index) => <span aria-hidden="true" key={'blank-' + index} />)}
          {days.map((date, index) => {
            const key = dateKey(date)
            const marked = data.study.some((item) => occursOn(item, key)) || data.tasks.some((item) => item.date === key)
            return <button type="button" key={key} aria-label={fullDate(date) + (marked ? '، دارای برنامه' : '')}
              aria-pressed={key === selected} aria-current={key === todayKey ? 'date' : undefined}
              onClick={() => {
                setDay(date)
                summary.current?.focus()
                summary.current?.scrollIntoView({ block: 'nearest' })
              }}>{fa(index + 1)}{marked && <i aria-hidden="true" />}</button>
          })}
        </div>
      </section>)}
    </div>
  </>
}
