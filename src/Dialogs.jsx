import { useState } from 'react'
import { CASE_STATUSES, FIRST_DAY, ILLNESSES, MONTH_START, PUROKS, TODAY, WORKERS } from './store.js'
import { Dialog } from './ui.jsx'

const Choice = ({ label, name, options, ...props }) => (
  <label>{label}<select name={name} required {...props}>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
)
const same = (list) => list.map((x) => [x, x])

/** A form in a dialog. It stays open with the reason shown when a rule refuses the entry. */
function Entry({ title, button, type, extra, message, act, onClose, children }) {
  const [error, setError] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    const problem = act({ ...extra, ...values, type }, message(values))
    if (problem) setError(problem)
    else onClose()
  }
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={submit} onInput={() => setError('')}>
        {children}
        <p className="error" role="alert">{error}</p>
        <button className="solid">{button}</button>
      </form>
    </Dialog>
  )
}

const LogCase = (props) => (
  <Entry {...props} title="Log a case" button="Save case" type="logCase" message={() => `Case logged as "${CASE_STATUSES.review}".`}>
    <p>Don't enter names or real patients. This is a demo.</p>
    <Choice label="Illness" name="illness" options={same(ILLNESSES)} />
    <div className="pair">
      <Choice label="Purok" name="purok" options={PUROKS.map((p) => [p, `Purok ${p}`])} />
      <label>Date seen<input type="date" name="date" defaultValue={TODAY} min={FIRST_DAY} max={TODAY} required /></label>
      <Choice label="Sex" name="sex" options={[['F', 'Female'], ['M', 'Male']]} />
      <label>Age in years<input type="number" name="age" min="0" max="120" required /></label>
    </div>
  </Entry>
)

function UpdateStock({ state, medicine, ...props }) {
  const [id, setId] = useState(medicine ?? state.medicines[0].id)
  const m = state.medicines.find((x) => x.id === Number(id))
  return (
    <Entry {...props} title="Update stock" button="Save stock" type="moveStock" message={(v) => `${m.name}: ${v.amount} ${m.unit} ${v.direction === 'in' ? 'received' : 'given out'}.`}>
      <Choice label="Medicine" name="medicine" value={id} onChange={(e) => setId(e.target.value)} options={state.medicines.map((x) => [x.id, x.name])} />
      <p>On hand: <b>{m.qty} {m.unit}</b></p>
      <div className="pair">
        <Choice label="Change" name="direction" options={[['out', 'Given out'], ['in', 'Received']]} />
        <label>Amount in {m.unit}<input type="number" name="amount" min="1" required /></label>
      </div>
    </Entry>
  )
}

function LogService({ state, session, plan, ...props }) {
  const [held, setHeld] = useState(plan ? 'no' : 'yes')
  return (
    <Entry {...props} extra={{ ...session, held }} title={session ? 'Record session' : held === 'yes' ? 'Log a service' : 'Plan a session'} button="Save session" type="logSession"
      message={(v) => `${v.service ?? session.service} session ${held === 'yes' ? 'recorded' : 'planned'}.`}>
      {session
        ? <p><b>{session.service}</b>, today at {session.time}, {session.assigned}</p>
        : <>
          <Choice label="Was it held?" name="held" value={held} onChange={(e) => setHeld(e.target.value)} options={[['yes', 'Yes, record it'], ['no', 'Not yet, plan it']]} />
          <Choice label="Service" name="service" options={same(state.services.map((v) => v.name))} />
          <div className="pair">
            {/* The key resets the date when the allowed range changes. */}
            <label>Date<input key={held} type="date" name="date" defaultValue={plan ?? TODAY} min={held === 'yes' ? MONTH_START : TODAY} max={held === 'yes' ? TODAY : undefined} required /></label>
            <label>Time<input type="time" name="time" defaultValue="08:00" required /></label>
          </div>
          <Choice label="Assigned to" name="assigned" options={same(WORKERS)} />
        </>}
      {held === 'yes' && <label>People served<input type="number" name="served" min="0" max="1000" required /></label>}
    </Entry>
  )
}

/** A message the health worker can edit and copy. The demo never sends anything. */
function Message({ title, text, notify, onClose }) {
  const [value, setValue] = useState(text)
  const [error, setError] = useState('')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      notify('Copied. Paste it into your email or chat.')
      onClose()
    } catch {
      setError('Copying was blocked. Select the text and copy it yourself.')
    }
  }
  return (
    <Dialog title={title} onClose={onClose}>
      <p>Nothing is sent from this demo. Check the text, then copy it.</p>
      <label>Message<textarea rows="11" value={value} onChange={(e) => setValue(e.target.value)} /></label>
      <p className="error" role="alert">{error}</p>
      <button className="solid" onClick={copy}>Copy message</button>
    </Dialog>
  )
}

export const DIALOGS = { case: LogCase, stock: UpdateStock, service: LogService, message: Message }
