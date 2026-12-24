// Pie de página rediseñado. Conserva los enlaces y el contacto comercial.
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { WHATSAPP_NEGOCIO } from '@/lib/configTransferencia'

export default function Footer() {
  const pathname = usePathname()
  if (pathname?.startsWith('/admin')) return null

  return (
    <footer className="dm-footer">
      <div className="dm-footer-main">
        <div className="dm-footer-brand">
          <img src="/logo-dimedeti.png" alt="Logo Dimedeti" width={88} height={88} style={{ marginBottom: 12 }} />
          <h3>Dimedeti Ambos</h3>
          <p>Indumentaria médica y sanitaria con diseño propio, hace más de 5 años.</p>
          <p className="dm-footer-cuit">CUIT: 20-31943343-1</p>
        </div>
        <div>
          <h4>Contacto</h4>
          <ul>
            <li><a href={`https://wa.me/${WHATSAPP_NEGOCIO}`} target="_blank" rel="noreferrer">WhatsApp</a></li>
            <li>Envíos a todo el país</li>
          </ul>
        </div>
        <div>
          <h4>Ayuda</h4>
          <ul>
            <li><Link href="/guia-de-talles">Guía de talles</Link></li>
            <li><Link href="/politica-de-cambios">Política de cambios</Link></li>
            <li><Link href="/quienes-somos">Quiénes somos</Link></li>
          </ul>
        </div>
        <div>
          <h4>Información legal</h4>
          <ul>
            <li><Link href="/terminos-y-condiciones">Términos y condiciones</Link></li>
            <li><Link href="/politica-de-privacidad">Política de privacidad</Link></li>
          </ul>
        </div>
      </div>
      <div className="dm-footer-bottom">
        <span>© {new Date().getFullYear()} Dimedeti Ambos. Todos los derechos reservados.</span>
        <span>Indumentaria médica y sanitaria</span>
      </div>
    </footer>
  )
}
