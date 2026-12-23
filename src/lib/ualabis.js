// SOLO para el servidor: habla con la API Cobros Online v2 de Ualá Bis.
// Las credenciales NUNCA van escritas acá: se leen de las variables de entorno de Vercel:
//   UALABIS_USERNAME          usuario (Ualá Bis > Cobros online > API)
//   UALABIS_CLIENT_ID         client_id
//   UALABIS_CLIENT_SECRET     client_secret_id
//   UALABIS_WEBHOOK_SECRET    una clave larga inventada por vos (firma los avisos)
//   UALABIS_AUTH_BASE         (opcional) por defecto producción: https://auth.developers.ar.ua.la/v2/api
//   UALABIS_CHECKOUT_BASE     (opcional) por defecto producción: https://checkout.developers.ar.ua.la/v2/api
//   NEXT_PUBLIC_SITE_URL      (opcional) por defecto: https://www.dimedetiambos.com.ar
// Para PRUEBAS:
//   UALABIS_AUTH_BASE=https://auth.stage.developers.ar.ua.la/v2/api
//   UALABIS_CHECKOUT_BASE=https://checkout.stage.developers.ar.ua.la/v2/api
// (con las credenciales de test, que son distintas de las de producción)

import crypto from 'crypto'

const AUTH_BASE = (process.env.UALABIS_AUTH_BASE || 'https://auth.developers.ar.ua.la/v2/api').replace(/\/+$/, '')
const CHECKOUT_BASE = (process.env.UALABIS_CHECKOUT_BASE || 'https://checkout.developers.ar.ua.la/v2/api').replace(/\/+$/, '')
export const SITIO = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.dimedetiambos.com.ar').replace(/\/+$/, '')

export function ualabisConfigurado() {
  return Boolean(
    process.env.UALABIS_USERNAME &&
      process.env.UALABIS_CLIENT_ID &&
      process.env.UALABIS_CLIENT_SECRET &&
      process.env.UALABIS_WEBHOOK_SECRET
  )
}

// ---------- Firma de los avisos ----------
// Ualá no firma sus avisos, así que cada pedido lleva en la dirección del aviso una firma que
// solo nosotros podemos generar. Sin la firma correcta, el aviso se rechaza.

export function firmarReferencia(referencia) {
  return crypto
    .createHmac('sha256', process.env.UALABIS_WEBHOOK_SECRET || '')
    .update(String(referencia))
    .digest('hex')
    .slice(0, 40)
}

export function firmaValida(referencia, firma) {
  if (!referencia || !firma || !process.env.UALABIS_WEBHOOK_SECRET) return false
  const esperada = Buffer.from(firmarReferencia(referencia))
  const recibida = Buffer.from(String(firma))
  return esperada.length === recibida.length && crypto.timingSafeEqual(esperada, recibida)
}

// ---------- Llamadas a la API ----------

async function leerJson(res) {
  const texto = await res.text()
  try {
    return texto ? JSON.parse(texto) : {}
  } catch {
    return { _texto: texto.slice(0, 300) }
  }
}

// Paso 1: pedir el token.
export async function autenticarUalabis() {
  const res = await fetch(`${AUTH_BASE}/auth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      username: process.env.UALABIS_USERNAME,
      client_id: process.env.UALABIS_CLIENT_ID,
      client_secret_id: process.env.UALABIS_CLIENT_SECRET,
      grant_type: 'client_credentials',
    }),
  })
  const datos = await leerJson(res)
  const token = datos.access_token || datos.token
  if (!res.ok || !token) {
    // Nunca se imprimen las credenciales, solo el estado y las claves que devolvió
    console.error('Ualá Bis: no aceptó las credenciales. Estado:', res.status, 'campos:', Object.keys(datos).join(','), String(datos.message || datos.error || datos._texto || '').slice(0, 200))
    throw new Error(`Ualá Bis no aceptó las credenciales (estado ${res.status})`)
  }
  return token
}

// Paso 2: crear la orden. Devuelve { uuid, url } (url = página de pago de Ualá a la que va el cliente).
export async function crearOrdenUalabis({ monto, descripcion, referencia, urlExito, urlFallo, urlAviso }) {
  const token = await autenticarUalabis()

  const res = await fetch(`${CHECKOUT_BASE}/checkout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      amount: Number(monto).toFixed(2),
      description: descripcion,
      callback_success: urlExito,
      callback_fail: urlFallo,
      notification_url: urlAviso,
      external_reference: referencia,
    }),
  })
  const datos = await leerJson(res)
  const enlace = datos?.links?.checkout_link

  if (!res.ok || !enlace) {
    console.error('Ualá Bis: no se pudo crear la orden:', res.status, JSON.stringify(datos).slice(0, 500))
    throw new Error('Ualá Bis no creó la orden')
  }

  let destino
  try {
    destino = new URL(enlace)
  } catch {
    throw new Error('Ualá Bis devolvió una dirección inválida')
  }
  // Solo se redirige a direcciones https de Ualá
  // Dominios de Ualá: el real, y la página de pagos de pruebas (que Ualá aloja en vercel.app)
  const dominioOk =
    /(^|\.)(ua\.la|uala\.com\.ar|ualabis\.com\.ar|uala\.com)$/i.test(destino.hostname) ||
    /^(stage-|dev-|sandbox-)?uala-arg-bis-link-de-pago-web\.vercel\.app$/i.test(destino.hostname)
  if (destino.protocol !== 'https:' || !dominioOk) {
    console.error('Ualá Bis: dirección de pago no reconocida:', destino.hostname)
    throw new Error('Ualá Bis devolvió una dirección no reconocida')
  }

  return { uuid: datos.uuid || null, url: destino.toString() }
}

// Consulta una orden por su uuid (para confirmar el pago de verdad, sin fiarse solo del aviso).
export async function obtenerOrdenUalabis(uuid) {
  const token = await autenticarUalabis()
  const res = await fetch(`${CHECKOUT_BASE}/orders/${encodeURIComponent(uuid)}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
  })
  const datos = await leerJson(res)
  if (!res.ok) {
    console.error('Ualá Bis: no se pudo consultar la orden:', res.status, JSON.stringify(datos).slice(0, 300))
    throw new Error('No se pudo consultar la orden en Ualá Bis')
  }
  return datos
}

function fechaISO(fecha) {
  return fecha.toISOString().slice(0, 10)
}

// Busca entre las órdenes APROBADAS de los últimos días la que tiene esa referencia.
// Sirve cuando no tenemos el uuid (por ejemplo, al volver el cliente a la tienda).
export async function buscarOrdenAprobadaPorReferencia(referencia) {
  const token = await autenticarUalabis()
  const ahora = Date.now()
  const desde = fechaISO(new Date(ahora - 3 * 24 * 3600 * 1000))
  const hasta = fechaISO(new Date(ahora + 24 * 3600 * 1000))

  let cursor = null
  for (let pagina = 0; pagina < 5; pagina++) {
    const consulta = new URLSearchParams({ limit: '40', fromDate: desde, toDate: hasta, status: 'APPROVED' })
    if (cursor) consulta.set('last_search_key', cursor)

    const res = await fetch(`${CHECKOUT_BASE}/orders?${consulta.toString()}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    })
    const datos = await leerJson(res)
    if (!res.ok) {
      console.error('Ualá Bis: no se pudo listar órdenes:', res.status, JSON.stringify(datos).slice(0, 300))
      throw new Error('No se pudo listar órdenes en Ualá Bis')
    }

    const lista = Array.isArray(datos?.orders) ? datos.orders : []
    const encontrada = lista.find((o) => o && String(o.external_reference) === String(referencia))
    if (encontrada) return encontrada

    if (!datos?.has_more_items || !datos?.last_search_key) break
    cursor = datos.last_search_key
  }
  return null
}
