import { supabase } from '@/lib/supabase'
import ProductoCard from './ProductoCard'

export default async function Seleccion({ titulo, ids }) {
  const { data } = ids.length
    ? await supabase.from('productos').select('*').eq('visible', true).in('id', ids)
    : { data: [] }
  return (
    <main className="mx-auto min-h-[60vh] max-w-[1200px] px-6 py-8">
      <h1 className="mb-6 font-serif text-3xl">{titulo}</h1>
      {data?.length ? (
        <div className="flex flex-wrap gap-6">{data.map((p) => <ProductoCard key={p.id} producto={p} />)}</div>
      ) : <p>Pronto vas a encontrar productos acá.</p>}
    </main>
  )
}
