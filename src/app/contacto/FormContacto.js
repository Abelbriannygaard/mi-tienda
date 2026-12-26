'use client'
import { useState } from 'react'

export default function FormContacto() {
  const [estado, setEstado] = useState('')
  async function enviar(e) {
    e.preventDefault()
    const form = e.currentTarget
    setEstado('Enviando…')
    try {
      const res = await fetch('/api/contacto', { method: 'POST', body: new FormData(form) })
      if (!res.ok) throw new Error()
      form.reset()
      setEstado('Mensaje enviado. Te respondemos por email.')
    } catch {
      setEstado('No pudimos enviarlo. Probá de nuevo o escribinos por WhatsApp.')
    }
  }
  const campo = 'mt-1 w-full rounded-2xl border border-gray-300 p-3 font-normal'
  return (
    <form onSubmit={enviar} className="flex flex-col gap-3">
      <label className="font-semibold">Nombre *<input name="nombre" required maxLength={80} className={campo} /></label>
      <label className="font-semibold">Email *<input name="email" type="email" required maxLength={120} className={campo} /></label>
      <label className="font-semibold">Mensaje *<textarea name="mensaje" required maxLength={2000} rows={5} className={campo} /></label>
      <input name="web" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: 'none' }} />
      <button disabled={estado === 'Enviando…'} className="self-start rounded-full px-10 py-3 font-semibold" style={{ background: '#171717', color: '#fff' }}>Enviar mensaje</button>
      <p role="status">{estado}</p>
    </form>
  )
}
