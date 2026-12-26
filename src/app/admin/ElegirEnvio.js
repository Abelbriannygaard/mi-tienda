'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const boton = { padding: '8px 14px', fontSize: '13px', border: 'none', borderRadius: '6px', background: '#009ee3', color: '#fff', cursor: 'pointer' }

export default function ElegirEnvio({ pedido }) {
  const router = useRouter()
  const [opciones, setOpciones] = useState([])
  const [opcion, setOpcion] = useState(null)
  const [sucursal, setSucursal] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState('')

  if (pedido.estado_envio === 'etiqueta_generada' || !pedido.direccion) return null

  async function pedir(url, body) {
    setOcupado(true)
    setMensaje('')
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No se pudo completar')
      return data
    } catch (e) {
      setMensaje(e.message)
    } finally {
      setOcupado(false)
    }
  }

  async function cotizar() {
    const items = (pedido.items || []).filter((i) => !(i.precio < 0) && !i.nombre?.toLowerCase().startsWith('envío'))
    const data = await pedir('/api/envios/cotizar', { postalCode: pedido.direccion.codigoPostal, items })
    if (data) {
      setOpciones(data.rates)
      setOpcion(null)
    }
  }

  async function guardar() {
    const data = await pedir('/api/admin/pedidos-elegir-envio', {
      pedidoId: pedido.id,
      carrier: opcion.carrierSlug,
      serviceCode: opcion.serviceCode,
      branchCode: sucursal || null,
    })
    if (data) {
      setOpciones([])
      setMensaje(`Guardado: ${opcion.carrier} - ${opcion.service}. Ya podés generar la etiqueta.`)
      router.refresh()
    }
  }

  const faltaSucursal = opcion?.branches?.length > 0 && !sucursal

  return (
    <div style={{ marginTop: '10px', fontSize: '13px' }}>
      {pedido.envio_carrier && <p style={{ margin: '0 0 6px' }}>Envío actual: <b>{pedido.envio_carrier}</b> ({pedido.envio_service_code})</p>}
      <button onClick={cotizar} disabled={ocupado} style={boton}>{ocupado ? 'Esperá...' : '🚚 Cotizar y elegir envío'}</button>

      {opciones.map((o) => (
        <label key={o.id} style={{ display: 'block', marginTop: '6px' }}>
          <input type="radio" name={`envio-${pedido.id}`} checked={opcion?.id === o.id} onChange={() => { setOpcion(o); setSucursal('') }} />{' '}
          {o.carrier} - {o.service}: <b>${o.price}</b>
        </label>
      ))}

      {opcion?.branches?.length > 0 && (
        <select value={sucursal} onChange={(e) => setSucursal(e.target.value)} style={{ marginTop: '6px', maxWidth: '100%' }}>
          <option value="">Elegí una sucursal</option>
          {opcion.branches.map((b) => <option key={b.branchCode} value={b.branchCode}>{b.direccion}</option>)}
        </select>
      )}

      {opcion && (
        <div style={{ marginTop: '8px' }}>
          <button onClick={guardar} disabled={ocupado || faltaSucursal} style={{ ...boton, background: '#15803d', opacity: faltaSucursal ? 0.5 : 1 }}>Usar este envío</button>
        </div>
      )}
      {mensaje && <p role="status">{mensaje}</p>}
    </div>
  )
}
