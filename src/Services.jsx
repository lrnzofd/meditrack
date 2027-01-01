import { analyse, byTime, TODAY } from './store.js'
import { day, Gauge, percent, Screen, Status, Table, weekday, word } from './ui.jsx'

const NEXT_MONDAY = '2026-11-02'

export function Services({ state, open }) {
  const x = analyse(state)
  const [worst, next] = x.behind
  const who = Object.fromEntries(state.services.map((v) => [v.name, v.who]))
  // Newest held session first, then what is still to come in date order.
  const held = state.sessions.filter((v) => v.served !== null).sort((a, b) => byTime(b, a))
  const planned = state.sessions.filter((v) => v.served === null).sort(byTime)
  return (
    <Screen
      title="Services" meta="October 2026 · day 26 of 31"
      headline={worst ? `${word(x.behind.length)} of ${word(x.services.length).toLowerCase()} services ${x.behind.length === 1 ? 'is' : 'are'} behind pace` : 'Every service is on pace'}
      text={`About ${percent(x.pace)} of each monthly target should be done by today.${worst ? ` Furthest behind: ${worst.name.toLowerCase()} at ${percent(worst.share)}${next ? `, then ${next.name.toLowerCase()} at ${percent(next.share)}` : ''}.` : ''}`}
      actions={<><button className="white" onClick={() => open('service')}>Log a session</button><button onClick={() => open('service', { plan: NEXT_MONDAY })}>Plan next week</button></>}
      side={<>
        <h2>This week at the center</h2>
        <ul className="agenda">{x.thisWeek.map((v) => <li key={v.id}><b className="mono">{weekday(v.date)}</b><b>{v.service}</b><span className="mono">{v.served === null ? v.time : 'Done'}</span></li>)}</ul>
      </>}
      figures={[
        ['Sessions held', state.sessionsHeld, `Of ${state.sessionsPlanned} planned`, '#services/list'],
        ['Residents served', state.services.reduce((n, v) => n + v.done, 0), 'This month so far', '#services/list'],
        ['Scheduled this week', x.thisWeek.length, 'Monday to Friday', '#services/list'],
        ['Follow-ups due', state.followUps, 'Prenatal and immunization', '#services/list'],
      ]}
    >
      <section>
        <div className="head ruled"><h2>Progress against monthly target</h2><p>Each bar is 5% of the target · line marks today's pace</p></div>
        <ul className="progress">
          {x.services.map((v) => (
            <li key={v.name}><b>{v.name}</b><Gauge share={v.share} mark={x.pace} label={`${percent(v.share)} of target`} /><span className="mono">{v.done}/{v.target} · <b>{percent(v.share)}</b></span><small className={v.behind ? 'behind' : undefined}>{v.behind ? 'Behind pace' : 'On pace'}</small></li>
          ))}
        </ul>
      </section>
      <section id="list">
        <div className="head"><h2>Session log</h2></div>
        <Table label="Session log" heads={[['Date'], ['Service'], ['Served'], ['Assigned'], ['Status']]}>
          {[...held, ...planned].map((v) => (
            <tr key={v.id}>
              <th scope="row" className="mono">{day(v.date)}</th><td><b>{v.service}</b></td><td>{v.served === null ? 'Not yet' : `${v.served} ${who[v.service]}`}</td><td>{v.assigned}</td>
              <td>{v.served !== null ? <Status level="low">Done</Status> : v.date === TODAY ? <button className="plain" onClick={() => open('service', { session: v })}>Record today's session</button> : <Status level="half">Scheduled</Status>}</td>
            </tr>
          ))}
        </Table>
        <p className="note">The log lists recent sample sessions. The totals above also count earlier ones this month.</p>
      </section>
    </Screen>
  )
}
