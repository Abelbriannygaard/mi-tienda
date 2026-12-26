import FormContacto from './FormContacto'
import { EMAIL_CONTACTO, MAPA_DIRECCION } from '@/lib/configSitio'
import { WHATSAPP_NEGOCIO } from '@/lib/configTransferencia'

export const metadata = { title: 'Contactanos' }

const HORARIO = '' // ej: 'Lunes a viernes de 9 a 17 h'. Vacío = no se muestra

function Dato({ titulo, children }) {
  return (
    <div>
      <h2 className="font-bold">{titulo}</h2>
      <div className="mt-1 text-gray-600">{children}</div>
    </div>
  )
}

export default function Contacto() {
  return (
    <main>
      <div className="mx-auto grid max-w-[1180px] gap-10 px-6 py-12 md:grid-cols-2">
        <section className="flex flex-col gap-6">
          <h1 className="font-serif text-4xl">Contactanos</h1>
          <p className="text-gray-600">¿Tenés alguna consulta sobre talles, colores o tu pedido? Escribinos.</p>
          <Dato titulo="WhatsApp">
            <a href={`https://wa.me/${WHATSAPP_NEGOCIO}`} target="_blank" rel="noreferrer">+54 9 11 7819-7073</a>
          </Dato>
          <Dato titulo="Email">
            <a href={`mailto:${EMAIL_CONTACTO}`} className="break-all">{EMAIL_CONTACTO}</a>
          </Dato>
          {HORARIO && <Dato titulo="Horario de atención">{HORARIO}</Dato>}
          <Dato titulo="Ubicación">{MAPA_DIRECCION}<br />Envíos a todo el país.</Dato>
        </section>
        <section><FormContacto /></section>
      </div>
      <iframe title="Mapa" loading="lazy" className="block h-[420px] w-full border-0"
        src={`https://maps.google.com/maps?q=${encodeURIComponent(MAPA_DIRECCION)}&output=embed`} />
    </main>
  )
}
