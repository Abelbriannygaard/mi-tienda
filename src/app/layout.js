// DESTINO: src/app/layout.js  (reemplaza el archivo actual)
import { CarritoProvider } from '@/lib/carrito'
import Header from './Header'
import BarraEnvio from './BarraEnvio'
import './globals.css'
import FloatingWhatsApp from './FloatingWhatsApp'
import Footer from './Footer'
import MetaPixel from '../components/MetaPixel'
import CuponDesdeQR from './CuponDesdeQR'
import CartelSuscripcion from './CartelSuscripcion'
import GoogleAnalytics from '@/components/GoogleAnalytics'

export const metadata = {
  // Dirección oficial: Google la usa como base para todas las direcciones del sitio
  metadataBase: new URL('https://www.dimedetiambos.com.ar'),
  title: {
    default: 'Dimedeti Ambos | Ambos médicos y sanitarios',
    template: '%s | Dimedeti Ambos',
  },
  description:
    'Ambos médicos y sanitarios confeccionados a pedido. Elegí tu talle y color y recibilo en todo el país.',
  icons: {
    icon: '/icon-192.png?v=2',
    apple: '/apple-touch-icon.png',
  },
}

export const viewport = {
  themeColor: '#47494e',
}

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <CarritoProvider>
          <BarraEnvio />
          <Header />
          <MetaPixel /> <GoogleAnalytics />
          <CuponDesdeQR />
          {children}
          <FloatingWhatsApp />
          <CartelSuscripcion />
          <Footer />
        </CarritoProvider>
      </body>
    </html>
  )
}
