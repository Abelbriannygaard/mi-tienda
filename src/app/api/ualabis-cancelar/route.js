import { NextResponse } from 'next/server'
import { firmaValida } from '@/lib/ualabis'
import { cancelarPedidoUalabis } from '@/lib/confirmarPagoUalabis'

// Pantalla de "no se pudo pagar": cancela el pedido pendiente y libera el cupón enseguida,
// para que la persona pueda volver a intentar con otro medio de pago sin esperar.
export async function POST(request) {
  try {
    const { ref, t } = await request.json()
    if (!firmaValida(ref, t)) {
      return NextResponse.json({ error: 'Firma inválida' }, { status: 403 })
    }
    await cancelarPedidoUalabis(ref)
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error al cancelar el pedido de Ualá Bis:', error)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
