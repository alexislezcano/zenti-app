import Dexie from 'dexie'

export const db = new Dexie('zenti')
db.version(1).stores({ plans: 'date', settings: 'key' })

const z = (n) => String(n).padStart(2, '0')
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
export const addDays = (key, n) => {
  const [y, m, d] = key.split('-').map(Number)
  return dateKey(new Date(y, m - 1, d + n))
}

export async function getSetting(key, fallback) {
  const row = await db.settings.get(key)
  return row ? row.value : fallback
}
export const setSetting = (key, value) => db.settings.put({ key, value })

export async function requestPersist() {
  try {
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist()
  } catch {
    /* algunos navegadores lo deniegan: no pasa nada */
  }
}

export const newAction = (title = '', anchor = '') => ({
  id: crypto.randomUUID(),
  title,
  anchor,
  done: false
})

// Guarda las acciones de un día sin pisar lo que ya se registró ese día.
export async function savePlan(date, patch) {
  const current = (await db.plans.get(date)) || { date, actions: [] }
  await db.plans.put({ ...current, ...patch, date })
}
