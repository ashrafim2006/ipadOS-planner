import { useState } from 'react'
import { BookOpen, CalendarDays, Download, GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react'
import { CardHeading, CheckButton, Empty, Modal, PageHeader, Period } from './ui'
import { addDays, dateKey, fromKey, fullDate, id, minutesLabel, parseInteger, parsePersianDate, persianDateInput } from './data'
import { downloadStudyCalendar, lunarDate, occursOn, persianClock, studyDuration, validClock } from './studyData.js'

function StudyForm({ draft, day, close, save, remove }) {
  const [values, setValues] = useState(() => ({
    kind: draft?.kind ?? 'study', mode: draft?.mode ?? 'fixed', title: draft?.title ?? '',
    date: persianDateInput(draft ? fromKey(draft.date) : day), start: draft?.start || '16:00',
    end: draft?.end || '17:00', minutes: String(draft?.minutes || 45),
    until: draft?.until ? persianDateInput(fromKey(draft.until)) : '',
    repeat: Boolean(draft?.until), course: draft?.course ?? '', teacher: draft?.teacher ?? '',
    location: draft?.location ?? '', notes: draft?.notes ?? '',
  }))
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)
  const isClass = values.kind === 'class'
  const fixed = isClass || values.mode === 'fixed'
  const field = (key) => ({ value: values[key], onChange: (event) => {
    const value = event.target.value
    setValues((current) => ({ ...current, [key]: value }))
  } })
  function submit(event) {
    event.preventDefault()
    const date = parsePersianDate(values.date)
    const until = values.repeat ? parsePersianDate(values.until) : null
    if (!values.title.trim() || !date || (values.repeat && (!until || dateKey(until) < dateKey(date)))) {
      setError('عنوان و تاریخ شمسی معتبر وارد کن. پایان تکرار باید روز شروع یا بعد از آن باشد.')
      return
    }
    const minutes = fixed ? 0 : parseInteger(values.minutes, 1, 1440)
    if (fixed ? !validClock(values.start) || !validClock(values.end) || values.end <= values.start : minutes === null) {
      setError(fixed ? 'زمان پایان باید بعد از زمان شروع در همان روز باشد.' : 'مدت مطالعه باید بین ۱ تا ۱۴۴۰ دقیقه باشد.')
      return
    }
    save({
      id: draft?.id ?? id(), kind: values.kind, mode: fixed ? 'fixed' : 'floating', title: values.title.trim(),
      date: dateKey(date), until: until ? dateKey(until) : '', start: fixed ? values.start : '',
      end: fixed ? values.end : '', minutes, course: values.course.trim(),
      teacher: isClass ? values.teacher.trim() : '', location: isClass ? values.location.trim() : '',
      notes: values.notes.trim(), done: draft?.done ?? {},
    })
  }
  return <Modal title={draft ? 'ویرایش برنامه درسی' : 'افزودن به برنامه درسی'} onClose={close}>
    <form className="form-grid" onSubmit={submit}>
      <div className="form-split">
        <label>نوع برنامه<select {...field('kind')}><option value="study">مطالعه</option><option value="class">کلاس</option></select></label>
        {!isClass && <label>نوع بازه<select {...field('mode')}><option value="fixed">فیکس</option><option value="floating">شناور</option></select></label>}
      </div>
      <label>عنوان<input autoFocus required maxLength={100} {...field('title')} /></label>
      <div className="form-split">
        <label>تاریخ شمسی<input required dir="ltr" className="persian-date-input" placeholder="۱۴۰۵/۰۹/۱۴" maxLength={14} {...field('date')} /></label>
        <label>نام درس<input maxLength={100} {...field('course')} /></label>
      </div>
      <div className="form-split">
        {fixed ? <>
          <label>ساعت شروع<input type="time" required {...field('start')} /></label>
          <label>ساعت پایان<input type="time" required {...field('end')} /></label>
        </> : <label>مدت مطالعه به دقیقه<input required inputMode="numeric" {...field('minutes')} /></label>}
      </div>
      {isClass && <div className="form-split">
        <label>نام مدرس<input maxLength={100} {...field('teacher')} /></label>
        <label>محل یا لینک کلاس<input maxLength={250} {...field('location')} /></label>
      </div>}
      <label className="study-repeat"><input type="checkbox" checked={values.repeat} onChange={(event) => {
        const repeat = event.target.checked
        setValues((current) => ({ ...current, repeat }))
      }} /> تکرار هفتگی در همین روز هفته</label>
      {values.repeat && <label>تاریخ پایان تکرار<input required dir="ltr" className="persian-date-input" placeholder="۱۴۰۵/۱۲/۲۹" maxLength={14} {...field('until')} /></label>}
      <label>یادداشت<textarea maxLength={1000} rows={3} {...field('notes')} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      {confirm && <p className="error" role="alert">با حذف، همه تکرارهای این برنامه هم حذف می‌شوند.</p>}
      <div className="form-actions"><button className="primary" type="submit">ذخیره</button>
        {draft && <button className="danger-btn" type="button" onClick={() => confirm ? remove(draft.id) : setConfirm(true)}>
          <Trash2 size={17} />{confirm ? 'تأیید حذف' : 'حذف برنامه'}
        </button>}
      </div>
    </form>
  </Modal>
}

export default function Study({ data, today, calendarDay: day, setCalendarDay: setDay, update, navigate, visibleTabs }) {
  const [editing, setEditing] = useState(undefined)
  const key = dateKey(day)
  const entries = data.study.filter((item) => occursOn(item, key))
  const fixed = entries.filter(({ mode }) => mode === 'fixed').sort((a, b) => a.start.localeCompare(b.start))
  const floating = entries.filter(({ mode }) => mode === 'floating')
  const overlap = fixed.some((item, index) => fixed.slice(0, index).some((earlier) => earlier.end > item.start))
  function entry(item) {
    const Icon = item.kind === 'class' ? GraduationCap : BookOpen
    const details = [item.course, item.teacher, item.location].filter(Boolean).join(' · ')
    return <li className={'study-item' + (item.done[key] ? ' completed' : '')} key={item.id}>
      <div className="study-item-time">{item.mode === 'fixed'
        ? <span><bdi>{persianClock(item.start)}</bdi> تا <bdi>{persianClock(item.end)}</bdi></span>
        : minutesLabel(item.minutes)}</div>
      <div className="study-item-main"><Icon size={18} />
        <div><strong className="entry-title">{item.title}</strong>
          <small>{item.kind === 'class' ? 'کلاس' : 'مطالعه'}{details && ' · ' + details}{item.until && ' · تکرار هفتگی'}</small>
          {item.notes && <p>{item.notes}</p>}
        </div>
      </div>
      <CheckButton label={'انجام ' + item.title} checked={Boolean(item.done[key])}
        onClick={() => update((state) => ({ ...state, study: state.study.map((entry) => {
          if (entry.id !== item.id) return entry
          const done = { ...entry.done }
          if (done[key]) delete done[key]
          else done[key] = true
          return { ...entry, done }
        }) }))} />
      <button className="icon-btn" type="button" aria-label={'ویرایش ' + item.title} onClick={() => setEditing(item)}><Pencil size={17} /></button>
    </li>
  }
  return <>
    <PageHeader title="برنامه‌ریزی درسی">
      {visibleTabs.includes('calendar') && <button type="button" className="secondary" onClick={() => navigate('calendar')}><CalendarDays size={18} /> تقویم سالانه</button>}
      <button type="button" className="primary" onClick={() => setEditing(null)}><Plus size={19} /> برنامه جدید</button>
    </PageHeader>
    <div className="study-daybar">
      <Period label={fullDate(day)} previous={() => setDay(addDays(day, -1))} next={() => setDay(addDays(day, 1))} />
      <button type="button" className="secondary" onClick={() => setDay(today)}>امروز</button>
      <small>{lunarDate(day)} قمری</small>
    </div>
    <section className="card section-card study-panel">
      <CardHeading title="خط زمانی روز" detail={entries.length ? minutesLabel(entries.reduce((sum, item) => sum + studyDuration(item), 0)) + ' برنامه‌ریزی شده' : ''} icon={CalendarDays} />
      {overlap && <p className="error">ساعت بعضی از برنامه‌های این روز با هم هم‌پوشانی دارد.</p>}
      {fixed.length ? <ol className="study-list timeline">{fixed.map(entry)}</ol> : <Empty>برای این روز کلاس یا بازهٔ فیکس ثبت نشده است.</Empty>}
    </section>
    <section className="card section-card study-panel">
      <CardHeading title="مطالعهٔ شناور" icon={BookOpen} />
      {floating.length ? <ul className="study-list">{floating.map(entry)}</ul> : <Empty>برای این روز بازهٔ شناور ثبت نشده است.</Empty>}
    </section>
    <div className="study-export">
      <button className="secondary" type="button" disabled={!entries.length} onClick={() => downloadStudyCalendar(entries, key)}><Download size={18} /> خروجی این روز</button>
      <button className="secondary" type="button" disabled={!data.study.length} onClick={() => downloadStudyCalendar(data.study)}><Download size={18} /> خروجی کل برنامه</button>
      <small>فایل تقویم ICS، بازه‌های شناور را به‌صورت رویداد تمام‌روز با ذکر مدت ثبت می‌کند.</small>
    </div>
    {editing !== undefined && <StudyForm draft={editing} day={day} close={() => setEditing(undefined)}
      save={(item) => {
        update((state) => ({ ...state, study: editing ? state.study.map((entry) => entry.id === item.id ? item : entry) : [...state.study, item] }))
        if (!editing || !occursOn(item, key)) setDay(fromKey(item.date))
        setEditing(undefined)
      }} remove={(itemId) => {
        update((state) => ({ ...state, study: state.study.filter((item) => item.id !== itemId) }))
        setEditing(undefined)
      }} />}
  </>
}
