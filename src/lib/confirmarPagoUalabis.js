// SOLO para el servidor: confirma o cancela un pedido pagado con Ualá Bis.
// Se usa desde el aviso (webhook) de Ualá Bis y desde la pantalla de pago fallido.

import { createClient } from '@supabase/supabase-js'
import { generarFactura } from './generarFactura'
import { enviarEmailConfirmacionCliente, enviarEmailNotificacionVenta } from './enviarEmails'
import { usarCupon, devolverUsoCupon } from './cupones'
import { obtenerOrdenUalabis, buscarOrdenAprobadaPorReferencia } from './ualabis'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function buscarPedido(referencia) {
  const { data, error } = await supabaseAdmin
    .from('pedidos')
    .select('*')
    .eq('mercadopago_payment_id', referencia)
    .eq('metodo_pago', 'ualabis')
    .maybeSingle()
  if (error) throw error
  return data
}

// Genera la factura y la guarda en el pedido. Devuelve la info, o null si falló.
async function facturarPedido(pedido) {
  try {
    const facturaInfo = await generarFactura({ ...pedido, factura_cae: null })
    if (facturaInfo.yaExistia) return null

    const { error } = await supabaseAdmin
      .from('pedidos')
      .update({
        factura_cae: facturaInfo.cae,
        factura_vencimiento_cae: facturaInfo.vencimiento,
        factura_numero: facturaInfo.numero,
        factura_pdf_url: facturaInfo.pdfUrl,
      })
      .eq('id', pedido.id)

    if (error) console.error('La factura se emitió pero no se pudo guardar en el pedido:', error, facturaInfo)
    return facturaInfo
  } catch (error) {
    console.error('Error al generar la factura de Ualá Bis:', error)
    return null
  }
}

// El pago llegó: se verifica contra Ualá Bis, se marca aprobado, se factura y se avisa.
// Devuelve { ok, reintentar }. Con reintentar = true conviene responder error para que Ualá Bis reenvíe el aviso.
export async function confirmarPagoUalabis(referencia, uuid = null) {
  const pedido = await buscarPedido(referencia)
  if (!pedido) {
    console.error('Ualá Bis: llegó un aviso de un pedido que no existe:', referencia)
    return { ok: false, reintentar: false }
  }

  if (pedido.estado === 'approved') {
    if (!pedido.factura_cae) await facturarPedido(pedido)
    return { ok: true, yaConfirmado: true }
  }

  if (pedido.estado !== 'pending' && pedido.estado !== 'cancelled') {
    // Por ejemplo, ya estaba cancelado y después llegó un pago: lo tiene que mirar una persona
    console.error(`REVISAR A MANO: Ualá Bis aprobó ${referencia} pero el pedido #${pedido.id} está "${pedido.estado}"`)
    return { ok: false, reintentar: false }
  }

  // Verificación: la orden tiene que existir en Ualá Bis, estar APROBADA, con la misma referencia y el mismo monto
  const orden = uuid ? await obtenerOrdenUalabis(uuid) : await buscarOrdenAprobadaPorReferencia(referencia)
  if (!orden) {
    console.error(`Ualá Bis: no encuentro la orden aprobada ${referencia}`)
    return { ok: false, reintentar: true }
  }
  console.log('Ualá Bis: orden encontrada', JSON.stringify({
    uuid: orden.uuid,
    amount: orden.amount,
    status: orden.status,
    external_reference: orden.external_reference,
  }))

  const estadoOk = String(orden.status || '').toUpperCase() === 'APPROVED'
  const montoOk = Math.abs(Number(orden.amount) - Number(pedido.total)) < 0.01
  const referenciaOk = String(orden.external_reference) === String(referencia)
  if (!estadoOk) {
    // Todavía no está aprobada (por ejemplo, PROCESSED): se espera el próximo aviso
    console.log(`Ualá Bis: la orden ${referencia} está en estado ${orden.status}, se espera la aprobación`)
    return { ok: false, reintentar: true }
  }
  if (!montoOk || !referenciaOk) {
    console.error(
      `REVISAR A MANO: la orden ${referencia} no coincide (monto esperado ${pedido.total}, recibido ${orden.amount}, referencia ${orden.external_reference})`
    )
    return { ok: false, reintentar: false }
  }

  // Solo pasa si sigue pendiente: si el aviso llega dos veces a la vez, una sola factura y un solo mail
  const { data: actualizados, error } = await supabaseAdmin
    .from('pedidos')
    .update({ estado: 'approved' })
    .eq('id', pedido.id)
    .in('estado', ['pending', 'cancelled'])
    .select('id')
  if (error) throw error
  if (!actualizados || actualizados.length === 0) return { ok: true, yaConfirmado: true }

  if (pedido.estado === 'cancelled' && pedido.cupon_codigo) await usarCupon(pedido.cupon_codigo)

  const factura = await facturarPedido(pedido)
  const pedidoPagado = { ...pedido, estado: 'approved', factura_pdf_url: factura?.pdfUrl || null }

  await enviarEmailConfirmacionCliente(pedidoPagado)
  await enviarEmailNotificacionVenta(pedidoPagado)

  return { ok: true, yaConfirmado: false }
}

// El pago no se hizo (o se canceló): el pedido se cancela y el cupón queda libre otra vez.
export async function cancelarPedidoUalabis(referencia) {
  const pedido = await buscarPedido(referencia)
  if (!pedido) return { ok: false }
  if (pedido.estado !== 'pending') return { ok: true, sinCambios: true }

  const { data: actualizados, error } = await supabaseAdmin
    .from('pedidos')
    .update({ estado: 'cancelled' })
    .eq('id', pedido.id)
    .eq('estado', 'pending')
    .select('id')
  if (error) throw error
  if (!actualizados || actualizados.length === 0) return { ok: true, sinCambios: true }

  // Si llevaba cupón, se libera para que la persona pueda volver a usarlo
  if (pedido.cupon_codigo) {
    await devolverUsoCupon(pedido.cupon_codigo)
    const { error: errorUso } = await supabaseAdmin
      .from('cupones_usos')
      .delete()
      .eq('pedido_id', String(pedido.id))
      .eq('codigo', pedido.cupon_codigo)
    if (errorUso) console.error('No se pudo liberar el uso del cupón por cuenta:', errorUso)
  }

  return { ok: true, sinCambios: false }
}
