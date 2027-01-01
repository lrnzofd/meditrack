import { useEffect, useState } from 'react'
import { caseText, ILLNESSES, load, matches, reduce, reportNo } from './store.js'
import { seed } from './seed.js'
import { Overview } from './Overview.jsx'
import { Inventory } from './Inventory.jsx'
import { Illness } from './Illness.jsx'
import { Services } from './Services.jsx'
import { Analytics } from './Analytics.jsx'
import { DIALOGS } from './Dialogs.jsx'
import logo from './logo.svg'

const KEY = 'meditrack-demo-v1'
const PAGES = { overview: ['Overview', Overview], inventory: ['Inventory', Inventory], illness: ['Illness reports', Illness], services: ['Services', Services], analytics: ['Analytics', Analytics] }

const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
/** Returns whether the value was stored. Storage can be full or blocked. */
const write = (value) => { try { localStorage.setItem(KEY, value); return true } catch { return false } }
const focusMain = () => document.getElementById('main')?.focus({ preventScroll: true })
/** "#inventory/zinc" becomes ["inventory", "zinc"]. */
function route() {
  const [name, arg = ''] = location.hash.slice(1).split('/')
  try { return [Object.hasOwn(PAGES, name) ? name : 'overview', decodeURIComponent(arg)] } catch { return ['overview', ''] }
}

function Search({ state }) {
  const [query, setQuery] = useState('')
  const q = query.trim()
  const results = q ? [
    ...state.medicines.filter((m) => matches(`${m.name} ${m.category}`, q)).slice(0, 4).map((m) => ['Medicine', m.name, `#inventory/${encodeURIComponent(m.name)}`]),
    ...ILLNESSES.filter((name) => matches(name, q)).map((name) => ['Illness', name, `#illness/${encodeURIComponent(name)}`]),
    ...state.cases.filter((c) => matches(caseText(c), q)).slice(-3).reverse().map((c) => ['Report', `${reportNo(c)}, ${c.illness}`, `#illness/${reportNo(c)}`]),
  ] : []
  const submit = (e) => { e.preventDefault(); if (results[0]) { location.hash = results[0][2]; setQuery('') } }
  return (
    <form className="search" role="search" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && setQuery('')} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setQuery('')}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M21 21l-5-5" /></svg>
      <input type="search" aria-label="Search medicines, illnesses, reports" placeholder="Search medicines, illnesses, reports" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="results" hidden={!q}>
        <p role="status">{results.length ? `${results.length} found` : `Nothing matches "${q}"`}</p>
        {results.map(([kind, label, href]) => <a key={href} href={href} onClick={() => setQuery('')}><small>{kind}</small>{label}</a>)}
      </div>
    </form>
  )
}

export default function App() {
  const [state, setState] = useState(() => load(read()))
  const [[page, arg], setRoute] = useState(route)
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    const onHash = () => { setRoute(route()); setNotice(null) }
    const onStorage = (e) => e.key === KEY && setState(load(e.newValue))
    window.addEventListener('hashchange', onHash)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('storage', onStorage)
    }
  }, [])
  useEffect(() => {
    document.title = `${PAGES[page][0]} · Meditrack demo`
    // A link such as #inventory/action points at the page's table.
    if (arg) document.getElementById('list')?.scrollIntoView()
    else window.scrollTo({ top: 0, behavior: 'instant' })
    if (location.hash) focusMain()
  }, [page, arg])
  useEffect(() => {
    // Errors stay until dismissed, so nobody misses one.
    if (!notice || notice.error) return
    const timer = setTimeout(() => setNotice(null), 6000)
    return () => clearTimeout(timer)
  }, [notice])

  const notify = (text, error = false) => setNotice({ text, error })
  const open = (name, props) => { setNotice(null); setDialog({ name, props }) }
  const save = (next, message) => {
    setState(next)
    if (!write(JSON.stringify(next))) notify('This change could not be saved. It will be lost when you close the page.', true)
    else if (message) notify(message)
  }
  /** Runs an action. Returns the reason if a rule refused it. */
  const act = (action, message) => {
    try { save(reduce(state, action), message) } catch (error) { return error.message }
  }
  const reset = () => confirm('Reset the demo? This clears every change made in this browser.') && save(seed(), 'Demo reset to the sample data.')

  const Page = PAGES[page][1]
  const Open = dialog && DIALOGS[dialog.name]
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); focusMain() }}>Skip to content</a>
      <header>
        <div className="wrap">
          <div className="top">
            <a className="brand" href="#overview"><img src={logo} alt="" />Meditrack</a>
            <span className="center">Barangay [Name] Health Center</span>
            <Search state={state} />
            <div className="actions"><button className="white" onClick={() => open('case')}>Log a case</button><button onClick={() => open('stock')}>Update stock</button><button onClick={() => open('service')}>Log a service</button></div>
          </div>
          <nav className="tabs" aria-label="Main">{Object.entries(PAGES).map(([id, [title]]) => <a key={id} href={`#${id}`} aria-current={id === page ? 'page' : undefined}>{title}</a>)}</nav>
        </div>
      </header>
      <main id="main" tabIndex="-1"><Page key={page} state={state} act={act} open={open} arg={arg} /></main>
      <footer><div className="wrap"><p><b>Meditrack</b> · Front-end demo only. Changes stay in this browser.</p><p className="mono">All figures are sample data</p><button onClick={reset}>Reset demo</button></div></footer>
      {Open && <Open state={state} act={act} notify={notify} onClose={() => setDialog(null)} {...dialog.props} />}
      <div className="notices" aria-live="polite">{notice && <p key={notice.text} className={notice.error ? 'bad' : undefined}>{notice.text}{notice.error && <button onClick={() => setNotice(null)}>Dismiss</button>}</p>}</div>
    </>
  )
}
