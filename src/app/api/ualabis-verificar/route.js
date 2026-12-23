import { NextResponse } from 'next/server'
import { firmaValida } from '@/lib/ualabis'
import { confirmarPagoUalabis } from '@/lib/confirmarPagoUalabis'

// Red de seguridad: cuando el cliente vuelve a la tienda con el pago hecho, se consulta a Ualá Bis
// si la orden está aprobada, por si el aviso automático (webhook) se demora o no llega.
// Es seguro: solo confirma si Ualá Bis dice APPROVED con el mismo monto y referencia.
export async function POST(request) {
  try {
    const { ref, t } = await request.json()
    if (!firmaValida(ref, t)) {
      return NextResponse.json({ error: 'Firma inválida' }, { status: 403 })
    }
    const resultado = await confirmarPagoUalabis(ref)
    return NextResponse.json({ ok: Boolean(resultado.ok) })
  } catch (error) {
    console.error('Ualá Bis: error al verificar el pago:', error)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
