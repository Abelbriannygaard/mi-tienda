// Carrusel de banners. Mantiene autoplay, pausa, flechas y gesto táctil.
'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'

const INTERVALO = 5000

export default function BannerCarrusel() {
  const TARJETAS = [
    { tipo: 'imagen', src: '/banner-envio-gratis.png', alt: 'Envío gratis en todos los productos a todo el país', href: null },
    { tipo: 'imagen', src: '/banner-descuento.png', alt: '5% de descuento pagando por transferencia', href: null },
  ]

  const total = TARJETAS.length
  const [actual, setActual] = useState(0)
  const [pausado, setPausado] = useState(false)
  const x0 = useRef(null)

  function ir(n) { setActual((n + total) % total) }

  useEffect(() => {
    if (pausado || total < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setTimeout(() => setActual((a) => (a + 1) % total), INTERVALO)
    return () => clearTimeout(id)
  }, [pausado, actual, total])

  function onTouchStart(e) {
    x0.current = e.touches[0].clientX
    setPausado(true)
  }
  function onTouchEnd(e) {
    if (x0.current !== null) {
      const dx = e.changedTouches[0].clientX - x0.current
      if (Math.abs(dx) > 40) ir(actual + (dx < 0 ? 1 : -1))
    }
    x0.current = null
    setPausado(false)
  }

  function contenido(t, i) {
    if (t.tipo === 'imagen') {
      return <Image src={t.src} alt={t.alt} width={1636} height={900} priority={i === 0} className="block h-full w-full object-cover" />
    }
    return (
      <div className="relative flex h-full flex-col justify-center bg-white px-[8%]">
        <h2 className="font-serif text-[clamp(26px,6vw,80px)] leading-none tracking-tight text-neutral-900">{t.titulo}</h2>
        <p className="mt-2 text-[clamp(14px,2.4vw,32px)] text-neutral-800">{t.subtitulo}</p>
        <p className="mt-3 text-[clamp(11px,1.4vw,18px)] font-semibold tracking-wide text-neutral-600">{t.detalle}</p>
      </div>
    )
  }

  return (
    <section aria-roledescription="carrusel" aria-label="Promociones" className="dm-hero-carousel">
      <div
        className="dm-hero-frame"
        onMouseEnter={() => setPausado(true)}
        onMouseLeave={() => setPausado(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="dm-hero-track" style={{ transform: `translateX(-${actual * 100}%)` }}>
          {TARJETAS.map((t, i) => (
            <div key={i} aria-hidden={i !== actual} className="dm-hero-slide">
              {t.href ? <Link href={t.href} tabIndex={i === actual ? 0 : -1} className="block h-full">{contenido(t, i)}</Link> : contenido(t, i)}
            </div>
          ))}
        </div>
        {total > 1 && (
          <>
            <button type="button" onClick={() => ir(actual - 1)} aria-label="Banner anterior" className="dm-hero-arrow dm-hero-prev">‹</button>
            <button type="button" onClick={() => ir(actual + 1)} aria-label="Banner siguiente" className="dm-hero-arrow dm-hero-next">›</button>
            <div className="dm-hero-dots">
              {TARJETAS.map((_, i) => (
                <button type="button" key={i} onClick={() => ir(i)} aria-label={`Ir al banner ${i + 1}`} aria-current={i === actual} className={i === actual ? 'is-active' : ''} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
