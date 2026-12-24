// SOLO servidor: reemplaza el precio que manda el navegador por el de la base.
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function conPreciosReales(items) {
  if (!Array.isArray(items) || items.length === 0) return items

  const ids = [...new Set(items.map((i) => i.id))]
  const { data, error } = await supabaseAdmin.from('productos').select('id, precio').in('id', ids)
  if (error) throw error

  const precios = new Map(data.map((p) => [String(p.id), Number(p.precio)]))

  return items.map((item) => {
    const precio = precios.get(String(item.id))
    if (!(precio > 0)) throw new Error('Producto sin precio: ' + item.id)
    return { ...item, precio, cantidad: Math.max(1, parseInt(item.cantidad, 10) || 1) }
  })
}