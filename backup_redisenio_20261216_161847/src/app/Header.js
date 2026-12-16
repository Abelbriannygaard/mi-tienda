// DESTINO: src/app/Header.js  (reemplaza el archivo actual)
'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

const SECCIONES = [
  { href: '/', label: 'Inicio' },
  { href: '/categoria/ambos', label: 'Ambos' },
  { href: '/categoria/chaquetas', label: 'Chaquetas' },
  { href: '/categoria/pantalones', label: 'Pantalones' },
  { href: '/guia-de-talles', label: 'Guía de talles' },
  { href: '/quienes-somos', label: 'Quiénes somos' },
]

// Umbrales de scroll. Al achicarse, el header pierde ~52px de alto y el contenido sube,
// lo que hace bajar el scrollY. Si la distancia entre los dos umbrales es menor que ese
// salto, el header rebota (se achica, se agranda, se achica...).
// Por eso están separados por mucho más de 52px.
const UMBRAL_ACHICAR = 140
const UMBRAL_AGRANDAR = 10

export default function Header() {
  const [busqueda, setBusqueda] = useState('')
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [achicado, setAchicado] = useState(false)
  const router = useRouter()

  // Achica el header al bajar y lo agranda al volver arriba.
  useEffect(() => {
    function onScroll() {
      const y = window.scrollY
      setAchicado((prev) => (prev ? y > UMBRAL_AGRANDAR : y > UMBRAL_ACHICAR))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  function handleBuscar(e) {
    e.preventDefault()
    if (busqueda.trim().length > 0) {
      router.push(`/buscar?q=${encodeURIComponent(busqueda.trim())}`)
      setBusqueda('')
    }
  }

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        padding: achicado ? '6px 40px' : '14px 40px',
        borderBottom: '1px solid #eee',
        backgroundColor: '#fff',
        boxShadow: achicado ? '0 2px 10px rgba(0,0,0,0.08)' : 'none',
        transition: 'padding .3s ease, box-shadow .3s ease',
        // Evita que el navegador reajuste el scroll solo cuando cambia el alto del header
        overflowAnchor: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
          flexWrap: 'wrap',
        }}
      >
        <Link
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            textDecoration: 'none',
          }}
        >
          {/* Aureola que pulsa alrededor del logo */}
          <span className="dmt-aureola">
            {/* Entrada: desliza desde la izquierda con borde redondeado y rebote */}
            <span className="dmt-entrada">
              <img
                src="/logo.png"
                alt="dimedetiambos"
                className="dmt-logo-img"
                style={{
                  height: achicado ? '52px' : '88px',
                  width: 'auto',
                  objectFit: 'contain',
                  transition: 'height .3s ease',
                }}
              />
            </span>
          </span>
          <span
            style={{
              fontSize: '20px',
              fontWeight: 'bold',
              color: '#333',
              letterSpacing: '0.3px',
            }}
          >
            Tienda
          </span>
        </Link>

        {/* Menú de navegación - desktop */}
        <nav
          style={{
            display: 'flex',
            gap: '24px',
            flexWrap: 'wrap',
          }}
        >
          {SECCIONES.map((seccion) => (
            <Link
              key={seccion.href}
              href={seccion.href}
              style={{
                textDecoration: 'none',
                color: '#333',
                fontSize: '15px',
                fontWeight: 500,
              }}
            >
              {seccion.label}
            </Link>
          ))}
        </nav>

        {/* Buscador */}
        <form
          onSubmit={handleBuscar}
          style={{
            display: 'flex',
            alignItems: 'center',
            border: '1px solid #ddd',
            borderRadius: '999px',
            padding: '6px 14px',
            minWidth: '200px',
            flex: '1 1 220px',
            maxWidth: '320px',
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#888"
            strokeWidth="2"
            style={{ flexShrink: 0, marginRight: '8px' }}
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3" />
          </svg>
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar ambos..."
            style={{
              border: 'none',
              outline: 'none',
              fontSize: '14px',
              width: '100%',
              background: 'transparent',
            }}
          />
        </form>
      </div>
    </header>
  )
}
