import { addDays, seed, TODAY } from './seed.js'

export { TODAY }
export const ILLNESSES = ['Dengue-like illness', 'Acute respiratory infection', 'Diarrhea', 'Hypertension', 'Skin infection']
export const PUROKS = [1, 2, 3, 4, 5, 6]
export const WORKERS = ['BHW A', 'BHW B', 'BHW C']
export const CASE_STATUSES = { review: 'Under review', confirmed: 'Confirmed', resolved: 'Resolved' }
export const FIRST_DAY = addDays(TODAY, -29)
export const MONTH_START = `${TODAY.slice(0, 7)}-01`
const DAY = Number(TODAY.slice(8))
const DAYS_IN_MONTH = new Date(Date.UTC(TODAY.slice(0, 4), TODAY.slice(5, 7), 0)).getUTCDate()
const EXPIRY_LIMIT = '2027-01'

export const reportNo = (c) => `RPT-${String(c.id).padStart(4, '0')}`
export const growth = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null)
const sum = (numbers) => numbers.reduce((a, b) => a + b, 0)

/** Daily counts for 30 days, and the highest count that is still normal (mean plus two standard deviations of the first 22 days). */
export function daily(cases) {
  const counts = Object.groupBy(cases, (c) => c.date)
  const days = Array.from({ length: 30 }, (_, i) => {
    const date = addDays(FIRST_DAY, i)
    return { date, count: counts[date]?.length ?? 0 }
  })
  const usual = days.slice(0, 22).map((d) => d.count)
  const mean = sum(usual) / usual.length
  const limit = Math.floor(mean + 2 * Math.sqrt(sum(usual.map((n) => (n - mean) ** 2)) / usual.length))
  // Today is still being counted, so the rise is traced back from yesterday.
  let first = 29
  while (first > 0 && days[first - 1].count > limit) first--
  return { days, limit, riseFrom: first < 29 ? days[first].date : null }
}

/** Days of stock left at the rate of the last 14 days, and what to do about it. */
export function stock(m) {
  const perDay = m.used / 14
  const daysLeft = perDay ? Math.floor(m.qty / perDay) : Infinity
  const [year, month] = m.expires.split('-')
  const daysToExpiry = Math.floor((Date.UTC(year, month, 0) - Date.parse(TODAY)) / 864e5)
  const wasted = Math.max(0, Math.floor(m.qty - perDay * daysToExpiry))
  const action = m.qty <= m.level ? (daysLeft <= 7 ? 'now' : 'soon') : wasted ? 'first' : 'none'
  return { ...m, daysLeft, wasted, action, expiring: m.expires <= EXPIRY_LIMIT, order: Math.max(Math.ceil((perDay * 14) / 100) * 100, 100) }
}

/** Every figure on the screens. Nothing here is stored, so the pages cannot disagree with each other. */
export function analyse(s) {
  const inDays = (from, to) => s.cases.filter((c) => c.date >= from && c.date <= to)
  const week = inDays(addDays(TODAY, -7), addDays(TODAY, -1))
  const lastWeek = inDays(addDays(TODAY, -14), addDays(TODAY, -8))
  const count = (cases, test) => cases.filter(test).length
  // Small counts jump around by chance, so a rise also needs at least 15 more cases than the week before.
  const isRise = (r, ratio) => r.now - r.before >= 15 && r.now >= r.before * ratio

  const rising = ILLNESSES
    .map((illness) => ({ illness, now: count(week, (c) => c.illness === illness), before: count(lastWeek, (c) => c.illness === illness) }))
    .filter((r) => isRise(r, 1.2)).sort((a, b) => (b.now - b.before) - (a.now - a.before))
  const clusters = PUROKS.flatMap((purok) => ILLNESSES.map((illness) => {
    const match = (c) => c.purok === purok && c.illness === illness
    return { purok, illness, now: count(week, match), before: count(lastWeek, match) }
  })).filter((r) => isRise(r, 1.5))
  const puroks = PUROKS.map((purok) => ({ purok, count: count(week, (c) => c.purok === purok) })).sort((a, b) => b.count - a.count)
  const clusterPuroks = [...new Set(clusters.map((c) => c.purok))]

  const medicines = s.medicines.map(stock).sort((a, b) => a.daysLeft - b.daysLeft)
  const low = medicines.filter((m) => m.action === 'now' || m.action === 'soon')
  const covers = medicines.map((m) => m.daysLeft).filter(Number.isFinite)

  const pace = DAY / DAYS_IN_MONTH
  const services = s.services.map((v) => ({ ...v, share: v.done / v.target, behind: v.done / v.target < pace }))

  const month = s.cases.filter((c) => c.date >= MONTH_START)
  const ages = [['0 to 5 years', 0, 5], ['6 to 17 years', 6, 17], ['18 to 39 years', 18, 39], ['40 to 59 years', 40, 59], ['60 years and over', 60, 200]]
  return {
    week, lastWeek, rising, clusters, clusterPuroks, puroks,
    clusterCases: sum(puroks.filter((p) => clusterPuroks.includes(p.purok)).map((p) => p.count)),
    today: s.cases.filter((c) => c.date === TODAY),
    servedToday: sum(s.sessions.filter((v) => v.date === TODAY).map((v) => v.served ?? 0)),
    review: s.cases.filter((c) => c.status === 'review'),
    medicines, low, urgent: low.filter((m) => m.action === 'now'), useFirst: medicines.filter((m) => m.wasted),
    cover: covers.length ? Math.round(sum(covers) / covers.length) : 0,
    services, pace, behind: services.filter((v) => v.behind).sort((a, b) => a.share - b.share),
    thisWeek: s.sessions.filter((v) => v.date >= TODAY && v.date <= addDays(TODAY, 4)).sort(byTime),
    months: [...s.months, { month: 'Oct', all: month.length, respiratory: count(month, (c) => c.illness === 'Acute respiratory infection') }],
    ages: ages.map(([label, min, max]) => ({ label, count: count(week, (c) => c.age >= min && c.age <= max) })).sort((a, b) => b.count - a.count),
    onTime: Math.round((count(s.cases, (c) => c.entered <= addDays(c.date, 1)) / s.cases.length) * 100),
  }
}
export const byTime = (a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)

/** Every word must match somewhere, in any order. */
export const matches = (text, query) => {
  const plain = text.toLowerCase()
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => plain.includes(word))
}
export const caseText = (c) => `${reportNo(c)} ${c.illness} purok ${c.purok} ${CASE_STATUSES[c.status]}`

function need(condition, message) {
  if (!condition) throw new Error(message)
}
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
function wholeNumber(value, min, max, message) {
  const n = Number(value)
  need(String(value ?? '').trim() && Number.isInteger(n) && n >= min && n <= max, message)
  return n
}
const nextId = (list) => Math.max(0, ...list.map((x) => x.id)) + 1

const ACTIONS = {
  logCase(s, a) {
    need(ILLNESSES.includes(a.illness), 'Choose an illness.')
    need(PUROKS.includes(Number(a.purok)), 'Choose a purok.')
    need(['F', 'M'].includes(a.sex), 'Choose a sex.')
    need(isDate(a.date) && a.date >= FIRST_DAY && a.date <= TODAY, 'Choose a date in the last 30 days.')
    const age = wholeNumber(a.age, 0, 120, 'Enter the age in whole years, from 0 to 120.')
    return { ...s, cases: [...s.cases, { id: nextId(s.cases), date: a.date, age, sex: a.sex, purok: Number(a.purok), illness: a.illness, status: 'review', entered: TODAY }] }
  },
  setStatus(s, a) {
    need(Object.hasOwn(CASE_STATUSES, a.status), 'Choose a status.')
    return { ...s, cases: s.cases.map((c) => (c.id === a.id ? { ...c, status: a.status } : c)) }
  },
  moveStock(s, a) {
    const m = s.medicines.find((x) => x.id === Number(a.medicine))
    need(m, 'Choose a medicine.')
    need(['out', 'in'].includes(a.direction), 'Choose given out or received.')
    const amount = wholeNumber(a.amount, 1, 100000, 'Enter the amount as a whole number, 1 or more.')
    need(a.direction === 'in' || amount <= m.qty, `Only ${m.qty} ${m.unit} of ${m.name} are on hand.`)
    const next = a.direction === 'in' ? { ...m, qty: m.qty + amount } : { ...m, qty: m.qty - amount, used: m.used + amount }
    return { ...s, medicines: s.medicines.map((x) => (x === m ? next : x)) }
  },
  logSession(s, a) {
    need(s.services.some((v) => v.name === a.service), 'Choose a service.')
    need(WORKERS.includes(a.assigned), 'Choose who is assigned.')
    need(isDate(a.date), 'Choose a date.')
    need(/^\d{2}:\d{2}$/.test(a.time), 'Choose a time.')
    const existing = s.sessions.find((v) => v.id === Number(a.id))
    need(!existing || existing.served === null, 'This session is already recorded.')
    const session = { id: existing?.id ?? nextId(s.sessions), date: a.date, time: a.time, service: a.service, assigned: a.assigned, served: null }
    const sessions = s.sessions.filter((v) => v !== existing)
    if (a.held !== 'yes') {
      need(a.date >= TODAY, 'Choose today or a later date for a planned session.')
      return { ...s, sessions: [...sessions, session] }
    }
    need(a.date >= MONTH_START && a.date <= TODAY, 'A session that was held must be dated this month, up to today.')
    session.served = wholeNumber(a.served, 0, 1000, 'Enter how many were served as a whole number, 0 or more.')
    return {
      ...s, sessions: [...sessions, session], sessionsHeld: s.sessionsHeld + 1,
      services: s.services.map((v) => (v.name === a.service ? { ...v, done: v.done + session.served } : v)),
    }
  },
  tick: (s, a) => ({ ...s, ticked: s.ticked.includes(a.id) ? s.ticked.filter((id) => id !== a.id) : [...s.ticked, a.id] }),
}

/** Returns the new state, or throws an error whose message can be shown to the user. */
export const reduce = (s, action) => ACTIONS[action.type](s, action)

/** Reads saved data. Anything missing or damaged falls back to the sample. */
export function load(json) {
  const fresh = seed()
  try {
    const saved = JSON.parse(json)
    if (Object.keys(fresh).every((key) => Array.isArray(saved[key]) === Array.isArray(fresh[key]) && typeof saved[key] === typeof fresh[key])) return saved
  } catch { /* not JSON, or nothing saved */ }
  return fresh
}

export const csv = (rows) => rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n')
