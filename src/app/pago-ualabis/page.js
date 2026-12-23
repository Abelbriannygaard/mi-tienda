'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useCarrito } from '@/lib/carrito'
import { track } from '@/lib/fbq'

// A esta pantalla vuelve el cliente desde Ualá Bis:
//   ?estado=exito  -> pagó
//   ?estado=fallo  -> no se pudo cobrar (puede elegir otro medio de pago)
// El pago se confirma de verdad por el aviso (webhook) de Ualá Bis, no por esta pantalla.
export default function PagoUalabis() {
  const { vaciarCarrito } = useCarrito()
  const [estado, setEstado] = useState(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const estadoUrl = params.get('estado')
    const ref = params.get('ref')
    const t = params.get('t')

    if (estadoUrl === 'exito') {
      setEstado('exito')

      // Meta Pixel: una sola vez por pedido
      try {
        const guardado = sessionStorage.getItem('pedido_ualabis')
        if (guardado) {
          const pedido = JSON.parse(guardado)
          track(
            'Purchase',
            {
              value: Number(pedido.total),
              currency: 'ARS',
              content_type: 'product',
              num_items: pedido.num_items,
              contents: pedido.contents,
            },
            `purchase_${pedido.id}`
          )
          sessionStorage.removeItem('pedido_ualabis')
        }
      } catch {}

      vaciarCarrito()

      // Red de seguridad: confirma el pago contra Ualá Bis por si el aviso automático se demora
      if (ref && t) {
        fetch('/api/ualabis-verificar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ref, t }),
        }).catch(() => {})
      }
    } else {
      setEstado('fallo')
      // Se cancela el pedido pendiente para liberar el cupón
      if (ref && t) {
        fetch('/api/ualabis-cancelar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ref, t }),
        }).catch(() => {})
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!estado) return null

  const exito = estado === 'exito'

  return (
    <main className="min-h-screen bg-[#FAF6F0] px-5 py-16">
      <div className="mx-auto max-w-lg rounded-2xl border border-[#E4DCCF] bg-white p-8 text-center">
        <div className="text-5xl">{exito ? '✅' : '⚠️'}</div>
        <h1 className="mt-4 font-serif text-2xl text-[#2E2A26]">
          {exito ? '¡Recibimos tu pago!' : 'No se pudo completar el pago'}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#5C564C]">
          {exito
            ? 'En unos minutos te enviamos por email la confirmación de tu pedido, con el detalle y la factura. Si no la ves, revisá la carpeta de correo no deseado.'
            : 'No se pudo cobrar la compra con tu tarjeta. No se hizo ningún cargo. Tus productos siguen en el carrito: podés volver a intentar o elegir otro medio de pago.'}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {exito ? (
            <Link href="/" className="rounded-full bg-[#2F6B63] px-6 py-3 text-sm font-semibold text-white hover:bg-[#28584F]">
              Seguir comprando
            </Link>
          ) : (
            <>
              <Link href="/checkout" className="rounded-full bg-[#2F6B63] px-6 py-3 text-sm font-semibold text-white hover:bg-[#28584F]">
                Volver al checkout
              </Link>
              <Link href="/" className="rounded-full border border-[#CFC7B8] px-6 py-3 text-sm font-semibold text-[#2E2A26]">
                Ir al inicio
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
