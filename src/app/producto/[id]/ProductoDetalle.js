'use client'

import CarritoIcono from '../../CarritoIcono'
import CalculadorEnvio from '../../CalculadorEnvio'
import BloqueConfianza from '../../BloqueConfianza'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useCarrito } from '@/lib/carrito'
import { hexDelColor } from '@/lib/coloresHex'

const ORDEN_TALLES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']

function ordenTalle(talle) {
  const i = ORDEN_TALLES.indexOf(String(talle || '').toUpperCase().trim())
  return i === -1 ? 99 : i
}

// Aviso de pocas unidades: se muestra solo si quedan estas o menos (el número es el stock real)
const STOCK_BAJO = 5

export default function ProductoDetalle({ producto, variantes }) {
  // La "ficha" ordenada (calce, tela, bolsillos, cuidado...) viene de la columna productos.ficha.
  // Si un producto todavía no la tiene, se muestra la descripción de siempre.
  const ficha = producto.ficha && typeof producto.ficha === 'object' ? producto.ficha : null

  // 1. Colores únicos
  const coloresUnicos = Array.from(new Set(variantes.map((v) => v.color).filter(Boolean)))

  // 2. Color y variante iniciales
  const varianteNegro = variantes.find((v) => v.color?.toLowerCase() === 'negro')
  const varianteInicial = varianteNegro || variantes[0]

  const [colorSeleccionado, setColorSeleccionado] = useState(varianteInicial?.color || '')

  // 3. Variantes (talles) del color elegido, en orden XS → XXL
  const variantesDelColor = variantes
    .filter((v) => v.color === colorSeleccionado)
    .sort((a, b) => ordenTalle(a.talle) - ordenTalle(b.talle))

  // 4. Variante activa
  const [varianteElegida, setVarianteElegida] = useState(varianteInicial || null)

  const [fotoIndex, setFotoIndex] = useState(0)
  const [modalAbierto, setModalAbierto] = useState(false)
  const [cantidad, setCantidad] = useState(1)

  const { agregarAlCarrito, abrirPanel } = useCarrito()

  // Barra fija de compra: aparece cuando el botón "Agregar al carrito" ya quedó arriba de la pantalla
  const botonRef = useRef(null)
  const [barraVisible, setBarraVisible] = useState(false)

  useEffect(() => {
    const el = botonRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observador = new IntersectionObserver(([entrada]) => {
      setBarraVisible(!entrada.isIntersecting && entrada.boundingClientRect.top < 0)
    })
    observador.observe(el)
    return () => observador.disconnect()
  }, [])

  // META PIXEL: visita de producto
  useEffect(() => {
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'ViewContent', {
        contents: [{ id: String(producto.id), quantity: 1, item_price: Number(producto.precio) }],
        content_ids: [String(producto.id)],
        content_type: 'product',
        content_name: producto.nombre,
        value: Number(producto.precio),
        currency: 'ARS',
      })
    }
  }, [producto.id])

  // Todas las imágenes no vacías de la variante elegida
  const imagenesGaleria = varianteElegida
    ? [
        varianteElegida.imagen_url,
        varianteElegida.imagen_2,
        varianteElegida.imagen_3,
        varianteElegida.imagen_4,
        varianteElegida.imagen_5,
        varianteElegida.imagen_6,
        varianteElegida.imagen_7,
        varianteElegida.imagen_8,
        varianteElegida.imagen_9,
        varianteElegida.imagen_10,
        varianteElegida.imagen_11,
        varianteElegida.imagen_12,
      ].filter((url) => Boolean(url) && url.trim() !== '')
    : []

  // Al cambiar de color o talle: foto y cantidad vuelven al inicio
  useEffect(() => {
    setFotoIndex(0)
    setCantidad(1)
  }, [colorSeleccionado, varianteElegida?.id])

  // Teclado del visor de fotos
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') setModalAbierto(false)
      if (!modalAbierto || imagenesGaleria.length < 2) return
      if (e.key === 'ArrowRight') setFotoIndex((p) => (p === imagenesGaleria.length - 1 ? 0 : p + 1))
      if (e.key === 'ArrowLeft') setFotoIndex((p) => (p === 0 ? imagenesGaleria.length - 1 : p - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalAbierto, imagenesGaleria.length])

  function handleSeleccionarColor(nuevoColor) {
    setColorSeleccionado(nuevoColor)
    const opciones = variantes
      .filter((v) => v.color === nuevoColor)
      .sort((a, b) => ordenTalle(a.talle) - ordenTalle(b.talle))
    if (opciones.length > 0) {
      // Mantiene el mismo talle si existe en el nuevo color y tiene stock
      const mismoTalle = opciones.find((o) => o.talle === varianteElegida?.talle && o.stock > 0)
      setVarianteElegida(mismoTalle || opciones.find((o) => o.stock > 0) || opciones[0])
    }
  }

  function handleSeleccionarTalle(varianteId) {
    const encontrada = variantesDelColor.find((v) => String(v.id) === String(varianteId))
    if (encontrada) setVarianteElegida(encontrada)
  }

  function handleAgregar() {
    agregarAlCarrito(
      {
        ...producto,
        variante_id: varianteElegida?.id,
        color: varianteElegida?.color,
        talle: varianteElegida?.talle,
        imagen_url: varianteElegida?.imagen_url,
      },
      cantidad
    )
    // META PIXEL: producto agregado al carrito
    if (typeof window.fbq === 'function') {
      window.fbq('track', 'AddToCart', {
        contents: [{ id: String(producto.id), quantity: cantidad, item_price: Number(producto.precio) }],
        content_ids: [String(producto.id)],
        content_type: 'product',
        content_name: producto.nombre,
        value: Number(producto.precio) * cantidad,
        currency: 'ARS',
      })
    }
    abrirPanel()
  }

  const sinStock = !varianteElegida || varianteElegida.stock === 0
  const pocasUnidades =
    varianteElegida && varianteElegida.stock > 0 && varianteElegida.stock <= STOCK_BAJO

  const destacados = Array.isArray(ficha?.destacados) ? ficha.destacados : []
  const detalles = Array.isArray(ficha?.detalles) ? ficha.detalles : []
  const modelo = ficha?.modelo && typeof ficha.modelo === 'object' ? ficha.modelo : null

  return (
    <main className="min-h-screen bg-[#FAF6F0] pb-28">
      <div className="mx-auto max-w-6xl px-5 py-6 md:px-8 md:py-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-sm font-medium text-[#2F6B63] hover:text-[#28584F]">
            ← Volver al catálogo
          </Link>
          <CarritoIcono />
        </div>

        <div className="mt-6 flex flex-col gap-8 md:flex-row md:items-start md:gap-10">
          {/* GALERÍA: grilla de fotos grandes (en el celular se desliza de costado) */}
          <div className="w-full md:w-[56%]">
            {imagenesGaleria.length > 0 ? (
              <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto md:grid md:grid-cols-2 md:overflow-visible">
                {imagenesGaleria.map((imgUrl, idx) => (
                  <button
                    type="button"
                    key={`${varianteElegida?.id}-${idx}`}
                    onClick={() => {
                      setFotoIndex(idx)
                      setModalAbierto(true)
                    }}
                    className="aspect-[4/5] w-[85%] shrink-0 snap-center overflow-hidden rounded-xl border border-[#E4DCCF] bg-white md:w-auto"
                    title="Hacé clic para ampliar"
                  >
                    <img
                      src={imgUrl}
                      alt={`${producto.nombre} - vista ${idx + 1}`}
                      loading={idx < 2 ? 'eager' : 'lazy'}
                      className="h-full w-full cursor-zoom-in object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="aspect-[4/5] w-full rounded-xl bg-[#F3EEE6]" />
            )}
          </div>

          {/* INFORMACIÓN Y COMPRA (queda fija mientras se recorren las fotos) */}
          <div className="w-full md:sticky md:top-6 md:w-[44%] md:self-start">
            <h1 className="font-serif text-3xl leading-tight text-[#2E2A26]">{producto.nombre}</h1>

            <p className="mt-3 text-3xl font-semibold text-[#2E2A26]">
              ${Number(producto.precio).toLocaleString('es-AR')}
            </p>

            {ficha?.intro && (
              <p className="mt-4 text-[15px] leading-relaxed text-[#5C564C]">{ficha.intro}</p>
            )}

            {destacados.length > 0 && (
              <ul className="mt-4 grid gap-x-6 gap-y-2 text-[15px] text-[#2E2A26] sm:grid-cols-2">
                {destacados.map((d, i) => (
                  <li key={i}>
                    <span className="mr-1 text-[#2F6B63]">✓</span>
                    <strong>{Array.isArray(d) ? d[0] : d}</strong>
                    {Array.isArray(d) && d[1] ? ` ${d[1]}` : ''}
                  </li>
                ))}
              </ul>
            )}

            {(ficha?.composicion || ficha?.cuidado) && (
              <div className="mt-5 rounded-md border-l-4 border-[#2E2A26] bg-[#F3EEE6] px-4 py-3 text-sm leading-relaxed text-[#2E2A26]">
                {ficha.composicion && (
                  <p>
                    <strong>Composición:</strong> {ficha.composicion}
                  </p>
                )}
                {ficha.cuidado && (
                  <p className="mt-1">
                    <strong>Cuidado:</strong> {ficha.cuidado}
                  </p>
                )}
              </div>
            )}

            {/* Color: muestras */}
            {coloresUnicos.length > 0 && (
              <div className="mt-6">
                <p className="mb-2 text-sm font-medium text-[#2E2A26]">
                  Color: <span className="font-normal text-[#8A8378]">{colorSeleccionado}</span>
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {coloresUnicos.map((color) => {
                    const activo = color === colorSeleccionado
                    return (
                      <button
                        type="button"
                        key={color}
                        onClick={() => handleSeleccionarColor(color)}
                        title={color}
                        aria-label={`Color ${color}`}
                        aria-pressed={activo}
                        className={`h-9 w-9 rounded-full border transition ${
                          activo
                            ? 'border-[#2F6B63] ring-2 ring-[#2F6B63] ring-offset-2 ring-offset-[#FAF6F0]'
                            : 'border-[#CFC7B8] hover:border-[#2F6B63]'
                        }`}
                        style={{ backgroundColor: hexDelColor(color) }}
                      />
                    )
                  })}
                </div>
              </div>
            )}

            {/* Talle: botones */}
            {variantesDelColor.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-sm font-medium text-[#2E2A26]">
                  Talle: <span className="font-normal text-[#8A8378]">{varianteElegida?.talle}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {variantesDelColor.map((v) => {
                    const activo = varianteElegida?.id === v.id
                    const agotado = v.stock === 0
                    return (
                      <button
                        type="button"
                        key={v.id}
                        onClick={() => handleSeleccionarTalle(v.id)}
                        disabled={agotado}
                        aria-pressed={activo}
                        title={agotado ? 'Sin stock' : `Talle ${v.talle}`}
                        className={`min-w-[3rem] rounded-md border px-3 py-2.5 text-sm font-medium transition ${
                          activo
                            ? 'border-[#2E2A26] bg-[#2E2A26] text-white'
                            : agotado
                              ? 'cursor-not-allowed border-[#E4DCCF] bg-transparent text-[#B9B1A3] line-through'
                              : 'border-[#CFC7B8] bg-white text-[#2E2A26] hover:border-[#2E2A26]'
                        }`}
                      >
                        {v.talle}
                      </button>
                    )
                  })}
                </div>
                <Link
                  href="/guia-de-talles#mujer"
                  className="mt-2 inline-block text-xs font-medium text-[#2F6B63] underline hover:text-[#28584F]"
                >
                  ¿Cómo elegir mi talle?
                </Link>
              </div>
            )}

            {/* Datos de la modelo */}
            {modelo && (modelo.talle || modelo.altura || modelo.peso) && (
              <p className="mt-4 text-sm text-[#5C564C]">
                La modelo usa talle <strong className="text-[#2E2A26]">{modelo.talle}</strong>
                {modelo.altura ? <> · Altura: <strong className="text-[#2E2A26]">{modelo.altura}</strong></> : null}
                {modelo.peso ? <> · Peso: <strong className="text-[#2E2A26]">{modelo.peso}</strong></> : null}
              </p>
            )}

            {/* Cantidad */}
            {!sinStock && (
              <div className="mt-5">
                <p className="mb-2 text-sm font-medium text-[#2E2A26]">Cantidad</p>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                    disabled={cantidad <= 1}
                    className="h-10 w-10 rounded-l-lg border border-[#E4DCCF] bg-white text-lg text-[#2E2A26] disabled:text-[#CFC7B8]"
                  >
                    −
                  </button>
                  <div className="flex h-10 w-12 items-center justify-center border-y border-[#E4DCCF] bg-white text-sm font-semibold">
                    {cantidad}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCantidad((c) => Math.min(varianteElegida.stock, c + 1))}
                    disabled={cantidad >= varianteElegida.stock}
                    className="h-10 w-10 rounded-r-lg border border-[#E4DCCF] bg-white text-lg text-[#2E2A26] disabled:text-[#CFC7B8]"
                  >
                    +
                  </button>
                </div>
                {pocasUnidades && (
                  <p className="mt-2 text-sm font-medium text-[#B4472F]">
                    ¡Últimas unidades! Quedan {varianteElegida.stock} en este talle.
                  </p>
                )}
              </div>
            )}

            {/* Botón de Agregar al Carrito */}
            <button
              ref={botonRef}
              type="button"
              onClick={handleAgregar}
              disabled={sinStock}
              className="mt-6 w-full rounded-full bg-[#2F6B63] py-3.5 text-sm font-semibold text-white transition hover:bg-[#28584F] disabled:bg-[#E4DCCF] disabled:text-[#8A8378]"
            >
              {varianteElegida?.stock === 0 ? 'Sin stock disponible' : 'Agregar al carrito'}
            </button>

            {/* Costo de envío a la vista, antes de llegar al checkout */}
            <CalculadorEnvio precio={producto.precio} cantidad={cantidad} />

            <div className="mt-5">
              <BloqueConfianza compacto />
            </div>

            {/* Detalles en tabla */}
            {detalles.length > 0 && (
              <div className="mt-6 overflow-hidden rounded-lg border border-[#E4DCCF] bg-white">
                <table className="w-full text-sm">
                  <tbody>
                    {detalles.map((fila, i) => (
                      <tr key={i} className="border-b border-[#E4DCCF] last:border-b-0">
                        <th className="w-1/3 bg-[#FAF6F0] px-3 py-2.5 text-left font-semibold text-[#2E2A26]">
                          {fila[0]}
                        </th>
                        <td className="px-3 py-2.5 text-[#5C564C]">{fila[1]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Secciones desplegables */}
            <div className="mt-6 border-t border-[#E4DCCF]">
              {producto.descripcion && (
                <details className="group border-b border-[#E4DCCF] py-4" open={!ficha}>
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-[#2E2A26]">
                    Descripción completa
                    <span className="text-xl text-[#8A8378] group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-[#5C564C]">
                    {producto.descripcion}
                  </p>
                </details>
              )}

              <details className="group border-b border-[#E4DCCF] py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-[#2E2A26]">
                  Envíos y cambios
                  <span className="text-xl text-[#8A8378] group-open:rotate-45">+</span>
                </summary>
                <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-[#5C564C]">
                  
                  <p>
                    <Link href="/politica-de-cambios" className="font-medium text-[#2F6B63] underline">
                      Ver política de cambios
                    </Link>
                  </p>
                </div>
              </details>

              <details className="group border-b border-[#E4DCCF] py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-[#2E2A26]">
                  Tabla de talles
                  <span className="text-xl text-[#8A8378] group-open:rotate-45">+</span>
                </summary>
                <div className="mt-3 text-[15px] leading-relaxed text-[#5C564C]">
                  
                  <Link
                    href="/guia-de-talles#mujer"
                    className="mt-2 inline-block font-medium text-[#2F6B63] underline"
                  >
                    Abrir la guía de talles
                  </Link>
                </div>
              </details>
            </div>
          </div>
        </div>
      </div>

      {/* BARRA FIJA DE COMPRA */}
      {barraVisible && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E4DCCF] bg-white/95 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 pr-20 md:gap-5 md:px-8 md:pr-24">
            {imagenesGaleria[0] && (
              <img src={imagenesGaleria[0]} alt="" className="hidden h-12 w-12 rounded-md object-cover sm:block" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#2E2A26]">{producto.nombre}</p>
              <p className="text-sm text-[#2E2A26]">${Number(producto.precio).toLocaleString('es-AR')}</p>
            </div>
            <select
              value={varianteElegida?.id || ''}
              onChange={(e) => handleSeleccionarTalle(e.target.value)}
              aria-label="Talle"
              className="rounded-full border border-[#CFC7B8] bg-white px-3 py-2 text-sm text-[#2E2A26]"
            >
              {variantesDelColor.map((v) => (
                <option key={v.id} value={v.id} disabled={v.stock === 0}>
                  {v.talle}
                  {v.stock === 0 ? ' (sin stock)' : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAgregar}
              disabled={sinStock}
              className="rounded-full bg-[#2F6B63] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#28584F] disabled:bg-[#E4DCCF] disabled:text-[#8A8378]"
            >
              Agregar
            </button>
          </div>
        </div>
      )}

      {/* VISOR DE FOTO EN PANTALLA COMPLETA */}
      {modalAbierto && imagenesGaleria.length > 0 && (
        <div
          onClick={() => setModalAbierto(false)}
          style={{ zIndex: 2000 }}
          className="fixed inset-0 flex cursor-zoom-out items-center justify-center bg-[#2E2A26]/85 p-5"
        >
          <button
            type="button"
            onClick={() => setModalAbierto(false)}
            className="absolute right-6 top-5 text-3xl font-bold text-white"
            aria-label="Cerrar"
          >
            ✕
          </button>

          {imagenesGaleria.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setFotoIndex((p) => (p === 0 ? imagenesGaleria.length - 1 : p - 1))
                }}
                className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl"
                aria-label="Foto anterior"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setFotoIndex((p) => (p === imagenesGaleria.length - 1 ? 0 : p + 1))
                }}
                className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl"
                aria-label="Foto siguiente"
              >
                ›
              </button>
            </>
          )}

          <img
            src={imagenesGaleria[fotoIndex]}
            alt={producto.nombre}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl"
          />
        </div>
      )}
    </main>
  )
}
