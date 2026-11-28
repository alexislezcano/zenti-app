import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, dateKey, addDays, getSetting, savePlan } from '../db.js'
import InstallGuide from '../components/InstallGuide.jsx'

const BAJOS = ['cansado', 'agotado']

export default function Hoy() {
  const hoy = dateKey()
  const datos = useLiveQuery(async () => ({
    nombre: await getSetting('nombre', ''),
    plan: await db.plans.get(hoy),
    ayer: await db.plans.get(addDays(hoy, -1))
  }), [hoy])
  if (!datos) return null

  const acciones = datos.plan?.actions ?? []
  const liviano = BAJOS.includes(datos.ayer?.mood)
  const hechas = acciones.filter((a) => a.done).length

  const alternar = (id) =>
    savePlan(hoy, { actions: acciones.map((a) => (a.id === id ? { ...a, done: !a.done } : a)) })

  return (
    <main className="page">
      <img className="logo" src="/logo.svg" alt="Zenti" />
      <h1>Buen día{datos.nombre ? `, ${datos.nombre}` : ''}</h1>
      <span className="chip etiqueta">
        {liviano ? 'Clima de hoy: día liviano' : 'Clima de hoy: ritmo normal'}
      </span>
      {liviano && <p>Ayer cerraste cansado. Hoy alcanza con la primera acción: eso cuenta.</p>}

      <h2>Tus acciones de hoy</h2>
      {acciones.length === 0 && (
        <div className="card">
          <p>Todavía no elegiste tus acciones de hoy.</p>
          <Link className="btn primario" to="/noche">Planear ahora</Link>
        </div>
      )}
      {acciones.map((a, i) => (
        <button
          key={a.id}
          className={`card accion${a.done ? ' hecha' : ''}`}
          onClick={() => alternar(a.id)}
          aria-pressed={a.done}
        >
          <span className="check" aria-hidden="true">{a.done ? '✓' : ''}</span>
          <span className="texto">
            <span className="titulo">{a.title}</span>
            {a.anchor && <span className="etiqueta acento">{a.anchor}</span>}
          </span>
          {liviano && i === 0 && <span className="etiqueta">mínimo</span>}
        </button>
      ))}
      {acciones.length > 0 && (
        <p className="etiqueta">{hechas} de {acciones.length} hechas</p>
      )}

      <InstallGuide />
      <div className="espacio" />
      <Link className="btn primario" to="/noche">Cerrar el día</Link>
    </main>
  )
}
