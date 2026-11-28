import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db, dateKey, setSetting, requestPersist, newAction } from '../db.js'
import InstallGuide from '../components/InstallGuide.jsx'

const AREAS = ['Salud', 'Energía', 'Foco', 'Relaciones', 'Dinero', 'Descanso']
const MAX_AREAS = 3

export default function Onboarding() {
  const nav = useNavigate()
  const [paso, setPaso] = useState(0)
  const [nombre, setNombre] = useState('')
  const [areas, setAreas] = useState([])
  const [accion, setAccion] = useState('')
  const [ancla, setAncla] = useState('')

  const alternarArea = (a) =>
    setAreas((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : prev.length < MAX_AREAS ? [...prev, a] : prev))

  const terminar = async () => {
    await setSetting('nombre', nombre.trim())
    await setSetting('areas', areas)
    if (accion.trim()) {
      await db.plans.put({ date: dateKey(), actions: [newAction(accion.trim(), ancla.trim())] })
    }
    await setSetting('onboarded', true)
    await requestPersist()
    nav('/', { replace: true })
  }

  return (
    <main className="page">
      <div className="pasos" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <div key={i} className={`paso${i <= paso ? ' on' : ''}`} />)}
      </div>

      {paso === 0 && (
        <>
          <img className="logo" src="/logo.svg" alt="Zenti" />
          <h1 className="display">Dejá de depender de la motivación</h1>
          <p>Hasta 3 áreas, 3 acciones por día. Constancia, no perfección.</p>
          <label className="etiqueta" htmlFor="nombre">¿Cómo te llamamos?</label>
          <input id="nombre" type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <div className="espacio" />
          <button className="btn primario" onClick={() => setPaso(1)}>Empezar</button>
        </>
      )}

      {paso === 1 && (
        <>
          <h1>Elegí tus áreas</h1>
          <p>Hasta {MAX_AREAS} activas a la vez. Menos es más.</p>
          <div className="fila">
            {AREAS.map((a) => (
              <button key={a} className={`opcion${areas.includes(a) ? ' activa' : ''}`}
                aria-pressed={areas.includes(a)}
                disabled={!areas.includes(a) && areas.length >= MAX_AREAS}
                onClick={() => alternarArea(a)}>{a}</button>
            ))}
          </div>
          <div className="espacio" />
          <button className="btn primario" disabled={areas.length === 0} onClick={() => setPaso(2)}>Siguiente</button>
        </>
      )}

      {paso === 2 && (
        <>
          <h1>Tu primera acción</h1>
          <p>Que sea de 2 minutos. Atala a algo que ya hacés todos los días.</p>
          <div className="card">
            <label className="etiqueta" htmlFor="acc">La acción</label>
            <input id="acc" type="text" placeholder="Ej: tomar un vaso de agua" value={accion} onChange={(e) => setAccion(e.target.value)} />
            <label className="etiqueta" htmlFor="anc">Después de…</label>
            <input id="anc" type="text" placeholder="Ej: apagar la alarma" value={ancla} onChange={(e) => setAncla(e.target.value)} />
          </div>
          <div className="espacio" />
          <button className="btn primario" disabled={!accion.trim()} onClick={() => setPaso(3)}>Siguiente</button>
        </>
      )}

      {paso === 3 && (
        <>
          <h1>Instalala en tu celular</h1>
          <p>Así la abrís como cualquier app y tus datos quedan guardados.</p>
          <InstallGuide />
          <div className="espacio" />
          <button className="btn primario" onClick={terminar}>Entrar a Zenti</button>
        </>
      )}
    </main>
  )
}
