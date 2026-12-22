import { Resend } from 'resend'
import { EMAIL_CONTACTO } from '@/lib/configSitio'

export async function POST(req) {
  const f = await req.formData()
  const v = (k, n) => String(f.get(k) || '').trim().slice(0, n)
  if (v('web', 10)) return Response.json({ ok: true }) // trampa anti-bots
  const nombre = v('nombre', 80), email = v('email', 120), mensaje = v('mensaje', 2000)
  if (!nombre || !/^\S+@\S+\.\S+$/.test(email) || !mensaje) {
    return Response.json({ ok: false }, { status: 400 })
  }
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: process.env.EMAIL_FROM,
    to: EMAIL_CONTACTO,
    replyTo: email,
    subject: `Consulta web de ${nombre}`,
    text: `${mensaje}\n\n${nombre} <${email}>`,
  })
  return Response.json({ ok: !error }, { status: error ? 500 : 200 })
}
