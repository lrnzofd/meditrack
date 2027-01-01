import { useEffect, useRef } from 'react'

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
export const word = (n) => WORDS[n] ?? String(n)
export const listed = (items) => new Intl.ListFormat('en').format(items)
const format = (options) => (date) => new Date(date).toLocaleDateString('en-US', { timeZone: 'UTC', ...options })
export const day = format({ month: 'short', day: 'numeric' })
export const weekday = format({ weekday: 'short' })
export const percent = (share) => `${Math.round(share * 100)}%`
export const signed = (n) => (n === null ? 'No cases last week' : `${n > 0 ? '+' : ''}${n}% on last week`)
export const expiry = (month) => format({ month: 'short', year: 'numeric' })(`${month}-01`)

/** Hands a text file to the browser's own download. */
export function download(name, text) {
  const url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** The frame every screen shares: title, purple act-now band and key figures. */
export const Screen = ({ title, meta, headline, text, actions, side, figures, children }) => (
  <>
    <div className="wrap title"><h1>{title}</h1><p className="mono">{meta} · Sample data</p></div>
    <section className="band" aria-label="Act now">
      <div className="wrap">
        <div><h2 className="headline">{headline}</h2><p className="lead">{text}</p><div className="actions">{actions}</div></div>
        <div className="side">{side}</div>
      </div>
    </section>
    <section className="wrap" aria-label="Key figures">
      <div className="figures">
        {figures.map(([label, value, note, href]) => (
          <a key={label} href={href}><span>{label}</span><b key={value} className="mono">{value}</b><small>{note}</small></a>
        ))}
      </div>
    </section>
    <div className="wrap body">{children}</div>
  </>
)

/** Twenty bars. `share` and `mark` run from 0 to 1. */
export function Gauge({ share, mark, soft, label }) {
  const filled = share > 0 ? Math.min(20, Math.max(1, Math.round(share * 20))) : 0
  return (
    <div className={`gauge${soft ? ' soft' : ''}`} role="img" aria-label={label}>
      {Array.from({ length: 20 }, (_, i) => <i key={i} className={i < filled ? 'on' : undefined} style={{ '--i': i }} />)}
      {mark !== undefined && <em style={{ left: percent(mark) }} />}
    </div>
  )
}

/** One bar per day. Dark bars are above the normal limit, and the last, pale bar is today so far. */
export function Strip({ data: { days, limit, riseFrom }, max, name, marks }) {
  const top = max ?? Math.max(limit, 1, ...days.map((d) => d.count))
  const week = days.slice(22, 29).map((d) => d.count)
  const risen = days.findIndex((d) => d.date === riseFrom)
  return (
    <div className={`strip${marks ? ' marked' : ''}`} role="img"
      aria-label={`${name}, per day. ${limit} or fewer is normal. Last seven full days: ${week.join(', ')}. Today so far: ${days[29].count}.`}>
      {days.map((d, i) => (
        <i key={d.date} title={`${day(d.date)}: ${d.count} cases`} className={i === 29 ? 'today' : d.count > limit ? 'high' : undefined} style={{ height: `${(d.count / top) * 100}%`, '--i': i }} />
      ))}
      {marks && <span className="limit mono" style={{ bottom: `${(limit / top) * 100}%` }}>normal ≤ {limit}</span>}
      {marks && riseFrom && <span className="rise mono" style={{ right: `${((30 - risen) / 30) * 100}%` }}>rise starts {day(riseFrom)}</span>}
    </div>
  )
}
export const Axis = ({ days }) => <div className="axis mono" aria-hidden="true">{[0, 10, 20].map((i) => <span key={i}>{day(days[i].date)}</span>)}<span>Today</span></div>
export const weekLine = (days) => days.slice(22, 29).map((d) => d.count).join(' ')

/** The same numbers as the bars, for touch, keyboard and screen readers. */
export const DayTable = ({ charts }) => (
  <details>
    <summary>Show daily numbers</summary>
    <Table label="Cases per day" heads={[['Date'], ...charts.map((c) => [c.name, true])]}>
      {charts[0].days.map((d, i) => <tr key={d.date}><th scope="row" className="mono">{i === 29 ? 'Today so far' : day(d.date)}</th>{charts.map((c) => <td key={c.name} className="num mono">{c.days[i].count}{i < 29 && c.days[i].count > c.limit && ' (above normal)'}</td>)}</tr>)}
    </Table>
  </details>
)

/** A status is always a word. The square only repeats it. */
export const Status = ({ level, children }) => <span className={`state ${level}`}>{children}</span>

export const Table = ({ label, heads, children }) => (
  <div className="scroll" tabIndex="0" role="region" aria-label={label}>
    <table>
      <thead><tr>{heads.map(([h, num]) => <th scope="col" key={h} className={num && 'num'}>{h}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>
)

export const Filters = ({ page, active, items }) => (
  <nav className="filters" aria-label="Filter the table">
    {items.map(([id, label]) => <a key={id} href={`#${page}/${id}`} aria-current={active === id ? 'true' : undefined}>{label}</a>)}
  </nav>
)

export function Dialog({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="dialog-title">
      <div className="dialog-head"><h2 id="dialog-title">{title}</h2><button type="button" className="plain" onClick={() => ref.current.close()}>Close</button></div>
      {children}
    </dialog>
  )
}
