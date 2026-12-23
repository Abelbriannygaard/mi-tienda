// Encabezado global rediseñado. Conserva navegación, búsqueda y carrito.
'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import CarritoIcono from './CarritoIcono'

const SECCIONES = [
  { href: '/', label: 'Inicio' },
  { href: '/categoria/ambos', label: 'Ambos', soloCelular: true },
  { href: '/categoria/chaquetas', label: 'Chaquetas', soloCelular: true },
  { href: '/categoria/pantalones', label: 'Pantalones', soloCelular: true },
  { href: '/promo', label: 'Promo', hot: true },
  { href: '/outlet', label: 'Outlet', hot: true },
  { href: '/guia-de-talles', label: 'Talles' },
  { href: '/como-comprar', label: '¿Cómo comprar?' },
  { href: '/contacto', label: 'Contactanos' },
  { href: '/preguntas-frecuentes', label: 'Preguntas frecuentes' },
  { href: '/quienes-somos', label: 'Nosotros' },
]

export default function Header() {
  const [busqueda, setBusqueda] = useState('')
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [achicado, setAchicado] = useState(false)
  const router = useRouter()

  useEffect(() => {
    function onScroll() { setAchicado(window.scrollY > 40) }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  function handleBuscar(e) {
    e.preventDefault()
    if (busqueda.trim()) {
      router.push(`/buscar?q=${encodeURIComponent(busqueda.trim())}`)
      setBusqueda('')
      setMenuAbierto(false)
    }
  }

  return (
    <header className={`dm-site-header ${achicado ? 'is-compact' : ''}`}>
      <div className="dm-header-main">
        <button
          type="button"
          className="dm-menu-toggle"
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuAbierto}
          onClick={() => setMenuAbierto(!menuAbierto)}
        >
          <span /><span /><span />
        </button>

        <Link href="/" className="dm-brand" aria-label="Dimedeti Ambos, inicio">
          <span className="dmt-aureola">
            <span className="dmt-entrada">
              <img src="/logo.png" alt="Dimedeti Ambos" className="dmt-logo-img" />
            </span>
          </span>
        </Link>

        <nav className="dm-desktop-nav" aria-label="Navegación principal">
          {SECCIONES.filter((s) => !s.soloCelular).map((s) => (
            <Link key={s.href} href={s.href}>{s.label}{s.hot && <b className="dm-hot">HOT</b>}</Link>
          ))}
        </nav>

        <div className="dm-header-actions">
          <form className="dm-search" onSubmit={handleBuscar} role="search">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
            </svg>
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar productos"
              aria-label="Buscar productos"
            />
          </form>
          <CarritoIcono />
        </div>
      </div>

      <nav className={`dm-mobile-nav ${menuAbierto ? 'is-open' : ''}`} aria-label="Navegación móvil">
        {SECCIONES.map((s) => (
          <Link key={s.href} href={s.href} onClick={() => setMenuAbierto(false)}>{s.label}{s.hot && <b className="dm-hot">HOT</b>}</Link>
        ))}
        <form className="dm-search dm-mobile-search" onSubmit={handleBuscar} role="search">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
          </svg>
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar productos"
            aria-label="Buscar productos"
          />
        </form>
      </nav>
    </header>
  )
}
