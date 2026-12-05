import { addDays, dateKey, fromKey, minutesLabel } from './data.js'

export const tabKeys = ['dashboard', 'habits', 'planner', 'finance', 'study', 'calendar']
export const defaultTabs = () => tabKeys.map((key) => ({ key, enabled: true }))
export const studyDuration = (item) => item.mode === 'fixed' ? clockMinutes(item.end) - clockMinutes(item.start) : item.minutes
export const clockMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
export const validClock = (time) => typeof time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)
export const persianClock = (time) => time.replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[digit])

const lunar = new Intl.DateTimeFormat('fa-IR-u-ca-islamic-civil', { day: 'numeric', month: 'long', year: 'numeric' })
export const lunarDate = (date) => lunar.formatToParts(date).filter(part => part.type !== 'era').map(part => part.value).join('').trim()

export function occursOn(item, key) {
  if (item.date === key) return true
  return Boolean(item.until && item.date < key && key <= item.until &&
    fromKey(key).getDay() === fromKey(item.date).getDay())
}

const encodeText = (value) => value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, '\\$&')
const encoder = new TextEncoder()
function fold(line) {
  let result = ''
  let width = 0
  for (const char of line) {
    const bytes = encoder.encode(char).length
    if (width + bytes > 75) {
      result += '\r\n '
      width = 1
    }
    result += char
    width += bytes
  }
  return result
}

export function studyCalendar(items, onlyDate) {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')
  const compact = (value) => value.replace(/-/g, '')
  const clock = (value) => value.replace(':', '') + '00'
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Raval//Study Planner//FA', 'CALSCALE:GREGORIAN']
  for (const item of items) {
    const day = compact(onlyDate || item.date)
    const fixed = item.mode === 'fixed'
    const description = [
      item.course && 'درس: ' + item.course,
      item.teacher && 'مدرس: ' + item.teacher,
      !fixed && 'مدت مطالعه: ' + minutesLabel(item.minutes),
      item.notes,
    ].filter(Boolean).join('\n')
    lines.push('BEGIN:VEVENT', 'UID:' + item.id + (onlyDate && item.until ? '-' + onlyDate : '') + '@raval',
      'DTSTAMP:' + stamp, 'SUMMARY:' + encodeText(item.title))
    if (fixed) {
      lines.push('DTSTART:' + day + 'T' + clock(item.start), 'DTEND:' + day + 'T' + clock(item.end))
    } else {
      lines.push('DTSTART;VALUE=DATE:' + day,
        'DTEND;VALUE=DATE:' + compact(dateKey(addDays(fromKey(onlyDate || item.date), 1))), 'TRANSP:TRANSPARENT')
    }
    if (!onlyDate && item.until) lines.push('RRULE:FREQ=WEEKLY;UNTIL=' + compact(item.until) + (fixed ? 'T' + clock(item.start) : ''))
    if (description) lines.push('DESCRIPTION:' + encodeText(description))
    if (item.location) lines.push('LOCATION:' + encodeText(item.location))
    lines.push('END:VEVENT')
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n')
}

export function downloadStudyCalendar(items, day) {
  const url = URL.createObjectURL(new Blob([studyCalendar(items, day)], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = day ? 'raval-study-' + day + '.ics' : 'raval-study.ics'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function toggleLesson(id, key) {
  return state => ({ ...state, study: state.study.map(entry => {
    if (entry.id !== id) return entry
    const done = { ...entry.done }
    if (done[key]) delete done[key]
    else done[key] = true
    return { ...entry, done }
  }) })
}
