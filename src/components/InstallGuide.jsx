import { useEffect, useState } from 'react'

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

export default function InstallGuide() {
  const [prompt, setPrompt] = useState(null)
  const [installed, setInstalled] = useState(isStandalone())

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setPrompt(e) }
    const onInstalled = () => setInstalled(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return <div className="card"><h2>Zenti ya está instalada</h2></div>

  if (prompt) {
    return (
      <div className="card suave">
        <h2>Instalala en tu celular</h2>
        <p>Así tus datos quedan guardados y la abrís como cualquier app.</p>
        <button className="btn primario" onClick={async () => { prompt.prompt(); await prompt.userChoice; setPrompt(null) }}>
          Instalar Zenti
        </button>
      </div>
    )
  }

  if (isIOS()) {
    return (
      <div className="card suave">
        <h2>Instalala en tu iPhone</h2>
        <ol style={{ paddingLeft: 20 }}>
          <li>Abrí esta página en Safari.</li>
          <li>Tocá el botón Compartir.</li>
          <li>Elegí «Agregar a inicio».</li>
        </ol>
        <p className="pequeno">Sin instalarla, el iPhone puede borrar tus datos si no la usás por unos días.</p>
      </div>
    )
  }

  return (
    <div className="card suave">
      <h2>Instalala en tu celular</h2>
      <p>En Chrome, abrí el menú ⋮ y elegí «Instalar app» o «Agregar a pantalla de inicio».</p>
    </div>
  )
}
