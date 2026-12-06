import { dateKey, fromKey, parseInteger, categories, seed } from './data.js'
import { defaultTabs, tabKeys, validClock } from './studyData.js'

export const storageKey = 'roozan.planner.v1'
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const validDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && dateKey(fromKey(value)) === value
const filled = (value) => typeof value === 'string' && value.trim().length > 0
const validId = (value) => typeof value === 'string' && /^[a-zA-Z0-9_-]+$/.test(value) && !Object.hasOwn(Object.prototype, value)
const validInt = (value, min, max) => typeof value === 'number' && parseInteger(value, min, max) !== null
const entries = (list, check) => Array.isArray(list) && list.every((item) => object(item) && validId(item.id) && check(item)) &&
  new Set(list.map(({ id }) => id)).size === list.length
const validTabs = (tabs) => Array.isArray(tabs) && tabs.length === tabKeys.length &&
  tabs.every((tab) => object(tab) && tabKeys.includes(tab.key) && typeof tab.enabled === 'boolean') &&
  new Set(tabs.map(({ key }) => key)).size === tabKeys.length && tabs.some(({ enabled }) => enabled)

const validStudy = (item) => filled(item.title) && validDate(item.date) &&
  (item.until === '' || (validDate(item.until) && item.until >= item.date)) &&
  ['study', 'class'].includes(item.kind) &&
  (item.mode === 'fixed' ? validClock(item.start) && validClock(item.end) && item.end > item.start
    : item.mode === 'floating' && item.kind === 'study' && validInt(item.minutes, 1, 1440)) &&
  ['course', 'teacher', 'location', 'notes'].every((key) => typeof item[key] === 'string') &&
  object(item.done) && Object.entries(item.done).every(([day, value]) => validDate(day) && value === true)

export function withStudyDefaults(data) {
  const tabs = (data.tabs ?? defaultTabs()).filter(t => t.key !== 'finance')
  return { study: [], ...data, tabs: tabs.some(t => t.enabled) ? tabs : tabs.map(t => ({...t, enabled:t.key === 'dashboard'})) }
}

export function validate(data) {
  return object(data) && data.version === 1 && ['system', 'light', 'dark'].includes(data.theme) &&
    (data.study === undefined || entries(data.study, validStudy)) && (data.tabs === undefined || validTabs(data.tabs) || (Array.isArray(data.tabs) && data.tabs.length === 6 && data.tabs.every(object) && validTabs(withStudyDefaults(data).tabs))) &&
    entries(data.habits, (habit) => filled(habit.title) && filled(habit.emoji) && validDate(habit.start) && validInt(habit.target, 1, 31)) &&
    object(data.checks) && Object.entries(data.checks).every(([key, days]) =>
      data.habits.some(({ id }) => id === key) && object(days) &&
      Object.entries(days).every(([date, value]) => validDate(date) && value === true)) &&
    entries(data.tasks, (task) => (!task.start || (validClock(task.start) && Number(task.start.slice(0,2))*60 + Number(task.start.slice(3)) + task.minutes <= 1440)) && filled(task.title) && validDate(task.date) && validInt(task.minutes, 1, 1440) && typeof task.done === 'boolean') &&
    entries(data.notes, (note) => filled(note.title) && typeof note.done === 'boolean') &&
    entries(data.transactions, (item) => filled(item.title) && validDate(item.date) && ['income', 'expense'].includes(item.type) &&
      categories.includes(item.category) && validInt(item.amount, 1, 1e12)) &&
    object(data.weeks) && Object.entries(data.weeks).every(([key, value]) => validDate(key) && object(value) &&
      ['focus', 'reward', 'quote'].every((field) => typeof value[field] === 'string')) &&
    entries(data.sessions, (session) => validDate(session.date) && validInt(session.minutes, 1, 120)) &&
    (data.timer === null || (object(data.timer) && validId(data.timer.id) && validInt(data.timer.minutes, 1, 120) &&
      validInt(data.timer.remaining, 1, data.timer.minutes * 60) &&
      (data.timer.end === null || validInt(data.timer.end, 1, Number.MAX_SAFE_INTEGER))))
}

export function load(today) {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw === null) return { data: withStudyDefaults(seed(today)), protected: false }
    const data = JSON.parse(raw)
    if (validate(data)) return { data: withStudyDefaults(data), protected: false }
  } catch {
    // Keep an unreadable backup untouched until the user imports a valid replacement.
  }
  return {
    protected: true,
    data: withStudyDefaults({ version: 1, theme: 'system', habits: [], checks: {}, tasks: [], transactions: [], notes: [], weeks: {}, sessions: [], timer: null }),
  }
}
