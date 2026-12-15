// DESTINO: src/app/page.js  (reemplaza el archivo actual)
import Image from 'next/image'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import ProductoCard from './ProductoCard'
import CarritoIcono from './CarritoIcono'
import TestimoniosCarousel from './TestimoniosCarousel'
import BannerCarrusel from './BannerCarrusel'

export const dynamic = 'force-dynamic'

// Banner de cada categoría. Los archivos van en public/banners/
// "ancla" es el id de la sección donde están los productos de esa categoría.
const CATEGORIAS = [
  { id: 0, ancla: 'ambos', banner: '/banners/ambos.jpg', alt: 'Ambos', etiqueta: 'Ver ambos' },
  { id: 1, ancla: 'chaquetas', banner: '/banners/chaquetas.jpg', alt: 'Chaquetas', etiqueta: 'Ver chaquetas' },
  { id: 2, ancla: 'pantalones', banner: '/banners/pantalones.jpg', alt: 'Pantalones', etiqueta: 'Ver pantalones' },
]

// Fila de tarjetas chicas de ayuda. Para cambiarlas, editá solo esta lista.
const ACCESOS = [
  { href: '/guia-de-talles', titulo: 'Guía de talles', texto: 'Encontrá tu talle ideal' },
  { href: '/politica-de-cambios', titulo: 'Política de cambios', texto: 'Cambios simples y claros' },
  { href: '/quienes-somos', titulo: 'Quiénes somos', texto: 'Más de 5 años vistiendo profesionales' },
]

// Orden del catálogo: primero ambos, luego chaquetas y al final pantalones.
// Se mira cómo EMPIEZA el nombre, para que "Ambo ... Pantalon con Puños" no caiga en pantalones.
function grupo(nombre = '') {
  const n = nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()

  if (n.startsWith('ambo')) return 0
  if (n.startsWith('chaqueta')) return 1
  if (n.startsWith('pantalon')) return 2
  return 3
}

export default async function Home() {
  const { data } = await supabase
    .from('productos')
    .select('*')
    .eq('visible', true)
    .order('id', { ascending: true })

  const productos = [...(data || [])].sort(
    (a, b) => grupo(a.nombre) - grupo(b.nombre)
  )

  // Productos cuyo nombre no empieza con ambo, chaqueta ni pantalon: van al final, sin banner
  const otros = productos.filter((p) => grupo(p.nombre) === 3)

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

      {/* 3. Carrusel de promos */}
      <BannerCarrusel />

      {/* 4. Fila de 3 banners: una tarjeta por categoría */}
      <section
        aria-label="Categorías"
        className="mx-auto grid w-full max-w-[1200px] grid-cols-1 gap-4 px-6 pb-4 sm:grid-cols-3 md:px-10"
      >
        {CATEGORIAS.map((cat) => (
          <a
            key={cat.ancla}
            href={`#${cat.ancla}`}
            className="group block overflow-hidden rounded-xl border border-[#E4DCCF] bg-white"
          >
            <Image
              src={cat.banner}
              alt={cat.alt}
              width={1672}
              height={941}
              sizes="(min-width: 1024px) 380px, (min-width: 640px) 33vw, 100vw"
              className="block h-auto w-full transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <span className="block px-4 py-3 text-sm font-semibold text-[#2F6B63]">
              {cat.etiqueta} →
            </span>
          </a>
        ))}
      </section>

      {/* 5. Fila de 3 tarjetas chicas de ayuda */}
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

      {/* 6. Catálogo por categoría */}
      <div
        className="relative px-6 md:px-10 py-10"
        style={{
          backgroundImage:
            'linear-gradient(rgba(250,246,240,0.75), rgba(250,246,240,0.85)), url(/img/fondo-tela.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center top',
          backgroundAttachment: 'fixed',
        }}
      >
        {CATEGORIAS.map((cat) => {
          const lista = productos.filter((p) => grupo(p.nombre) === cat.id)
          if (lista.length === 0) return null

          return (
            <section key={cat.id} id={cat.ancla} className="mb-10 scroll-mt-6">
              <Image
                src={cat.banner}
                alt={cat.alt}
                width={1672}
                height={941}
                sizes="(min-width: 768px) 90vw, 100vw"
                className="mb-6 block h-auto w-full rounded-xl"
              />
              <div className="flex flex-wrap gap-6">
                {lista.map((producto) => (
                  <ProductoCard key={producto.id} producto={producto} />
                ))}
              </div>
            </section>
          )
        })}

        {otros.length > 0 && (
          <section className="mb-10">
            <div className="flex flex-wrap gap-6">
              {otros.map((producto) => (
                <ProductoCard key={producto.id} producto={producto} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}