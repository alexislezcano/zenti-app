import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, dateKey, addDays } from '../db.js'

const LETRAS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']

export default function Semana() {
  const hoy = dateKey()
  const claves = Array.from({ length: 7 }, (_, i) => addDays(hoy, i - 6))
  const planes = useLiveQuery(async () => Promise.all(claves.map((k) => db.plans.get(k))), [hoy])
  if (!planes) return null

  const diasConAccion = planes.filter((p) => p?.actions?.some((a) => a.done)).length

  // Resumen por acción, agrupado por título.
  const stats = {}
  planes.forEach((p) => p?.actions?.forEach((a) => {
    const s = (stats[a.title] ||= { title: a.title, veces: 0, hechas: 0 })
    s.veces += 1
    if (a.done) s.hechas += 1
  }))
  const lista = Object.values(stats).filter((s) => s.veces >= 2)
  const mejor = [...lista].sort((a, b) => b.hechas / b.veces - a.hechas / a.veces)[0]
  const trabada = [...lista].sort((a, b) => a.hechas / a.veces - b.hechas / b.veces)[0]

  return (
    <main className="page">
      <h1>Tu semana</h1>
      <p>
        {diasConAccion} de 7 días con al menos una acción.
        {diasConAccion > 0 ? ' Eso cuenta.' : ' Una semana tranquila también es un dato.'}
      </p>

      <div className="barra" aria-label="Últimos 7 días">
        {claves.map((k, i) => {
          const ok = planes[i]?.actions?.some((a) => a.done)
          const dow = new Date(k + 'T00:00:00').getDay()
          return (
            <div key={k} className={`dia${k === hoy ? ' hoy' : ''}`}>
              <div className={`punto${ok ? ' ok' : ''}`}>{ok ? '✓' : ''}</div>
              {LETRAS[dow]}
            </div>
          )
        })}
      </div>

      <div className="card">
        <h2>Lo que funcionó</h2>
        <p>{mejor ? `${mejor.title}: ${mejor.hechas} de ${mejor.veces} veces.` : 'Todavía no hay datos suficientes. Seguí un par de días más.'}</p>
      </div>
      <div className="card suave">
        <h2>Lo que se trabó</h2>
        <p>
          {trabada && trabada !== mejor
            ? `${trabada.title}: ${trabada.hechas} de ${trabada.veces} veces. ¿Probamos con otra ancla o una versión más chica?`
            : 'Nada para ajustar por ahora.'}
        </p>
      </div>
      <div className="card">
        <h2>Para la semana que viene</h2>
        <p>Mantené lo que anda, ajustá una cosa y, si hace falta, cambiá una acción. Un desliz no rompe el hábito.</p>
      </div>

      <div className="espacio" />
      <Link className="btn primario" to="/noche">Planear la semana</Link>
    </main>
  )
}
