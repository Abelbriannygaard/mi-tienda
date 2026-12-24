// SOLO para el servidor: confirma o cancela un pedido pagado con Go Cuotas.
// Se usa desde el aviso (webhook) de Go Cuotas y desde la pantalla de pago fallido.

import { createClient } from '@supabase/supabase-js'
import { generarFactura } from './generarFactura'
import { enviarEmailConfirmacionCliente, enviarEmailNotificacionVenta } from './enviarEmails'
import { usarCupon, devolverUsoCupon } from './cupones'
import { buscarOrdenGoCuotas } from './gocuotas'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function buscarPedido(referencia) {
  const { data, error } = await supabaseAdmin
    .from('pedidos')
    .select('*')
    .eq('mercadopago_payment_id', referencia)
    .eq('metodo_pago', 'gocuotas')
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
    console.error('Error al generar la factura de Go Cuotas:', error)
    return null
  }
}

// El pago llegó: se verifica contra Go Cuotas, se marca aprobado, se factura y se avisa.
// Devuelve { ok, reintentar }. Con reintentar = true conviene responder error para que Go Cuotas reenvíe el aviso.
export async function confirmarPagoGoCuotas(referencia) {
  const pedido = await buscarPedido(referencia)
  if (!pedido) {
    console.error('Go Cuotas: llegó un aviso de un pedido que no existe:', referencia)
    return { ok: false, reintentar: false }
  }

  if (pedido.estado === 'approved') {
    if (!pedido.factura_cae) await facturarPedido(pedido)
    return { ok: true, yaConfirmado: true }
  }

  if (pedido.estado !== 'pending' && pedido.estado !== 'cancelled') {
    // Por ejemplo, ya estaba cancelado y después llegó un pago: lo tiene que mirar una persona
    console.error(`REVISAR A MANO: Go Cuotas aprobó ${referencia} pero el pedido #${pedido.id} está "${pedido.estado}"`)
    return { ok: false, reintentar: false }
  }

  // Verificación: la venta tiene que existir en Go Cuotas, con el mismo monto y sin estar descartada
  const orden = await buscarOrdenGoCuotas(referencia)
  if (!orden) {
    console.error(`Go Cuotas: el aviso dice aprobado pero no encuentro la venta ${referencia}`)
    return { ok: false, reintentar: true }
  }
  console.log('Go Cuotas: orden encontrada', JSON.stringify({
    id: orden.id,
    amount_in_cents: orden.amount_in_cents,
    status: orden.status,
    delivered_at: orden.delivered_at,
    discarded_at: orden.discarded_at,
    cuotas: orden.number_of_installments,
  }))

  const montoEsperado = Math.round(Number(pedido.total) * 100)
  const estadoMalo = /den|cancel|reject|refund|rechaz|devuel/i.test(String(orden.status || ''))
  if (Number(orden.amount_in_cents) !== montoEsperado || orden.discarded_at || estadoMalo) {
    console.error(
      `REVISAR A MANO: la venta ${referencia} no coincide (monto esperado ${montoEsperado}, recibido ${orden.amount_in_cents}, estado ${orden.status})`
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
export async function cancelarPedidoGoCuotas(referencia) {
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
