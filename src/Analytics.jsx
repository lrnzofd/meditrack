import { analyse, growth } from './store.js'
import { Gauge, listed, percent, Screen } from './ui.jsx'

export function Analytics({ state }) {
  const x = analyse(state)
  const first = x.months[0]
  const last = x.months.at(-1)
  const change = growth(last.all, first.all)
  const top = Math.max(...x.months.map((m) => m.all))
  const insights = [
    ...x.rising.map((r) => [`${r.illness} is rising`, `Up ${growth(r.now, r.before) ?? 100}% week over week${x.clusterPuroks.length ? `, mostly in ${listed(x.clusterPuroks.map((p) => `Purok ${p}`))}` : ''}.`, 'illness', 'Open the reports']),
    ...x.urgent.slice(0, 2).map((m) => [`${m.name} may run out`, `At the current rate, stock lasts about ${m.daysLeft} days.`, 'inventory/action', 'See stock']),
    ...x.useFirst.slice(0, 1).map((m) => [`${m.name} may expire unused`, `About ${m.wasted} ${m.unit} would be left over when this stock expires.`, 'inventory/expiring', 'See stock']),
    ...x.behind.slice(0, 1).map((v) => [`Furthest behind target: ${v.name.toLowerCase()}`, `${percent(v.share)} of the monthly target is done with five days left.`, 'services', 'See services']),
  ]
  return (
    <Screen
      title="Analytics" meta="May–Oct 2026"
      headline={`Monthly cases are ${change >= 0 ? 'up' : 'down'} ${Math.abs(change)}% since May`}
      text={`From ${first.all} cases in May to ${last.all.toLocaleString('en-US')} so far in October. Respiratory illness went from ${first.respiratory} to ${last.respiratory}.`}
      actions={<button className="white" onClick={() => print()}>Print or save as PDF</button>}
      side={<>
        <h2>What the system noticed</h2>
        {insights.length === 0 && <p className="lead">Nothing unusual.</p>}
        <ul className="insights">{insights.map(([title, text, href, link]) => <li key={title}><b>{title}</b><p>{text}</p><a href={`#${href}`} aria-label={`${link}: ${title}`}>{link}</a></li>)}</ul>
      </>}
      figures={[
        ['Anomalies flagged', x.clusters.length + x.urgent.length, 'Illness spikes and stock', '#overview'],
        ['Cases this week', x.week.length, `${x.lastWeek.length} the week before`, '#illness'],
        ['Average stock cover', `${x.cover}d`, 'Across tracked medicines', '#inventory'],
        ['Reports on time', `${x.onTime}%`, 'Entered by the next day', '#illness/all'],
      ]}
    >
      <div className="split">
        <section>
          <div className="head"><h2>Cases per month</h2><p className="legend mono"><i className="high" /> all illnesses <i /> respiratory</p></div>
          <ul className="months">
            {x.months.map((m) => (
              <li key={m.month}>
                <div>{[['all', m.all], ['respiratory', m.respiratory]].map(([kind, n]) => <span key={kind} className="mono"><b>{n}</b><i className={kind === 'all' ? 'high' : undefined} style={{ height: `${(n / top) * 180}px` }} /></span>)}</div>
                <span className="mono">{m.month}</span>
              </li>
            ))}
          </ul>
          <p className="note">October is counted up to today.</p>
        </section>
        <section>
          <div className="head ruled"><h2>Cases by age group</h2><p>Last 7 days</p></div>
          <ul className="meters">{x.ages.map((a) => <li key={a.label}><p><b>{a.label}</b><b className="mono">{a.count}</b></p><Gauge share={a.count / (x.ages[0].count || 1)} label={`${a.count} cases`} /></li>)}</ul>
        </section>
      </div>
      <section>
        <div className="head"><h2>How alerts work</h2></div>
        <p className="rules">Alerts are simple rules, not a diagnosis. An illness is rising when a week has at least 15 more cases than the week before and is up 20% or more. A cluster is the same test in one purok, at 50% or more. A daily count is above normal when it passes the usual average by two standard deviations.</p>
      </section>
    </Screen>
  )
}
