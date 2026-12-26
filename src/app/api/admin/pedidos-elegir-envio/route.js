import { createClient } from '@supabase/supabase-js'
import { esAdmin } from '@/lib/adminAuth'

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

// Cambia solo con qué empresa se despacha. No toca lo que pagó el cliente.
export async function POST(request) {
  if (!(await esAdmin())) return Response.json({ error: 'No autorizado' }, { status: 401 })

  const { pedidoId, carrier, serviceCode, branchCode } = await request.json()
  if (!pedidoId || !carrier || !serviceCode) return Response.json({ error: 'Faltan datos' }, { status: 400 })

  const { data: pedido } = await supabaseAdmin.from('pedidos').select('estado_envio').eq('id', pedidoId).single()
  if (!pedido) return Response.json({ error: 'Pedido no encontrado' }, { status: 404 })
  if (pedido.estado_envio === 'etiqueta_generada') return Response.json({ error: 'Ya tiene etiqueta generada' }, { status: 400 })

  const { error } = await supabaseAdmin
    .from('pedidos')
    .update({ envio_carrier: carrier, envio_service_code: serviceCode, envio_branch_code: branchCode || null })
    .eq('id', pedidoId)

  if (error) return Response.json({ error: 'No se pudo guardar' }, { status: 500 })
  return Response.json({ ok: true })
}
