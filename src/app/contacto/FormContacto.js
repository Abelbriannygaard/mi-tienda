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
  const campo = 'w-full rounded border p-3'
  return (
    <form onSubmit={enviar} className="flex flex-col gap-3">
      <input name="nombre" required maxLength={80} placeholder="Nombre" className={campo} />
      <input name="email" type="email" required maxLength={120} placeholder="Email" className={campo} />
      <textarea name="mensaje" required maxLength={2000} rows={5} placeholder="Mensaje" className={campo} />
      <input name="web" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: 'none' }} />
      <button disabled={estado === 'Enviando…'} className="rounded bg-black p-3 font-semibold text-white">Enviar mensaje</button>
      <p role="status">{estado}</p>
    </form>
  )
}
