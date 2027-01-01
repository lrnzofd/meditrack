import test from 'node:test'
import assert from 'node:assert/strict'
import { analyse, csv, daily, load, matches, reduce, stock, TODAY } from './store.js'
import { seed } from './seed.js'

const newCase = { type: 'logCase', illness: 'Diarrhea', purok: '2', sex: 'F', age: '7', date: TODAY }
const session = { type: 'logSession', service: 'Dental checks', assigned: 'BHW A', date: TODAY, time: '08:00', held: 'yes', served: '5' }

test('the sample is the same every time, and its totals agree with each other', () => {
  assert.deepEqual(seed(), seed())
  const x = analyse(seed())
  const total = (list) => list.reduce((n, p) => n + p.count, 0)
  assert.equal(x.week.length, 342)
  assert.equal(x.lastWeek.length, 290)
  assert.equal(total(x.puroks), 342)
  assert.equal(total(x.ages), 342)
  assert.equal(total(daily(seed().cases).days.slice(22, 29)), 342)
  assert.equal(x.review.length, 9)
})

test('the dengue rise and its two clusters are found, and nothing else is', () => {
  const x = analyse(seed())
  assert.deepEqual(x.rising, [{ illness: 'Dengue-like illness', now: 142, before: 100 }])
  assert.deepEqual(x.clusterPuroks, [3, 4])
  assert.equal(x.clusterCases, 177)
})

test('normal days raise no alarm', () => {
  const s = seed()
  const quiet = { ...s, cases: s.cases.filter((c) => c.illness !== 'Dengue-like illness') }
  assert.deepEqual([analyse(quiet).rising, analyse(quiet).clusters], [[], []])
  assert.equal(daily([]).riseFrom, null)
  assert.ok(analyse({ ...s, cases: [] }))
})

test('stock advice follows use, reorder level and expiry', () => {
  const by = Object.fromEntries(analyse(seed()).medicines.map((m) => [m.name, m]))
  assert.deepEqual([by['Paracetamol 500mg'].daysLeft, by['Paracetamol 500mg'].action, by['Paracetamol 500mg'].order], [3, 'now', 600])
  assert.equal(by['Amoxicillin 500mg'].action, 'soon')
  assert.equal(by['Losartan 50mg'].action, 'none')
  assert.equal(by['Vitamin A 200,000 IU'].action, 'first')
  assert.equal(stock({ ...seed().medicines[0], used: 0 }).daysLeft, Infinity)
})

test('stock can be received and given out, but never below zero', () => {
  const move = (direction, amount) => reduce(seed(), { type: 'moveStock', medicine: '1', direction, amount }).medicines[0]
  assert.equal(move('in', '600').qty, 720)
  assert.deepEqual([move('out', '20').qty, move('out', '20').used], [100, 580])
  for (const amount of ['121', '0', '-5', '1.5', '', 'x']) assert.throws(() => move('out', amount))
})

test('a new case waits for review and counts at once; bad input is refused', () => {
  const s = reduce(seed(), newCase)
  assert.equal(analyse(s).today.length, 15)
  assert.equal(analyse(s).review.length, 10)
  for (const bad of [{ age: '' }, { age: '200' }, { purok: '9' }, { illness: 'x' }, { date: '2026-10-27' }, { date: '2026-01-01' }]) {
    assert.throws(() => reduce(seed(), { ...newCase, ...bad }))
  }
})

test('a held session adds to its target once; a planned one does not', () => {
  const held = reduce(seed(), session)
  assert.equal(held.services[5].done, 20)
  assert.equal(held.sessionsHeld, 97)
  const planned = reduce(seed(), { ...session, held: 'no', date: '2026-11-02' })
  assert.equal(planned.services[5].done, 15)
  const today = { ...session, id: 4, service: 'Immunization' }
  const recorded = reduce(seed(), today)
  assert.equal(recorded.sessions.length, 8)
  assert.throws(() => reduce(recorded, today), /already recorded/)
  assert.throws(() => reduce(seed(), { ...session, date: '2026-10-27' }))
  assert.throws(() => reduce(seed(), { ...session, held: 'no', date: '2026-10-25' }))
})

test('five of six services are behind pace', () => assert.equal(analyse(seed()).behind.length, 5))

test('damaged saved data falls back to the sample; good data is kept', () => {
  for (const bad of [null, '', '{', '{}', '{"cases":{}}', 'null']) assert.deepEqual(load(bad), seed())
  const s = reduce(seed(), newCase)
  assert.deepEqual(load(JSON.stringify(s)), s)
})

test('search takes words in any order, and CSV cells are quoted', () => {
  assert.ok(matches('RPT-0001 Dengue-like illness purok 3', 'purok 3 dengue'))
  assert.ok(!matches('Paracetamol', 'amox'))
  assert.equal(csv([['Vitamin A 200,000 IU', 'a"b']]), '"Vitamin A 200,000 IU","a""b"')
})
