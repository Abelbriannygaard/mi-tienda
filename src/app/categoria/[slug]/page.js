// DESTINO: src/app/categoria/[slug]/page.js  (archivo NUEVO)
// Creá la carpeta "categoria" y adentro otra carpeta llamada exactamente [slug] (con los corchetes).
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import ProductoCard from '../../ProductoCard'
import { CATEGORIAS, grupo } from '@/lib/categorias'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  const { slug } = await params
  const cat = CATEGORIAS.find((c) => c.slug === slug)
  return { title: cat ? cat.titulo : 'Categoría' }
}

export default async function Categoria({ params }) {
  const { slug } = await params
  const cat = CATEGORIAS.find((c) => c.slug === slug)
  if (!cat) notFound()

  const { data } = await supabase
    .from('productos')
    .select('*')
    .eq('visible', true)
    .order('id', { ascending: true })

  const lista = (data || []).filter((p) => grupo(p.nombre) === cat.id)

  return (
    <main className="min-h-screen bg-[#FAF6F0] px-6 py-8 md:px-10">
      <div className="mx-auto max-w-[1200px]">
        <Link href="/" className="text-sm font-medium text-[#2F6B63] hover:underline">
          ← Volver al inicio
        </Link>

        <h1 className="mt-4 font-serif text-3xl text-[#2E2A26] md:text-4xl">{cat.titulo}</h1>

        <nav aria-label="Categorías" className="mt-4 flex flex-wrap gap-2">
          {CATEGORIAS.map((c) => (
            <Link
              key={c.slug}
              href={`/categoria/${c.slug}`}
              className={`rounded-full border px-4 py-1.5 text-sm ${
                c.slug === cat.slug
                  ? 'border-[#2F6B63] bg-[#2F6B63] text-white'
                  : 'border-[#E4DCCF] bg-white text-[#2E2A26] hover:border-[#2F6B63]'
              }`}
            >
              {c.titulo}
            </Link>
          ))}
        </nav>

        <Image
          src={cat.banner}
          alt={cat.titulo}
          width={1672}
          height={941}
          sizes="(min-width: 768px) 90vw, 100vw"
          className="my-6 block h-auto w-full rounded-xl"
        />

        {lista.length === 0 ? (
          <p className="py-10 text-[#8A8378]">Por ahora no hay productos en esta categoría.</p>
        ) : (
          <div className="flex flex-wrap gap-6">
            {lista.map((producto) => (
              <ProductoCard key={producto.id} producto={producto} />
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
