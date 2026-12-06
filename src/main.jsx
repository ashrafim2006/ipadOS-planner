import { StrictMode, useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CalendarDays, CalendarRange, ChartNoAxesCombined, GraduationCap, House, Moon, PanelRightClose, PanelRightOpen, Settings2, Sun, Wallet, Waypoints } from 'lucide-react'
import '@fontsource-variable/vazirmatn'
import './styles.css'
import Dashboard from './Dashboard'
import Habits from './Habits'
import Planner from './Planner'

import FocusTimer from './FocusTimer'
import Settings from './Settings'
import Study from './Study'
import AnnualCalendar from './AnnualCalendar'
import { dateKey } from './data'
import { load, storageKey, withStudyDefaults } from './storage'

const views = [
  { key: 'dashboard', title: 'داشبورد', icon: House, View: Dashboard },
  { key: 'habits', title: 'ردیاب عادت‌ها', icon: ChartNoAxesCombined, View: Habits },
  { key: 'planner', title: 'برنامه‌ریز هفتگی', icon: CalendarRange, View: Planner },

  { key: 'study', title: 'برنامه‌ریزی درسی', icon: GraduationCap, View: Study },
  { key: 'calendar', title: 'تقویم سالانه', icon: CalendarDays, View: AnnualCalendar },
]
const initialView = () => views.find(({ key }) => '#' + key === window.location.hash)?.key ?? 'dashboard'
const darkScheme = window.matchMedia('(prefers-color-scheme: dark)')

function App() {
  const [today, setToday] = useState(() => new Date())
  const [initial] = useState(() => load(today))
  const [data, update] = useState(initial.data)
  const [protectedStorage, setProtectedStorage] = useState(initial.protected)
  const [writeError, setWriteError] = useState(false)
  const [requestedView, setActive] = useState(initialView)
  const [calendarDay, setCalendarDay] = useState(today)
  const [collapsed, setCollapsed] = useState(false)
  const [settings, setSettings] = useState(false)
  const [timerOpen, setTimerOpen] = useState(false)
  const [systemDark, setSystemDark] = useState(darkScheme.matches)
  const main = useRef(null)
  const isDark = data.theme === 'dark' || (data.theme === 'system' && systemDark)
  const shownViews = data.tabs.filter(({ enabled }) => enabled).map(({ key }) => views.find((view) => view.key === key))
  const active = shownViews.some(({ key }) => key === requestedView) ? requestedView : shownViews[0].key
  const home = shownViews.some(({ key }) => key === 'dashboard') ? 'dashboard' : shownViews[0].key

  useEffect(() => {
    const refresh = () => setToday((current) => dateKey(current) === dateKey(new Date()) ? current : new Date())
    const interval = setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  useEffect(() => {
    const onHash = () => setActive(initialView())
    const onTheme = (event) => setSystemDark(event.matches)
    window.addEventListener('hashchange', onHash)
    darkScheme.addEventListener('change', onTheme)
    return () => {
      window.removeEventListener('hashchange', onHash)
      darkScheme.removeEventListener('change', onTheme)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]').content = isDark ? '#17191e' : '#f6f7f4'
  }, [isDark])

  useEffect(() => {
    if (protectedStorage) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
      setWriteError(false)
    } catch {
      setWriteError(true)
    }
  }, [data, protectedStorage])

  function navigate(key) {
    if (active === key || !shownViews.some((view) => view.key === key)) return
    setActive(key)
    window.location.hash = key
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }

  const toggleHabit = useCallback((habitId, key) => {
    update((state) => {
      const habit = state.habits.find(({ id }) => id === habitId)
      if (!habit || key < habit.start) return state
      const days = { ...state.checks[habitId] }
      if (days[key]) delete days[key]
      else days[key] = true
      return { ...state, checks: { ...state.checks, [habitId]: days } }
    })
  }, [])

  const { View, title } = views.find(({ key }) => key === active)
  const ThemeIcon = isDark ? Sun : Moon
  const CollapseIcon = collapsed ? PanelRightOpen : PanelRightClose
  return <div className={'app' + (collapsed ? ' collapsed' : '')}>
    <aside className="sidebar">
      <div className="brand-row">
        <button type="button" className="brand" onClick={() => navigate(home)} aria-label="روال، صفحه اصلی">
          <span className="brand-icon"><Waypoints size={24} strokeWidth={2} /></span>
          <span className="brand-label"><strong>روال</strong></span>
        </button>
        <button type="button" className="icon-btn collapse-btn" aria-label={collapsed ? 'بازکردن نوار کناری' : 'جمع‌کردن نوار کناری'}
          aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}><CollapseIcon size={19} /></button>
      </div>
      <a className="credit" href="https://github.com/ashrafim2006" target="_blank" rel="noreferrer">ساخته شده توسط محمد اشرفی</a>
<nav className="side-nav" aria-label="بخش‌های برنامه">
        <p>فضای کاری</p>
        {shownViews.map(({ key, title, icon: Icon }) => <button key={key} type="button" className="nav-item" title={title}
          aria-current={active === key ? 'page' : undefined} onClick={() => navigate(key)}>
          <Icon size={21} strokeWidth={1.85} /><span>{title}</span>
        </button>)}
      </nav>
      <div className="sidebar-footer">
        <button className="nav-item" type="button" title="تنظیمات" onClick={() => setSettings(true)}><Settings2 size={20} /><span>تنظیمات</span></button>
        <button className="nav-item" type="button" title={isDark ? 'حالت روشن' : 'حالت تیره'} onClick={() => update((state) => ({ ...state, theme: isDark ? 'light' : 'dark' }))}>
          <ThemeIcon size={20} /><span>{isDark ? 'حالت روشن' : 'حالت تیره'}</span>
        </button>
      </div>
    </aside>

    <header className="mobile-header">
      <div><button type="button" className="brand" onClick={() => navigate(home)} aria-label="روال، صفحه اصلی"><span className="brand-icon"><Waypoints size={22} /></span><strong>روال</strong></button><a className="credit" href="https://github.com/ashrafim2006" target="_blank" rel="noreferrer">ساخته شده توسط محمد اشرفی</a></div>
      <div>
        <button type="button" className="icon-btn" aria-label={isDark ? 'حالت روشن' : 'حالت تیره'} onClick={() => update((state) => ({ ...state, theme: isDark ? 'light' : 'dark' }))}><ThemeIcon size={21} /></button>
        <button type="button" className="icon-btn" aria-label="تنظیمات" onClick={() => setSettings(true)}><Settings2 size={21} /></button>
      </div>
    </header>

    <main ref={main} tabIndex={-1} aria-label={title} className="main">
      {(protectedStorage || writeError) && <div className="storage-warning" role="status">{protectedStorage
        ? 'داده‌های ذخیره‌شده خوانده نشدند. برای بازیابی، فایل پشتیبان معتبر را از تنظیمات وارد کن.'
        : 'ذخیره در مرورگر انجام نشد. می‌توانی از تنظیمات فایل پشتیبان بگیری.'}</div>}
      <View data={data} today={today} update={update} toggleHabit={toggleHabit} navigate={navigate}
        calendarDay={calendarDay} setCalendarDay={setCalendarDay} visibleTabs={shownViews.map(({ key }) => key)} />
    </main>

    <nav className="bottom-nav" style={{ '--tab-count': shownViews.length }} aria-label="بخش‌های برنامه">
      {shownViews.map(({ key, title, icon: Icon }) => <button key={key} type="button" aria-current={active === key ? 'page' : undefined} onClick={() => navigate(key)}>
        <Icon size={22} strokeWidth={1.85} /><span aria-label={title}>{{ dashboard: 'امروز', habits: 'عادت', planner: 'هفته', study: 'درس', calendar: 'تقویم' }[key]}</span>
      </button>)}
    </nav>

    {(active === 'planner' || data.timer || timerOpen) && <FocusTimer timer={data.timer} update={update}
      open={timerOpen} onOpen={() => setTimerOpen(!timerOpen)} defaultMinutes={25} />}
    {settings && <Settings data={data} views={views} today={today} update={update} close={() => setSettings(false)} replace={(backup) => {
      setProtectedStorage(false)
      update(withStudyDefaults(backup))
    }} />}
  </div>
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
