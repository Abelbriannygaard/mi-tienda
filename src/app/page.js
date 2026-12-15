// DESTINO: src/app/page.js  (reemplaza el archivo actual)
import Image from 'next/image'
import Link from 'next/link'
import CarritoIcono from './CarritoIcono'
import TestimoniosCarousel from './TestimoniosCarousel'
import BannerCarrusel from './BannerCarrusel'
import { CATEGORIAS } from '@/lib/categorias'

// Fila de tarjetas chicas de ayuda. Para cambiarlas, editá solo esta lista.
const ACCESOS = [
  { href: '/guia-de-talles', titulo: 'Guía de talles', texto: 'Encontrá tu talle ideal' },
  { href: '/politica-de-cambios', titulo: 'Política de cambios', texto: 'Cambios simples y claros' },
  { href: '/quienes-somos', titulo: 'Quiénes somos', texto: 'Más de 5 años vistiendo profesionales' },
]

export default function Home() {
  return (
    <main className="min-h-screen bg-[#FAF6F0]">
      {/* Encabezado de la home: marca y carrito */}
      <header
        className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4DCCF] px-6 py-6 md:px-10 md:py-8"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(250,246,240,0.95) 0%, rgba(250,246,240,0.75) 50%, rgba(250,246,240,0.35) 100%), url(/img/fondo-tela.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'right center',
        }}
      >
        <span className="font-serif text-3xl tracking-tight text-[#2E2A26] md:text-4xl">
          Dimedeti Ambos
        </span>
        <CarritoIcono />
      </header>

      {/* Carrusel de promos */}
      <BannerCarrusel />

      {/* Una tarjeta por categoría: llevan a su página de productos */}
      <section
        aria-label="Categorías"
        className="mx-auto grid w-full max-w-[1200px] grid-cols-1 gap-4 px-6 pb-4 sm:grid-cols-3 md:px-10"
      >
        {CATEGORIAS.map((cat) => (
          <Link
            key={cat.slug}
            href={`/categoria/${cat.slug}`}
            className="group block overflow-hidden rounded-xl border border-[#E4DCCF] bg-white"
          >
            <Image
              src={cat.banner}
              alt={cat.titulo}
              width={1672}
              height={941}
              sizes="(min-width: 1024px) 380px, (min-width: 640px) 33vw, 100vw"
              className="block h-auto w-full transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <span className="block px-4 py-3 text-sm font-semibold text-[#2F6B63]">
              {cat.etiqueta} →
            </span>
          </Link>
        ))}
      </section>

      {/* Tarjetas chicas de ayuda */}
      <section
        aria-label="Ayuda"
        className="mx-auto grid w-full max-w-[1200px] grid-cols-1 gap-4 px-6 py-4 sm:grid-cols-3 md:px-10"
      >
        {ACCESOS.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="rounded-xl border border-[#E4DCCF] bg-white/70 p-5 transition-colors hover:border-[#2F6B63]"
          >
            <h3 className="font-serif text-lg text-[#2E2A26]">{a.titulo}</h3>
            <p className="mt-1 text-sm text-[#8A8378]">{a.texto}</p>
            <span className="mt-3 inline-block text-sm font-semibold text-[#2F6B63]">
              Ver más →
            </span>
          </Link>
        ))}
      </section>

      <TestimoniosCarousel />
    </main>
  )
}
