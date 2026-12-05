import { useEffect, useState } from 'react'
import { ChevronDown, Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { dateKey, id } from './data'

const twoDigits = new Intl.NumberFormat('fa-IR', { minimumIntegerDigits: 2, useGrouping: false })
const displayTime = (seconds) => twoDigits.format(Math.floor(seconds / 60)) + ':' + twoDigits.format(seconds % 60)

export default function FocusTimer({ timer, update, open, onOpen, defaultMinutes }) {
  const [minutes, setMinutes] = useState(defaultMinutes)
  const [now, setNow] = useState(Date.now)
  const [finished, setFinished] = useState(false)
  const end = timer?.end
  const timerId = timer?.id
  const timerMinutes = timer?.minutes

  useEffect(() => {
    if (!end) return
    const tick = () => {
      const current = Date.now()
      setNow(current)
      if (current < end) return
      setFinished(true)
      update((state) => {
        if (state.timer?.id !== timerId || state.timer.end !== end) return state
        const sessions = state.sessions.some((session) => session.id === timerId)
          ? state.sessions : [...state.sessions, { id: timerId, date: dateKey(new Date(end)), minutes: timerMinutes }]
        return { ...state, sessions, timer: null }
      })
    }
    tick()
    const interval = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [end, timerId, timerMinutes, update])

  const seconds = end ? Math.max(0, Math.ceil((end - now) / 1000)) : (timer?.remaining ?? (finished ? 0 : minutes * 60))
  function control() {
    const current = Date.now()
    const newId = id()
    setNow(current)
    setFinished(false)
    update((state) => {
      if (state.timer?.end) {
        const remaining = Math.ceil((state.timer.end - current) / 1000)
        return remaining > 0 ? { ...state, timer: { ...state.timer, remaining, end: null } } : state
      }
      const next = state.timer ?? { id: newId, minutes, remaining: minutes * 60 }
      return { ...state, timer: { ...next, end: current + next.remaining * 1000 } }
    })
  }
  function reset(nextMinutes = minutes) {
    setMinutes(nextMinutes)
    setFinished(false)
    update((state) => ({ ...state, timer: null }))
  }

  return <aside className="timer-wrap" aria-label="تایمر تمرکز">
    {open && <div className="card timer-panel">
      <div className="card-heading"><h2><Timer size={21} /> تایمر تمرکز</h2><button className="icon-btn" type="button" onClick={onOpen} aria-label="جمع‌کردن تایمر"><ChevronDown size={20} /></button></div>
      <div className="timer-digits" dir="ltr" role="timer">{displayTime(seconds)}</div>
      {finished && <p className="timer-finished" role="status">جلسه تمرکز ثبت شد.</p>}
      <div className="segmented timer-presets">
        {[15, 25, 50].map((preset) => <button type="button" key={preset} disabled={Boolean(timer)}
          aria-pressed={(timer?.minutes ?? minutes) === preset} onClick={() => reset(preset)}>{twoDigits.format(preset)} دقیقه</button>)}
      </div>
      <div className="timer-controls">
        <button type="button" className="primary" onClick={control}>{end ? <Pause size={18} /> : <Play size={18} />}
          {end ? 'مکث' : timer ? 'ادامه' : 'شروع'}</button>
        <button type="button" className="icon-btn" onClick={() => reset()} aria-label="بازنشانی تایمر"><RotateCcw size={19} /></button>
      </div>
    </div>}
    {!open && <button type="button" className="timer-fab" onClick={onOpen}><Timer size={22} /> <span>{timer ? <bdi>{displayTime(seconds)}</bdi> : 'تایمر تمرکز'}</span></button>}
  </aside>
}