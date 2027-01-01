import { useState } from 'react'
import { analyse, CASE_STATUSES, caseText, csv, daily, growth, ILLNESSES, matches, reportNo, TODAY } from './store.js'
import { Axis, day, DayTable, download, Filters, Gauge, listed, Screen, signed, Strip, Table, weekLine, word } from './ui.jsx'

export const noticeText = (x) => `ILLNESS NOTICE (SAMPLE)
Date: ${day(TODAY)} 2026
From: Barangay [Name] Health Center
To: Municipal Health Office

Cases in the last 7 days: ${x.week.length} (week before: ${x.lastWeek.length})
${x.clusters.map((c) => `- Purok ${c.purok}, ${c.illness}: ${c.now} cases (week before: ${c.before})`).join('\n') || '- No clusters flagged'}
Reports awaiting review: ${x.review.length}

These are counts from health worker reports, not laboratory results.`

export function Illness({ state, act, open, arg }) {
  const [limit, setLimit] = useState(25)
  const x = analyse(state)
  const [top] = x.rising
  const places = x.clusterPuroks.map((p) => `Purok ${p}`)
  const charts = ILLNESSES.slice(0, 2).map((name) => ({ name, ...daily(state.cases.filter((c) => c.illness === name)) }))
  const max = Math.max(1, ...charts.flatMap((c) => c.days.map((d) => d.count)))
  const oldest = x.review.map((c) => c.date).sort()[0]
  const waiting = x.review.length ? `${word(x.review.length)} case reports are waiting for review, the oldest from ${day(oldest)}.` : 'Every case report has been reviewed.'

  const filter = ['', 'recent', 'review', 'all'].includes(arg) ? arg || 'recent' : 'search'
  const newest = state.cases.toSorted((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
  const found = filter === 'recent' ? newest.slice(0, 7) : filter === 'review' ? newest.filter((c) => c.status === 'review') : filter === 'search' ? newest.filter((c) => matches(caseText(c), arg)) : newest
  const shown = found.slice(0, limit)
  const saveWeek = () => download('meditrack-cases-this-week.csv', csv([['Report', 'Date', 'Illness', 'Purok', 'Sex', 'Age', 'Status'], ...x.week.map((c) => [reportNo(c), c.date, c.illness, c.purok, c.sex, c.age, CASE_STATUSES[c.status]])]))
  return (
    <Screen
      title="Illness reports" meta="Last 30 days"
      headline={places.length ? `${word(places.length)} ${places.length === 1 ? 'cluster' : 'clusters'} flagged: ${listed(places)}` : 'No clusters this week'}
      text={`${top ? `${top.illness} is up ${growth(top.now, top.before) ?? 100}% week over week.` : 'No illness is rising unusually.'} ${waiting}`}
      actions={<><button className="white" onClick={() => open('message', { title: 'Notify municipal office', text: noticeText(x) })}>Notify municipal office</button><button onClick={saveWeek}>Export this week</button></>}
      side={<>
        <h2>Cases by purok, last 7 days</h2>
        <ul className="puroks">{x.puroks.map((p) => <li key={p.purok} className={x.clusterPuroks.includes(p.purok) ? 'flag' : undefined}><span>Purok {p.purok}</span><Gauge share={p.count / (x.puroks[0].count || 1)} label={`${p.count} cases`} /><b>{p.count}</b></li>)}</ul>
      </>}
      figures={[
        ['Cases this week', x.week.length, signed(growth(x.week.length, x.lastWeek.length)), '#illness/all'],
        ['New today', x.today.length, 'So far today', '#illness/recent'],
        ['Flagged clusters', x.clusters.length, listed(places) || 'None', '#illness'],
        ['Awaiting review', x.review.length, oldest ? `Oldest from ${day(oldest)}` : 'All reviewed', '#illness/review'],
      ]}
    >
      <section>
        <div className="head"><div><h2>Cases per day, last 30 days</h2><p>Both strips use the same scale, so bar heights compare directly. Dark bars are above normal for that illness.</p></div></div>
        {charts.map((c) => (
          <div key={c.name}>
            <div className="head strip-head"><h3>{c.name}</h3><p className="mono">Mon–Sun {weekLine(c.days)}</p></div>
            <Strip data={c} max={max} name={c.name} />
          </div>
        ))}
        <Axis days={charts[0].days} />
        <DayTable charts={charts} />
      </section>
      <section id="list">
        <div className="head"><h2>{filter === 'search' ? `Reports matching "${arg}"` : 'Case reports'}</h2><Filters page="illness" active={filter} items={[['recent', 'Recent'], ['review', 'Awaiting review'], ['all', 'All reports']]} /></div>
        {shown.length ? (
          <Table label="Case reports" heads={[['Report'], ['Resident'], ['Illness'], ['Purok'], ['Reported'], ['Status']]}>
            {shown.map((c) => (
              <tr key={c.id}>
                <th scope="row" className="mono">{reportNo(c)}</th><td>{c.sex}, {c.age} yrs</td><td><b>{c.illness}</b></td><td>Purok {c.purok}</td><td className="mono">{day(c.date)}</td>
                <td><select className={`status ${c.status}`} aria-label={`Status of ${reportNo(c)}`} value={c.status} onChange={(e) => act({ type: 'setStatus', id: c.id, status: e.target.value }, `${reportNo(c)} is now "${CASE_STATUSES[e.target.value]}".`)}>{Object.entries(CASE_STATUSES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></td>
              </tr>
            ))}
          </Table>
        ) : <p className="empty">{filter === 'review' ? 'Every case report has been reviewed.' : 'No reports here.'}</p>}
        {found.length > limit && <button className="outline" onClick={() => setLimit(limit + 50)}>Show more</button>}
        <p className="note">Showing {shown.length} of {filter === 'recent' ? state.cases.length : found.length} reports.</p>
      </section>
    </Screen>
  )
}
