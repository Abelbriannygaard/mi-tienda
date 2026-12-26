import Link from 'next/link'
import { DESCUENTO_TRANSFERENCIA, WHATSAPP_NEGOCIO } from '@/lib/configTransferencia'

export const metadata = { title: '¿Cómo comprar?' }

const pagos = [
  [`Transferencia: ${Math.round(DESCUENTO_TRANSFERENCIA * 100)}% OFF`, 'El descuento se aplica sobre los productos.'],
  ['Mercado Pago', 'Pagá online de forma segura.'],
  process.env.NEXT_PUBLIC_GOCUOTAS_ACTIVO === 'true' && ['Go Cuotas', '3 y 6 cuotas sin interés, solo con tarjeta de débito.'],
  process.env.NEXT_PUBLIC_UALABIS_ACTIVO === 'true' && ['Tarjeta de crédito o débito', 'Pagá con tu tarjeta.'],
].filter(Boolean)

const pasos = [
  ['👕', 'Elegí tu modelo', 'Recorré la tienda y elegí el diseño y el color que más te guste.'],
  ['📏', 'Encontrá tu talle', <>Compará tus medidas en la <Link href="/guia-de-talles" className="underline">guía de talles</Link>.</>],
  ['🛒', 'Sumalo al carrito', <>Tocá <b>Agregar al carrito</b>, abrilo y finalizá la compra.</>],
  ['📝', 'Completá tus datos', 'Dejanos tus datos de contacto y elegí cómo querés recibir el pedido.'],
  ['💳', 'Elegí cómo pagar', (
    <span className="mt-2 flex flex-col gap-2">
      {pagos.map(([nombre, detalle], i) => (
        <span key={nombre} className={`block rounded-lg border p-3 ${i === 0 ? 'border-[#2F6B63] bg-[#eef5f3]' : 'border-gray-200'}`}>
          <b className="block text-[#171717]">{nombre}</b>{detalle}
        </span>
      ))}
    </span>
  )],
]

export default function ComoComprar() {
  return (
    <main className="mx-auto max-w-[720px] px-5 py-12">
      <h1 className="mb-2 text-center font-serif text-3xl md:text-4xl">¿Cómo comprar?</h1>
      <p className="mb-8 text-center text-gray-600">Tu ambo en 5 pasos simples.</p>

      <ol className="flex list-none flex-col gap-4 p-0">
        {pasos.map(([icono, titulo, texto], i) => (
          <li key={titulo} className="flex gap-3 md:gap-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2F6B63] font-bold text-white">{i + 1}</span>
            <div className="flex-1 rounded-xl border border-gray-200 bg-white p-4">
              <h2 className="font-bold text-[#171717]"><span aria-hidden="true">{icono}</span> {titulo}</h2>
              <div className="mt-1 text-sm text-gray-600">{texto}</div>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex gap-3 md:gap-4">
        <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#171717] font-bold text-white">✓</span>
        <div className="flex-1 rounded-xl border border-[#2F6B63] bg-[#eef5f3] p-4">
          <h2 className="font-bold text-[#2F6B63]">¡Listo! Confirmá tu pedido</h2>
          <p className="mt-1 text-sm text-gray-600">Revisá tu compra y tocá el botón para confirmar o continuar al pago. Si elegís transferencia, vas a recibir los datos bancarios para pagar.</p>
        </div>
      </div>

      <div className="mt-8 rounded-xl bg-[#171717] p-6 text-center text-white">
        <p className="mb-4 text-lg font-semibold">¿Tenés dudas antes de comprar?</p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href={`https://wa.me/${WHATSAPP_NEGOCIO}`} target="_blank" rel="noreferrer" style={{ color: '#171717' }} className="rounded-lg bg-white px-5 py-2 font-semibold">Escribinos por WhatsApp</a>
          <Link href="/categoria/ambos" className="rounded-lg border border-white px-5 py-2 font-semibold">Ver ambos</Link>
        </div>
      </div>
    </main>
  )
}
