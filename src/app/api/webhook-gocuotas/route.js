import { NextResponse } from 'next/server'
import { firmaValida } from '@/lib/gocuotas'
import { confirmarPagoGoCuotas, cancelarPedidoGoCuotas } from '@/lib/confirmarPagoGoCuotas'

// Go Cuotas avisa acá cuando un pago se aprueba (al instante) o no se hace (a los 30 minutos).
// La dirección lleva una firma que solo nosotros podemos generar, y además el pago se verifica
// contra Go Cuotas antes de darlo por bueno.
export async function POST(request) {
  const url = new URL(request.url)
  const referencia = url.searchParams.get('ref')
  const firma = url.searchParams.get('t')

  if (!firmaValida(referencia, firma)) {
    console.error('Go Cuotas: aviso con firma inválida')
    return NextResponse.json({ error: 'Firma inválida' }, { status: 403 })
  }

  let cuerpo = {}
  try {
    cuerpo = await request.json()
  } catch {}

  const estado = String(cuerpo?.status || '').toLowerCase()
  console.log('Go Cuotas: aviso recibido', referencia, estado)

  try {
    if (estado === 'approved') {
      const resultado = await confirmarPagoGoCuotas(referencia)
      // Si no se pudo verificar todavía, se responde error para que Go Cuotas pueda reenviar el aviso
      if (!resultado.ok && resultado.reintentar) {
        return NextResponse.json({ ok: false }, { status: 500 })
      }
    } else if (estado === 'denied') {
      await cancelarPedidoGoCuotas(referencia)
    }
    // "undefined" = todavía esperando el pago: no se hace nada
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Go Cuotas: error al procesar el aviso:', error)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
