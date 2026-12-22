import FormContacto from './FormContacto'
import { MAPA_DIRECCION } from '@/lib/configSitio'

export const metadata = { title: 'Contacto' }

export default function Contacto() {
  return (
    <main>
      <iframe title="Mapa" loading="lazy" className="h-[65vh] w-full border-0"
        src={`https://maps.google.com/maps?q=${encodeURIComponent(MAPA_DIRECCION)}&output=embed`} />
      <div className="mx-auto max-w-[640px] px-6 py-10">
        <h1 className="mb-6 font-serif text-3xl">Contactanos</h1>
        <FormContacto />
      </div>
    </main>
  )
}
