// Barra informativa superior
'use client'

import { usePathname } from 'next/navigation'
import { REDES, URGENCIA } from '@/lib/configSitio'
import { WHATSAPP_NEGOCIO } from '@/lib/configTransferencia'

export default function BarraEnvio() {
  const pathname = usePathname()
  if (pathname?.startsWith('/admin')) return null

  const redes = [
    ['Facebook', REDES.facebook, 'M14 8h3V4h-3c-3 0-4 2-4 4v2H7v4h3v8h4v-8h3l1-4h-4V8z'],
    ['TikTok', REDES.tiktok, 'M14 3h3c0 2 2 4 4 4v3c-2 0-3-1-4-2v7a6 6 0 1 1-6-6v3a3 3 0 1 0 3 3z'],
    ['Instagram', REDES.instagram, 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],
    ['WhatsApp', `https://wa.me/${WHATSAPP_NEGOCIO}`, 'M12 3a9 9 0 0 0-8 13l-1 5 5-1a9 9 0 1 0 4-17zM9 8c0 4 3 7 7 7'],
  ]
  const urgente = URGENCIA.texto && new Date(URGENCIA.hasta) > new Date()

  return (
    <>
      <div className="dm-announcement" style={{ flexWrap: 'wrap' }}>
        <span>Envío gratis en todos los productos</span>
        <span className="dm-announcement-separator">·</span>
        <span>A todo el país</span>
        {redes.filter(([, url]) => url).map(([nombre, url, d]) => (
          <a key={nombre} href={url} target="_blank" rel="noreferrer" aria-label={nombre} title={nombre} className="dm-red">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={d} /></svg>
          </a>
        ))}
      </div>
      {urgente && <div className="dm-urgencia" suppressHydrationWarning>{URGENCIA.texto}</div>}
    </>
  )
}
