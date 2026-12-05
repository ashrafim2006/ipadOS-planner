const calendar = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
  year: 'numeric', month: 'numeric', day: 'numeric',
})
const number = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 })
const years = new Intl.NumberFormat('fa-IR', { useGrouping: false })
const monthNames = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']

export const fa = (value) => number.format(value)
export const percent = (value) => fa(Math.round(value)) + '٪'
export const id = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
export const weekdays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه']
export const initials = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']
export const weekNames = ['اول', 'دوم', 'سوم', 'چهارم', 'پنجم']
export const categories = ['خوراک', 'مسکن', 'رفت‌وآمد', 'سلامت', 'تفریح', 'خرید', 'سایر']
export const colors = ['#8670da', '#ed95b1', '#69a99b', '#e4ad64', '#7896df', '#c285ca', '#94a1a1']

export function addDays(date, count) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + count, 12)
}

export function dateKey(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0')).join('-')
}

export function fromKey(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

export const dayIndex = (date) => (date.getDay() + 1) % 7
export const weekStart = (date) => addDays(date, -dayIndex(date))
export const weekDates = (date) => weekdays.map((_, index) => addDays(weekStart(date), index))

export function persianParts(date) {
  const parts = calendar.formatToParts(date)
  return Object.fromEntries(parts.filter(({ type }) => type !== 'literal').map(({ type, value }) => [type, Number(value)]))
}

export function shortDate(date) {
  const { month, day } = persianParts(date)
  return fa(day) + ' ' + monthNames[month - 1]
}

export function fullDate(date) {
  return weekdays[dayIndex(date)] + '، ' + shortDate(date) + ' ' + years.format(persianParts(date).year)
}

export function monthInfo(date) {
  const { year, month, day } = persianParts(date)
  const start = addDays(date, 1 - day)
  const days = []
  for (let offset = 0; offset < 31; offset++) {
    const day = addDays(start, offset)
    if (persianParts(day).month !== month) break
    days.push(day)
  }
  return { start, days, label: monthNames[month - 1] + ' ' + years.format(year) }
}

export function shiftMonth(date, direction) {
  const { start, days } = monthInfo(date)
  return addDays(start, direction < 0 ? -1 : days.length)
}

export function persianDateInput(date) {
  const { year, month, day } = persianParts(date)
  return [year, month, day].map((part) => String(part).padStart(2, '0')).join('/')
    .replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[digit])
}

export function parsePersianDate(input) {
  const parts = input.trim().split('/')
  if (parts.length !== 3) return null
  const year = parseInteger(parts[0], 1, 9377)
  const month = parseInteger(parts[1], 1, 12)
  const day = parseInteger(parts[2], 1, 31)
  if (year === null || month === null || day === null) return null
  const spring = new Date(year + 621, 2, 20, 12)
  const partsAtSpring = persianParts(spring)
  const approximateStart = partsAtSpring.year === year
    ? addDays(spring, 1 - partsAtSpring.day)
    : addDays(monthInfo(spring).start, monthInfo(spring).days.length)
  let date = approximateStart
  for (let index = 1; index < month; index++) date = shiftMonth(date, 1)
  return monthInfo(date).days[day - 1] ?? null
}

export function minutesLabel(minutes) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours ? fa(hours) + ' ساعت' : '', rest || !hours ? fa(rest) + ' دقیقه' : ''].filter(Boolean).join(' و ')
}

export function parseInteger(input, min, max) {
  const normalized = String(input).trim().replace(/[۰-۹]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
  const value = Number(normalized)
  return /^\d+$/.test(normalized) && Number.isSafeInteger(value) && value >= min && value <= max ? value : null
}

export const belongs = (key, month) => key >= dateKey(month.start) && key <= dateKey(month.days.at(-1))
export const habitDone = (state, habitId, key) => Boolean(state.checks[habitId]?.[key])
export const applicable = (habit, days) => days.filter((date) => dateKey(date) >= habit.start)
export const habitCount = (state, habit, days) => applicable(habit, days).filter((date) => habitDone(state, habit.id, dateKey(date))).length
export const completion = (done, total) => total ? done / total * 100 : 0

export function monthlyProgress(state, month) {
  const habits = state.habits.map((habit) => {
    const target = applicable(habit, month.days).length ? habit.target : 0
    return { target, done: Math.min(habitCount(state, habit, month.days), target) }
  })
  const tasks = state.tasks.filter((task) => belongs(task.date, month))
  return {
    done: habits.reduce((total, item) => total + item.done, 0) + tasks.filter((task) => task.done).length,
    total: habits.reduce((total, item) => total + item.target, 0) + tasks.length,
  }
}

export function streaks(state, today) {
  const limit = dateKey(today)
  const days = [...new Set(state.habits.flatMap((habit) =>
    Object.keys(state.checks[habit.id] || {}).filter((key) => key >= habit.start && key <= limit),
  ))].sort()
  let previous = ''
  let run = 0
  let best = 0
  for (const key of days) {
    run = previous && dateKey(addDays(fromKey(previous), 1)) === key ? run + 1 : 1
    best = Math.max(best, run)
    previous = key
  }
  return { best, current: [limit, dateKey(addDays(today, -1))].includes(previous) ? run : 0 }
}

export function finances(state, month) {
  const transactions = state.transactions.filter((item) => belongs(item.date, month))
  const breakdown = categories.map((name, index) => ({ name, fill: colors[index], value: 0 }))
  let income = 0
  let expense = 0
  for (const item of transactions) {
    if (item.type === 'income') income += item.amount
    else {
      expense += item.amount
      breakdown.find(({ name }) => name === item.category).value += item.amount
    }
  }
  return { transactions, income, expense, savings: income - expense, breakdown: breakdown.filter(({ value }) => value) }
}

export function seed(today) {
  const month = monthInfo(today)
  const start = dateKey(addDays(today, -38))
  const habits = [
    { id: 'walk', title: 'پیاده‌روی روزانه', emoji: '🚶', target: 24, start },
    { id: 'book', title: 'مطالعه کتاب', emoji: '📖', target: 20, start },
    { id: 'water', title: '۸ لیوان آب', emoji: '💧', target: 30, start },
    { id: 'mind', title: 'مدیتیشن', emoji: '🧘', target: 18, start },
  ]
  const checks = Object.fromEntries(habits.map(({ id }, index) => [id, Object.fromEntries(
    Array.from({ length: 38 }, (_, offset) => offset).filter((offset) => {
      if (!offset) return index === 1 || index === 2
      if ([5, 6, 14, 23, 24, 35].includes(offset)) return false
      return (offset * (index + 2) + index * 3) % 11 < [8, 7, 9, 6][index]
    })
      .map((offset) => [dateKey(addDays(today, -offset)), true]),
  )]))
  const titles = ['مرور برنامه و اولویت‌های هفته', 'تمرین زبان', 'پیش‌نویس پروژه', 'مرتب‌کردن فایل‌ها', 'پیگیری کارهای پروژه', 'تمرین ورزشی', 'مرور کارهای هفته']
  const tasks = weekDates(today).flatMap((date, index) => {
    const dateString = dateKey(date)
    const items = dateString === dateKey(today)
      ? [['مرور برنامه و اولویت‌ها', 25, true], ['کار روی پروژه شخصی', 60, false], ['پیگیری خریدهای هفته', 20, false]]
      : [[titles[index], 30 + index * 10, date < today], ['مرور یادداشت‌ها', 20, date < today && index % 2 === 0]]
    return items.map(([title, minutes, done], order) => ({ id: 'task-' + index + '-' + order, title, minutes, done, date: dateString }))
  })
  const transactions = [
    ['حقوق ماهانه', 'income', 'سایر', 32000000, 0],
    ['اجاره خانه', 'expense', 'مسکن', 12000000, 0],
    ['خرید مواد غذایی', 'expense', 'خوراک', 2450000, 3],
    ['باشگاه', 'expense', 'سلامت', 1750000, 5],
    ['شارژ کارت حمل‌ونقل', 'expense', 'رفت‌وآمد', 780000, 6],
    ['کتاب و لوازم تحریر', 'expense', 'خرید', 920000, 8],
    ['کافه با دوستان', 'expense', 'تفریح', 420000, 10],
  ].map(([title, type, category, amount, offset], index) => ({
    id: 'txn-' + index, title, type, category, amount,
    date: dateKey(month.days[Math.min(offset, persianParts(today).day - 1)]),
  }))
  return {
    version: 1, theme: 'system', habits, checks, tasks, transactions,
    notes: [
      { id: 'note-1', title: 'خرید هفتگی', done: true },
      { id: 'note-2', title: 'تمدید اشتراک باشگاه', done: false },
      { id: 'note-3', title: 'آماده‌کردن وسایل سفر', done: false },
    ],
    weeks: { [dateKey(weekStart(today))]: {
      focus: 'پیش‌بردن پروژه شخصی', reward: 'یک عصر آزاد برای کتاب‌خوانی', quote: 'پیشرفت از قدم‌های کوچک و پیوسته شروع می‌شود.',
    } },
    sessions: weekDates(today).filter((date) => dateKey(date) <= dateKey(today)).flatMap((date, index) =>
      Array.from({ length: 2 + index % 3 }, (_, order) => ({ id: 'focus-' + index + '-' + order, date: dateKey(date), minutes: order === 0 ? 50 : 25 })),
    ),
    timer: null,
  }
}
