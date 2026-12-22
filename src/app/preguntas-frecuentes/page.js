import Link from 'next/link'

export const metadata = { title: 'Preguntas frecuentes' }

const FAQ = [
  ['¿Cómo elijo mi talle?', 'Mirá las medidas en la guía de talles y comparalas con una prenda que te quede bien.', '/guia-de-talles'],
  ['¿Puedo cambiar una prenda?', 'Revisá las condiciones y plazos en la política de cambios.', '/politica-de-cambios'],
  ['¿Hacen envíos a todo el país?', 'Sí, enviamos a todo el país.'],
  ['¿Cómo puedo pagar?', 'Con Mercado Pago o por transferencia.'],
  ['¿Tengo otra duda?', 'Escribinos y te ayudamos.', '/contacto'],
]

export default function Preguntas() {
  return (
    <main className="mx-auto max-w-[760px] px-6 py-10">
      <h1 className="mb-6 font-serif text-3xl">Preguntas frecuentes</h1>
      {FAQ.map(([p, r, link]) => (
        <details key={p} className="border-b py-4">
          <summary className="cursor-pointer font-semibold">{p}</summary>
          <p className="mt-2">{r} {link && <Link href={link} className="underline">Ver más</Link>}</p>
        </details>
      ))}
    </main>
  )
}
