import { analyse, daily, growth, TODAY } from './store.js'
import { Axis, day, DayTable, Gauge, listed, percent, Screen, signed, Strip, weekLine, word } from './ui.jsx'
import { StockTable } from './Inventory.jsx'
import { noticeText } from './Illness.jsx'

/** The most pressing news, worked out from the records. */
function headline(x, chart) {
  const [top] = x.rising
  if (top) {
    const places = x.clusterPuroks.map((p) => `Purok ${p}`)
    return [
      `${top.illness} is up ${growth(top.now, top.before) ?? 100}% this week`,
      [places.length && `The sharpest rise is in ${listed(places)}.`, chart.riseFrom && `Daily cases have been above normal since ${day(chart.riseFrom)}.`].filter(Boolean).join(' '),
    ]
  }
  if (x.urgent.length) return [`${x.urgent[0].name} runs out in about ${x.urgent[0].daysLeft} days`, 'No illness is rising unusually this week.']
  return ['Nothing urgent today', 'No illness is rising unusually, and no medicine is about to run out.']
}

export function Overview({ state, act, open }) {
  const x = analyse(state)
  const chart = daily(state.cases)
  const [title, text] = headline(x, chart)
  const oldest = x.review.map((c) => c.date).sort()[0]
  const tasks = [
    x.clusterPuroks.length && ['clusters', `Review the Purok ${listed(x.clusterPuroks.map(String))} clusters`, `Urgent · ${x.clusterCases} cases this week`, 'illness', 'Review'],
    x.urgent.length && ['reorder', `Reorder ${listed(x.urgent.map((m) => m.name))}`, `Urgent · about ${x.urgent[0].daysLeft} days left`, 'inventory/action', 'Reorder'],
    x.review.length && ['review', `Check ${x.review.length} case reports`, `Today · oldest from ${day(oldest)}`, 'illness/review', 'Open'],
    state.followUps && ['followups', `Finish ${state.followUps} follow-up visits`, 'Today · prenatal and immunization', 'services', 'Open'],
  ].filter(Boolean)
  const done = tasks.filter(([id]) => state.ticked.includes(id)).length
  return (
    <Screen
      title="Overview" meta={`Mon ${day(TODAY)} 2026`} headline={title} text={text}
      actions={<><a className="button white" href="#illness">{x.clusters.length ? 'Review clusters' : 'See illness reports'}</a><button onClick={() => open('message', { title: 'Notify municipal office', text: noticeText(x) })}>Notify municipal office</button></>}
      side={<>
        <h2>Do now <span>· {done} of {tasks.length} done</span></h2>
        <ul className="tasks">
          {tasks.map(([id, label, why, href, link]) => (
            <li key={id}>
              <label><input type="checkbox" checked={state.ticked.includes(id)} onChange={() => act({ type: 'tick', id })} /><span><b>{label}</b><small>{why}</small></span></label>
              <a href={`#${href}`} aria-label={`${link}: ${label}`}>{link}</a>
            </li>
          ))}
        </ul>
      </>}
      figures={[
        ['Patients today', x.today.length + x.servedToday, `${x.today.length} cases, ${x.servedToday} served`, '#illness'],
        ['Cases this week', x.week.length, signed(growth(x.week.length, x.lastWeek.length)), '#illness'],
        ['Medicines to reorder', x.low.length, `${x.urgent.length} need action now`, '#inventory/action'],
        ['Sessions held', state.sessionsHeld, `${percent(state.sessionsHeld / state.sessionsPlanned)} of monthly plan`, '#services'],
      ]}
    >
      <section>
        <div className="head"><h2>Cases per day, last 30 days</h2><p>Dark bars are above the normal range</p></div>
        <Strip data={chart} name="All cases" marks />
        <Axis days={chart.days} />
        <p className="mono">Mon–Sun <b>{weekLine(chart.days)}</b> · today so far {chart.days[29].count}</p>
        <DayTable charts={[{ name: 'All cases', ...chart }]} />
      </section>
      <div className="split">
        <section>
          <div className="head"><h2>Medicine stock</h2><a href="#inventory/all">All {state.medicines.length} medicines</a></div>
          <StockTable medicines={x.medicines.slice(0, 5)} short />
        </section>
        <section>
          <div className="head ruled"><h2>Services this month</h2><a href="#services">All services</a></div>
          <ul className="meters">
            {x.services.slice(0, 4).map((v) => (
              <li key={v.name}>
                <p><b>{v.name}</b><span className="mono">{v.done}/{v.target} · <b>{percent(v.share)}</b></span></p>
                <Gauge share={v.share} label={`${percent(v.share)} of target`} />
                <small>{v.behind ? 'Behind pace' : 'On pace'}</small>
              </li>
            ))}
          </ul>
          {x.behind.length > 0 && <p className="note">{word(x.behind.length)} of {word(x.services.length).toLowerCase()} services are behind pace.</p>}
        </section>
      </div>
    </Screen>
  )
}
