'use client'

import Script from 'next/script'
import { usePathname } from 'next/navigation'

// Etiqueta de Google (Google Analytics 4) de dimedetiambos.com.ar.
// Archivo: src/components/GoogleAnalytics.js
// Se pone una sola vez en src/app/layout.js, al lado de <MetaPixel />.
const ID_ETIQUETA_GOOGLE = 'G-9BZG53P3TM'

export default function GoogleAnalytics() {
  const pathname = usePathname()

  // No se mide el panel de administración, para que tus propias visitas no ensucien los datos
  if (pathname?.startsWith('/admin')) return null

  return (
    <>
      <Script id="google-tag-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
        `}
      </Script>
      <Script
        id="google-tag-src"
        src={`https://www.googletagmanager.com/gtm.js?id=${ID_ETIQUETA_GOOGLE}`}
        strategy="afterInteractive"
      />
    </>
  )
}