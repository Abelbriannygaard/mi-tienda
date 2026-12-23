import { NextResponse } from 'next/server'
import { firmaValida } from '@/lib/ualabis'
import { confirmarPagoUalabis, cancelarPedidoUalabis } from '@/lib/confirmarPagoUalabis'

// Ualá Bis avisa acá cuando cambia el estado de una orden (APPROVED, PROCESSED, REJECTED, REFUNDED).
// Sus avisos no vienen firmados, así que la dirección lleva una firma que solo nosotros podemos generar,
// y además el pago se verifica contra Ualá Bis (consultando la orden) antes de darlo por bueno.
export async function POST(request) {
  const url = new URL(request.url)
  const referencia = url.searchParams.get('ref')
  const firma = url.searchParams.get('t')

  if (!firmaValida(referencia, firma)) {
    console.error('Ualá Bis: aviso con firma inválida')
    return NextResponse.json({ error: 'Firma inválida' }, { status: 403 })
  }

  let cuerpo = {}
  try {
    cuerpo = await request.json()
  } catch {}

  const estado = String(cuerpo?.status || '').toUpperCase()
  const uuid = typeof cuerpo?.uuid === 'string' ? cuerpo.uuid : null
  console.log('Ualá Bis: aviso recibido', referencia, estado)

  try {
    if (estado === 'APPROVED') {
      const resultado = await confirmarPagoUalabis(referencia, uuid)
      // Si no se pudo verificar todavía, se responde error para que Ualá Bis reenvíe el aviso (hasta 3 veces más)
      if (!resultado.ok && resultado.reintentar) {
        return NextResponse.json({ ok: false }, { status: 500 })
      }
    } else if (estado === 'REJECTED') {
      await cancelarPedidoUalabis(referencia)
    } else if (estado === 'REFUNDED' || estado === 'NOT_REFUNDED') {
      console.error(`REVISAR A MANO: Ualá Bis informó ${estado} para el pedido ${referencia}`)
    }
    // PROCESSED = acreditación pendiente: se espera el aviso APPROVED
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Ualá Bis: error al procesar el aviso:', error)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
