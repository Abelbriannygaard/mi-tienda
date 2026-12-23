// SOLO para el servidor: habla con la API Redirect V1 de Go Cuotas.
// Las credenciales NUNCA van escritas acá: se leen de las variables de entorno de Vercel:
//   GOCUOTAS_EMAIL            email de la sucursal de la tienda online
//   GOCUOTAS_PASSWORD         contraseña de esa sucursal
//   GOCUOTAS_WEBHOOK_SECRET   una clave larga inventada por vos (firma los avisos)
//   GOCUOTAS_API_BASE         (opcional) por defecto: https://www.gocuotas.com/api_redirect/v1
//   NEXT_PUBLIC_SITE_URL      (opcional) por defecto: https://www.dimedetiambos.com.ar

import crypto from 'crypto'

const BASE = (process.env.GOCUOTAS_API_BASE || 'https://www.gocuotas.com/api_redirect/v1').replace(/\/+$/, '')
export const SITIO = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.dimedetiambos.com.ar').replace(/\/+$/, '')

export function gocuotasConfigurado() {
  return Boolean(
    process.env.GOCUOTAS_EMAIL && process.env.GOCUOTAS_PASSWORD && process.env.GOCUOTAS_WEBHOOK_SECRET
  )
}

// ---------- Firma de los avisos ----------
// Cada pedido lleva en sus direcciones de retorno una firma que solo vos podés generar.
// Así nadie puede avisar un pago falso: sin la firma correcta, el aviso se rechaza.

export function firmarReferencia(referencia) {
  return crypto
    .createHmac('sha256', process.env.GOCUOTAS_WEBHOOK_SECRET || '')
    .update(String(referencia))
    .digest('hex')
    .slice(0, 40)
}

export function firmaValida(referencia, firma) {
  if (!referencia || !firma || !process.env.GOCUOTAS_WEBHOOK_SECRET) return false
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

// Paso 1: autenticarse. Devuelve el token.
// La documentación muestra los datos como parámetros: se prueba en JSON, después como formulario
// y por último en la dirección, y se queda con el primero que funcione.
export async function autenticarGoCuotas() {
  const email = process.env.GOCUOTAS_EMAIL
  const password = process.env.GOCUOTAS_PASSWORD
  if (!email || !password) throw new Error('Faltan las credenciales de Go Cuotas en Vercel')

  const intentos = [
    () =>
      fetch(`${BASE}/authentication`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email, password }),
      }),
    () =>
      fetch(`${BASE}/authentication`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({ email, password }).toString(),
      }),
    () =>
      fetch(`${BASE}/authentication?${new URLSearchParams({ email, password }).toString()}`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
      }),
  ]

  let ultimoEstado = null
  for (const intento of intentos) {
    try {
      const res = await intento()
      ultimoEstado = res.status
      const datos = await leerJson(res)
      if (res.ok && datos.token) return datos.token
    } catch (error) {
      console.error('Go Cuotas: error de red al autenticar:', error?.message)
    }
  }
  throw new Error(`Go Cuotas no aceptó las credenciales (último estado: ${ultimoEstado})`)
}

// Paso 2: crear el checkout. Devuelve la dirección (url_init) a la que hay que mandar al cliente.
export async function crearCheckoutGoCuotas({ montoEnCentavos, email, referencia, telefono, urlExito, urlFallo, urlAviso }) {
  const token = await autenticarGoCuotas()

  const campos = {
    amount_in_cents: montoEnCentavos,
    email,
    order_reference_id: referencia,
    phone_number: telefono,
    url_success: urlExito,
    url_failure: urlFallo,
    webhook_url: urlAviso,
  }

  // Los datos van en el cuerpo y también en la dirección, como hacen los módulos oficiales
  const consulta = new URLSearchParams(Object.entries(campos).map(([k, v]) => [k, String(v)])).toString()

  const res = await fetch(`${BASE}/checkouts?${consulta}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(campos),
  })
  const datos = await leerJson(res)

  if (!res.ok || !datos.url_init) {
    console.error('Go Cuotas: no se pudo crear el checkout:', res.status, JSON.stringify(datos).slice(0, 500))
    throw new Error('Go Cuotas no creó el checkout')
  }

  // Solo se redirige a direcciones https de Go Cuotas
  let destino
  try {
    destino = new URL(datos.url_init)
  } catch {
    throw new Error('Go Cuotas devolvió una dirección inválida')
  }
  const dominioOk = destino.hostname === 'gocuotas.com' || destino.hostname.endsWith('.gocuotas.com')
  if (destino.protocol !== 'https:' || !dominioOk) {
    console.error('Go Cuotas: dirección de pago no reconocida:', destino.hostname)
    throw new Error('Go Cuotas devolvió una dirección no reconocida')
  }

  return destino.toString()
}

function formatoFecha(fecha) {
  const p = (n) => String(n).padStart(2, '0')
  return `${fecha.getUTCFullYear()}-${p(fecha.getUTCMonth() + 1)}-${p(fecha.getUTCDate())} ${p(fecha.getUTCHours())}:${p(fecha.getUTCMinutes())}`
}

// Busca en Go Cuotas la venta que corresponde a esa referencia (para confirmar el pago de verdad,
// sin fiarse solo de lo que dice el aviso). Devuelve la orden o null si no la encuentra.
export async function buscarOrdenGoCuotas(referencia) {
  const token = await autenticarGoCuotas()

  const ahora = Date.now()
  const consulta = new URLSearchParams({
    order_reference_id: referencia,
    delivered_start: formatoFecha(new Date(ahora - 4 * 24 * 3600 * 1000)),
    delivered_end: formatoFecha(new Date(ahora + 24 * 3600 * 1000)),
  }).toString()

  const res = await fetch(`${BASE}/orders?${consulta}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
  })
  const datos = await leerJson(res)

  if (!res.ok) {
    console.error('Go Cuotas: no se pudo consultar la orden:', res.status, JSON.stringify(datos).slice(0, 300))
    throw new Error('No se pudo consultar la orden en Go Cuotas')
  }

  const lista = Array.isArray(datos) ? datos : Array.isArray(datos?.orders) ? datos.orders : Array.isArray(datos?.data) ? datos.data : [datos]
  return lista.find((o) => o && String(o.order_reference_id) === String(referencia)) || null
}
