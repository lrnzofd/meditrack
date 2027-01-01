// Made-up sample data. The demo always "happens" on this day, so the sample never goes stale.
export const TODAY = '2026-10-26'

export const addDays = (date, n) => new Date(Date.parse(date) + n * 864e5).toISOString().slice(0, 10)

/** Repeatable random numbers, so every visitor starts from the same sample. */
function random(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const AGE_RANGES = [[0, 5], [6, 17], [18, 39], [40, 59], [60, 88]]

// Cases per day. `purok` and `ages` say how many cases fall in purok 1 to 6 and in each age group.
const PERIODS = [
  {
    from: '2026-09-27',
    dengue: [10, 11, 9, 12, 10, 11, 12, 10, 9, 12, 11, 10, 11, 12, 11], denguePurok: [2, 1, 4, 3, 2, 1],
    other: [25, 27, 24, 27, 26, 26, 28, 25, 24, 27, 26, 27, 25, 28, 26], otherPurok: [10, 7, 8, 7, 9, 5],
    ages: [28, 22, 24, 15, 11],
  },
  {
    from: '2026-10-12',
    dengue: [14, 15, 14, 14, 15, 14, 14], denguePurok: [12, 7, 36, 30, 9, 6],
    other: [27, 27, 27, 28, 27, 27, 27], otherPurok: [44, 30, 32, 28, 36, 20],
    ages: [83, 63, 69, 44, 31],
  },
  {
    from: '2026-10-19',
    dengue: [13, 14, 16, 19, 24, 27, 29], denguePurok: [10, 6, 62, 52, 8, 4],
    other: [28, 29, 29, 28, 28, 29, 29], otherPurok: [48, 31, 34, 29, 38, 20],
    ages: [98, 74, 81, 52, 37],
  },
  { from: TODAY, dengue: [5], denguePurok: [0, 1, 2, 2, 0, 0], other: [9], otherPurok: [2, 1, 2, 2, 1, 1], ages: [4, 3, 3, 2, 2] },
]

function sampleCases() {
  const rnd = random(7)
  /** Turns counts such as [2, 1] into a shuffled endless supply of the indexes 0, 0, 1. */
  const dealer = (counts) => {
    const items = counts.flatMap((n, i) => Array(n).fill(i))
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]]
    }
    let next = 0
    return () => items[next++ % items.length]
  }
  const cases = []
  for (const period of PERIODS) {
    const age = dealer(period.ages)
    const denguePurok = dealer(period.denguePurok)
    const otherPurok = dealer(period.otherPurok)
    period.dengue.forEach((dengue, offset) => {
      const date = addDays(period.from, offset)
      const kind = dealer([dengue, period.other[offset]])
      for (let i = 0; i < dengue + period.other[offset]; i++) {
        const isDengue = kind() === 0
        const [min, max] = AGE_RANGES[age()]
        const years = min + Math.floor(rnd() * (max - min + 1))
        const roll = rnd()
        const other = roll < 0.6 ? 'Acute respiratory infection' : roll < 0.75 ? 'Diarrhea' : roll < 0.9 ? (years >= 40 ? 'Hypertension' : 'Diarrhea') : 'Skin infection'
        cases.push({
          date, age: years, sex: rnd() < 0.5 ? 'F' : 'M', purok: (isDengue ? denguePurok() : otherPurok()) + 1,
          illness: isDengue ? 'Dengue-like illness' : other,
          status: date < '2026-10-12' || rnd() < 0.2 ? 'resolved' : 'confirmed',
          entered: addDays(date, rnd() < 0.08 ? 2 : 0),
        })
      }
    })
  }
  for (const date of ['2026-10-23', '2026-10-24', '2026-10-25']) {
    cases.filter((c) => c.date === date).slice(0, 3).forEach((c) => { c.status = 'review' })
  }
  return cases.map((c, i) => ({ id: i + 1, ...c, entered: c.entered > TODAY ? TODAY : c.entered }))
}

export const seed = () => ({
  cases: sampleCases(),
  // Earlier months are kept as totals. October is counted from the case records.
  months: [
    { month: 'May', all: 560, respiratory: 270 }, { month: 'Jun', all: 640, respiratory: 300 }, { month: 'Jul', all: 750, respiratory: 340 },
    { month: 'Aug', all: 880, respiratory: 370 }, { month: 'Sep', all: 930, respiratory: 395 },
  ],
  // `used` is the amount given out in the last 14 days. `level` is the reorder level.
  medicines: [
    { id: 1, name: 'Paracetamol 500mg', category: 'Analgesic', unit: 'tabs', qty: 120, used: 560, level: 300, expires: '2027-03' },
    { id: 2, name: 'Oral rehydration salts', category: 'Rehydration', unit: 'sachets', qty: 45, used: 154, level: 90, expires: '2027-01' },
    { id: 3, name: 'Amoxicillin 500mg', category: 'Antibiotic', unit: 'caps', qty: 210, used: 210, level: 260, expires: '2027-08' },
    { id: 4, name: 'Losartan 50mg', category: 'Antihypertensive', unit: 'tabs', qty: 640, used: 199, level: 300, expires: '2028-02' },
    { id: 5, name: 'Vitamin A 200,000 IU', category: 'Supplement', unit: 'caps', qty: 380, used: 59, level: 120, expires: '2026-12' },
    { id: 6, name: 'Cotrimoxazole 400mg', category: 'Antibiotic', unit: 'tabs', qty: 520, used: 121, level: 200, expires: '2027-11' },
    { id: 7, name: 'Salbutamol nebule', category: 'Respiratory', unit: 'pcs', qty: 96, used: 44, level: 60, expires: '2027-09' },
    { id: 8, name: 'Metformin 500mg', category: 'Antidiabetic', unit: 'tabs', qty: 700, used: 140, level: 300, expires: '2028-06' },
    { id: 9, name: 'Ferrous sulfate', category: 'Supplement', unit: 'tabs', qty: 440, used: 112, level: 200, expires: '2027-05' },
    { id: 10, name: 'Zinc sulfate', category: 'Supplement', unit: 'tabs', qty: 260, used: 91, level: 120, expires: '2027-07' },
  ],
  services: [
    { name: 'Immunization', who: 'children', done: 62, target: 80 },
    { name: 'Prenatal checkups', who: 'mothers', done: 34, target: 40 },
    { name: 'Blood pressure screening', who: 'residents', done: 118, target: 200 },
    { name: 'Family planning', who: 'residents', done: 21, target: 30 },
    { name: 'Nutrition counseling', who: 'residents', done: 44, target: 60 },
    { name: 'Dental checks', who: 'residents', done: 15, target: 40 },
  ],
  sessionsHeld: 96,
  sessionsPlanned: 124,
  followUps: 11,
  // `served` stays null until the session has been held.
  sessions: [
    { id: 1, date: '2026-10-23', time: '08:00', service: 'Blood pressure screening', served: 31, assigned: 'BHW A' },
    { id: 2, date: '2026-10-24', time: '09:00', service: 'Prenatal checkups', served: 8, assigned: 'BHW B' },
    { id: 3, date: '2026-10-25', time: '08:00', service: 'Immunization', served: 14, assigned: 'BHW A' },
    { id: 4, date: '2026-10-26', time: '08:00', service: 'Immunization', served: null, assigned: 'BHW A' },
    { id: 5, date: '2026-10-27', time: '09:00', service: 'Prenatal checkups', served: null, assigned: 'BHW B' },
    { id: 6, date: '2026-10-28', time: '08:00', service: 'Blood pressure screening', served: null, assigned: 'BHW A' },
    { id: 7, date: '2026-10-29', time: '09:00', service: 'Family planning', served: null, assigned: 'BHW C' },
    { id: 8, date: '2026-10-30', time: '08:00', service: 'Immunization', served: null, assigned: 'BHW A' },
  ],
  ticked: [],
})
