import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db, dateKey, addDays, savePlan, newAction } from '../db.js'

const ANIMOS = [
  ['tranquilo', 'Tranquilo'],
  ['normal', 'Normal'],
  ['cansado', 'Cansado'],
  ['agotado', 'Agotado']
]

export default function Noche() {
  const nav = useNavigate()
  const hoy = dateKey()
  const manana = addDays(hoy, 1)
  const [listo, setListo] = useState(false)
  const [bien, setBien] = useState('')
  const [animo, setAnimo] = useState('')
  const [acciones, setAcciones] = useState([newAction(), newAction(), newAction()])

  useEffect(() => {
    (async () => {
      const p = await db.plans.get(hoy)
      const m = await db.plans.get(manana)
      if (p?.good) setBien(p.good)
      if (p?.mood) setAnimo(p.mood)
      const base = m?.actions?.length ? m.actions : (p?.actions ?? []).map((a) => newAction(a.title, a.anchor))
      const filas = [...base]
      while (filas.length < 3) filas.push(newAction())
      setAcciones(filas.slice(0, 3))
      setListo(true)
    })()
  }, [hoy, manana])

  const cambiar = (i, campo, valor) =>
    setAcciones((prev) => prev.map((a, j) => (j === i ? { ...a, [campo]: valor } : a)))

  const guardar = async () => {
    await savePlan(hoy, { good: bien.trim(), mood: animo, closed: true })
    const previas = (await db.plans.get(manana))?.actions ?? []
    const elegidas = acciones
      .filter((a) => a.title.trim())
      .map((a) => {
        const antes = previas.find((p) => p.id === a.id)
        return { ...a, title: a.title.trim(), anchor: a.anchor.trim(), done: antes?.done ?? false }
      })
    await savePlan(manana, { actions: elegidas })
    nav('/')
  }

  if (!listo) return null
  return (
    <main className="page">
      <h1>Cierre del día</h1>
      <p>Dos minutos. Sin juzgar.</p>

      <div className="card">
        <h2>¿Qué salió bien hoy?</h2>
        <label className="etiqueta" htmlFor="bien">Una cosa, aunque sea chica.</label>
        <input id="bien" type="text" value={bien} onChange={(e) => setBien(e.target.value)} />
      </div>

      <div className="card suave">
        <h2>¿Cómo cerraste el día?</h2>
        <div className="fila" role="group" aria-label="Ánimo">
          {ANIMOS.map(([valor, texto]) => (
            <button key={valor} className={`opcion${animo === valor ? ' activa' : ''}`}
              aria-pressed={animo === valor} onClick={() => setAnimo(valor)}>{texto}</button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Tus 3 acciones de mañana</h2>
        <p className="etiqueta">Elegidas ahora, para no decidir a la mañana. Cada una, atada a algo que ya hacés.</p>
        {acciones.map((a, i) => (
          <div key={a.id} style={{ display: 'grid', gap: 6, marginTop: 8 }}>
            <input type="text" aria-label={`Acción ${i + 1}`} placeholder="Ej: tomar un vaso de agua"
              value={a.title} onChange={(e) => cambiar(i, 'title', e.target.value)} />
            <input type="text" aria-label={`Ancla de la acción ${i + 1}`} placeholder="Después de… (ej: apagar la alarma)"
              value={a.anchor} onChange={(e) => cambiar(i, 'anchor', e.target.value)} />
          </div>
        ))}
      </div>

      <div className="espacio" />
      <button className="btn primario" onClick={guardar}>Listo, a descansar</button>
    </main>
  )
}
