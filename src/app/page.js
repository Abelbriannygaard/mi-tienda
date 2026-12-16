import Image from 'next/image'
import Link from 'next/link'
import TestimoniosCarousel from './TestimoniosCarousel'
import BannerCarrusel from './BannerCarrusel'
import { CATEGORIAS } from '@/lib/categorias'

const ACCESOS = [
  { href: '/guia-de-talles', titulo: 'Guía de talles', texto: 'Encontrá tu talle ideal' },
  { href: '/politica-de-cambios', titulo: 'Cambios y devoluciones', texto: 'Conocé nuestra política de cambios' },
  { href: '/quienes-somos', titulo: 'Quiénes somos', texto: 'Más de 5 años vistiendo profesionales' },
]

export default function Home() {
  return (
    <main className="dm-home">
      <BannerCarrusel />

      <section aria-label="Categorías" className="dm-category-section">
        <div className="dm-section-heading">
          <span>Encontrá lo que buscás</span>
          <h1>Nuestras categorías</h1>
        </div>
        <div className="dm-category-grid">
          {CATEGORIAS.map((cat) => (
            <Link key={cat.slug} href={`/categoria/${cat.slug}`} className="dm-category-card">
              <div className="dm-category-image">
                <Image
                  src={cat.banner}
                  alt={cat.titulo}
                  width={1672}
                  height={941}
                  sizes="(min-width: 900px) 33vw, 100vw"
                />
              </div>
              <span className="dm-category-link">{cat.etiqueta} <span aria-hidden="true">→</span></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="dm-benefits" aria-label="Ventajas de comprar en Dimedeti">
        <div><span className="dm-benefit-icon">✦</span><strong>Diseño y comodidad</strong><p>Prendas pensadas para acompañarte todos los días.</p></div>
        <div><span className="dm-benefit-icon">⌂</span><strong>Envíos a todo el país</strong><p>Recibí tu compra donde estés.</p></div>
        <div><span className="dm-benefit-icon">♡</span><strong>Atención personalizada</strong><p>Te ayudamos a elegir talle y color.</p></div>
      </section>

      <section className="dm-help-section" aria-label="Información útil">
        <div className="dm-section-heading">
          <span>Estamos para ayudarte</span>
          <h2>Comprá con confianza</h2>
        </div>
        <div className="dm-help-grid">
          {ACCESOS.map((a) => (
            <Link key={a.href} href={a.href} className="dm-help-card">
              <h3>{a.titulo}</h3>
              <p>{a.texto}</p>
              <span>Conocer más <span aria-hidden="true">→</span></span>
            </Link>
          ))}
        </div>
      </section>

      <TestimoniosCarousel />
    </main>
  )
}
