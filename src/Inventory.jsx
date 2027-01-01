import { analyse, csv, matches, TODAY } from './store.js'
import { day, download, expiry, Filters, Gauge, listed, Screen, Status, Table, word } from './ui.jsx'

const ACTIONS = { now: ['Reorder now', 'full'], soon: ['Reorder soon', 'half'], first: ['Use first', 'half'], none: ['No action', 'low'] }
const left = (m) => (Number.isFinite(m.daysLeft) ? m.daysLeft : 'Not used')

export const StockTable = ({ medicines, short, open }) => (
  <Table label="Medicine stock" heads={[['Medicine'], !short && ['Category'], ['On hand', true], ['Days left', true], ['Stock · line marks reorder level'], !short && ['Expires'], ['Action'], !short && ['Update']].filter(Boolean)}>
    {medicines.map((m) => (
      <tr key={m.id}>
        <th scope="row">{m.name}</th>
        {!short && <td>{m.category}</td>}
        <td className="num mono">{m.qty} {m.unit}</td>
        <td className="num mono"><b>{left(m)}</b></td>
        <td><Gauge share={m.qty / (m.level * 2)} mark={0.5} soft={m.qty > m.level} label={`${m.qty} ${m.unit}, reorder at ${m.level}`} /></td>
        {!short && <td className="mono">{expiry(m.expires)}</td>}
        <td><Status level={ACTIONS[m.action][1]}>{ACTIONS[m.action][0]}</Status>{!short && m.wasted > 0 && <small>About {m.wasted} may expire unused</small>}</td>
        {!short && <td><button className="plain" aria-label={`Update ${m.name}`} onClick={() => open('stock', { medicine: m.id })}>Update</button></td>}
      </tr>
    ))}
  </Table>
)

export function Inventory({ state, open, arg }) {
  const x = analyse(state)
  const [first, second] = x.low
  const expiring = x.medicines.filter((m) => m.expiring)
  const filter = ['', 'all', 'action', 'expiring'].includes(arg) ? arg || 'all' : 'search'
  const shown = filter === 'action' ? x.medicines.filter((m) => m.action !== 'none')
    : filter === 'expiring' ? expiring
      : filter === 'search' ? x.medicines.filter((m) => matches(`${m.name} ${m.category}`, arg)) : x.medicines
  const orderText = `MEDICINE ORDER REQUEST (SAMPLE)\nDate: ${day(TODAY)} 2026\nFrom: Barangay [Name] Health Center\n\n${x.low.map((m) => `- ${m.name}: ${m.order} ${m.unit} (${m.qty} on hand, about ${m.daysLeft} days left)`).join('\n')}\n\nAmounts cover about two weeks at the current rate of use.`
  const saveList = () => download('meditrack-reorder-list.csv', csv([['Medicine', 'On hand', 'Unit', 'Days left', 'Suggested order'], ...x.low.map((m) => [m.name, m.qty, m.unit, left(m), m.order])]))
  return (
    <Screen
      title="Inventory" meta={`${day(TODAY)} 2026`}
      headline={first ? (Number.isFinite(first.daysLeft) ? `${first.name} runs out in about ${first.daysLeft} days` : `${first.name} is below its reorder level`) : 'Every medicine is above its reorder level'}
      text={first ? `Suggested order: ${first.order} ${first.unit}, about two weeks at the current rate.${second ? ` ${second.name} has about ${second.daysLeft} days left.` : ''}` : 'Nothing needs to be ordered today.'}
      actions={first ? <><button className="white" onClick={() => open('message', { title: 'Create order', text: orderText })}>Create order</button><button onClick={saveList}>Download reorder list</button></> : <button className="white" onClick={() => open('stock')}>Update stock</button>}
      side={<>
        <h2>Below reorder level</h2>
        {x.low.length === 0 && <p className="lead">None today.</p>}
        <ul className="days">{x.low.map((m) => <li key={m.id}><span><b>{m.name}</b><small>{m.qty} {m.unit} on hand</small></span><b className="mono">{Number.isFinite(m.daysLeft) ? `${m.daysLeft} days` : 'Not used'}</b></li>)}</ul>
      </>}
      figures={[
        ['Medicines tracked', x.medicines.length, `Across ${new Set(x.medicines.map((m) => m.category)).size} categories`, '#inventory/all'],
        ['Below reorder level', x.low.length, `${x.urgent.length} need action now`, '#inventory/action'],
        ['Expiring by January', expiring.length, 'Use first or replace', '#inventory/expiring'],
        ['Average stock cover', `${x.cover}d`, 'Across all medicines', '#inventory/all'],
      ]}
    >
      <section id="list">
        <div className="head"><h2>{filter === 'search' ? `Medicines matching "${arg}"` : 'All medicines'}</h2><Filters page="inventory" active={filter} items={[['all', 'All'], ['action', 'Needs action'], ['expiring', 'Expiring by January']]} /></div>
        {shown.length ? <StockTable medicines={shown} open={open} /> : <p className="empty">No medicines here.</p>}
        <p className="note">Showing {shown.length} of {x.medicines.length} sample medicines. Days left is an estimate from the last 14 days of use.{x.useFirst.length > 0 && ` ${word(x.useFirst.length)} may expire before being used up: ${listed(x.useFirst.map((m) => m.name))}.`}</p>
      </section>
    </Screen>
  )
}
