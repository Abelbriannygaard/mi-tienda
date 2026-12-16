// Barra informativa superior
'use client'

import { usePathname } from 'next/navigation'

export default function BarraEnvio() {
  const pathname = usePathname()
  if (pathname?.startsWith('/admin')) return null

  return (
    <div className="dm-announcement">
      <span>Envío gratis en todos los productos</span>
      <span className="dm-announcement-separator">·</span>
      <span>A todo el país</span>
    </div>
  )
}
