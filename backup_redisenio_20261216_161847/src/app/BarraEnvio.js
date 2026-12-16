// DESTINO: src/app/BarraEnvio.js  (archivo NUEVO)
'use client'

import { usePathname } from 'next/navigation'

export default function BarraEnvio() {
  const pathname = usePathname()

  if (pathname?.startsWith('/admin')) {
    return null
  }

  return (
    <div className="bg-[#2F6B63] px-4 py-2 text-center text-xs font-medium tracking-wide text-white sm:text-sm">
      Envío gratis en todos los productos · A todo el país
    </div>
  )
}
