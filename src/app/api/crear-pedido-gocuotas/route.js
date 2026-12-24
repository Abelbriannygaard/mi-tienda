import { conPreciosReales } from '@/lib/preciosReales'
import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { calcularCostoEnvio } from '@/lib/configEnvioGratis'
import { nombreLineaCupon } from '@/lib/configCupones'
import {
  validarCuponParaPedido,
  usarCupon,
  devolverUsoCupon,
  usuarioDesdeRequest,
  reservarUsoCuenta,
  liberarUsoCuenta,
  vincularUsoConPedido,
  MENSAJE_LOGIN,
  MENSAJE_YA_USADO,
} from '@/lib/cupones'
import {
  SITIO,
  gocuotasConfigurado,
  firmarReferencia,
  crearCheckoutGoCuotas,
} from '@/lib/gocuotas'
import { cancelarPedidoGoCuotas } from '@/lib/confirmarPagoGoCuotas'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function verificarRecaptcha(token) {
  if (!token) return false

  try {
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${token}`,
    })

    const data = await res.json()
    return data.success && data.score >= 0.5 && data.action === 'checkout'
  } catch (error) {
    console.error('Error al verificar reCAPTCHA:', error)
    return false
  }
}

// Go Cuotas pide el celular como número: código de área + número, sin 0, sin 15 y sin +54.
// Devuelve el número (10 dígitos) o null si no se puede interpretar.
function normalizarCelular(texto) {
  let d = String(texto || '').replace(/\D/g, '')
  if (d.startsWith('54')) d = d.slice(2)
  if (d.startsWith('9') && d.length === 11) d = d.slice(1)
  if (d.startsWith('0')) d = d.slice(1)
  // "11 15 1234 5678": se saca el 15 que viene después del código de área (2 a 4 dígitos)
  if (d.length === 12) {
    for (const largo of [2, 3, 4]) {
      if (d.slice(largo, largo + 2) === '15') {
        d = d.slice(0, largo) + d.slice(largo + 2)
        break
      }
    }
  }
  return d.length === 10 ? Number(d) : null
}

export async function POST(request) {
  if (!gocuotasConfigurado()) {
    return NextResponse.json({ error: 'Go Cuotas todavía no está disponible. Elegí otro medio de pago.' }, { status: 503 })
  }

  // Si el pedido no se llega a guardar, se devuelven los usos que se habían reservado
  let cuponReservado = null
  let usoCuentaReservado = null // { userId, codigo }

  async function deshacerReservas() {
    if (cuponReservado) {
      await devolverUsoCupon(cuponReservado)
      cuponReservado = null
    }
    if (usoCuentaReservado) {
      await liberarUsoCuenta(usoCuentaReservado.userId, usoCuentaReservado.codigo)
      usoCuentaReservado = null
    }
  }

  try {
    let { items, zonaEnvio, datosCliente, recaptchaToken, cuponCodigo } = await request.json()
    items = await conPreciosReales(items)

    const recaptchaValido = await verificarRecaptcha(recaptchaToken)
    if (!recaptchaValido) {
      return NextResponse.json(
        { error: 'No pudimos verificar que sos una persona real. Recargá la página e intentá de nuevo.' },
        { status: 400 }
      )
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Tu carrito está vacío' }, { status: 400 })
    }
    if (!zonaEnvio) {
      return NextResponse.json({ error: 'Elegí una zona de envío' }, { status: 400 })
    }
    if (!datosCliente?.nombre || !datosCliente?.email) {
      return NextResponse.json({ error: 'Faltan tus datos de contacto' }, { status: 400 })
    }

    const celular = normalizarCelular(datosCliente.telefono)
    if (!celular) {
      return NextResponse.json(
        {
          error:
            'Para pagar con Go Cuotas necesitamos tu celular con código de área y sin 0 ni 15 (por ejemplo, 1123456789).',
        },
        { status: 400 }
      )
    }

    const itemsPedido = items.map((item) => {
      const cantidad = Math.max(1, parseInt(item.cantidad, 10) || 1)
      const precio = Math.max(0, Number(item.precio) || 0)
      const detalles = [item.color, item.talle ? `Talle ${item.talle}` : null].filter(Boolean).join(' - ')

      return {
        nombre: detalles ? `${item.nombre} (${detalles})` : item.nombre,
        cantidad,
        precio,
        imagen_url: item.imagen_url || null,
      }
    })

    const subtotal = itemsPedido.reduce((acc, item) => acc + item.precio * item.cantidad, 0)

    // Cupón: igual que con Mercado Pago. Con Go Cuotas no hay descuento por transferencia.
    let cupon = null
    let descuentoCupon = 0

    if (cuponCodigo) {
      const usuario = await usuarioDesdeRequest(request)
      if (!usuario) {
        return NextResponse.json(
          { error: MENSAJE_LOGIN, cupon_invalido: true, login_requerido: true },
          { status: 401 }
        )
      }

      const validacion = await validarCuponParaPedido(cuponCodigo, subtotal, usuario.id)
      if (!validacion.ok) {
        return NextResponse.json({ error: validacion.error, cupon_invalido: true }, { status: 400 })
      }
      if (validacion.descuento >= subtotal) {
        return NextResponse.json(
          { error: 'Este cupón cubre todo el pedido y no se puede usar con Go Cuotas. Escribinos y lo resolvemos.', cupon_invalido: true },
          { status: 400 }
        )
      }

      const reservado = await usarCupon(validacion.cupon.codigo)
      if (!reservado) {
        return NextResponse.json(
          { error: 'El cupón no es válido o ya no está disponible.', cupon_invalido: true },
          { status: 400 }
        )
      }
      cuponReservado = validacion.cupon.codigo

      const uso = await reservarUsoCuenta(usuario.id, validacion.cupon.codigo)
      if (uso !== 'ok') {
        await deshacerReservas()
        return NextResponse.json(
          {
            error: uso === 'ya_usado' ? MENSAJE_YA_USADO : 'No pudimos verificar el cupón. Probá de nuevo.',
            cupon_invalido: true,
          },
          { status: 400 }
        )
      }
      usoCuentaReservado = { userId: usuario.id, codigo: validacion.cupon.codigo }

      cupon = validacion.cupon
      descuentoCupon = validacion.descuento
    }

    const subtotalConCupon = subtotal - descuentoCupon
    const costoEnvio = calcularCostoEnvio(subtotalConCupon, zonaEnvio)
    const total = subtotalConCupon + costoEnvio

    if (descuentoCupon > 0) {
      itemsPedido.push({
        nombre: nombreLineaCupon(cupon),
        cantidad: 1,
        precio: -descuentoCupon,
        imagen_url: null,
      })
    }

    const direccion = datosCliente.calle
      ? {
          calle: datosCliente.calle,
          numero: datosCliente.numero,
          pisoDepto: datosCliente.pisoDepto || null,
          ciudad: datosCliente.ciudad,
          codigoPostal: datosCliente.codigoPostal || null,
        }
      : null

    // Referencia propia que arranca con GC-: es la que viaja a Go Cuotas y vuelve en los avisos
    const referencia =
      'GC-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase()

    const { data: pedido, error: errorInsert } = await supabaseAdmin
      .from('pedidos')
      .insert({
        mercadopago_payment_id: referencia,
        estado: 'pending',
        metodo_pago: 'gocuotas',
        descuento: 0,
        cupon_codigo: cupon ? cupon.codigo : null,
        descuento_cupon: descuentoCupon,
        total,
        items: itemsPedido,
        comprador_email: datosCliente.email || null,
        cliente_nombre: datosCliente.nombre || null,
        cliente_dni: datosCliente.dni || null,
        cliente_telefono: datosCliente.telefono || null,
        direccion,
        zona_envio: zonaEnvio.nombre || null,
        costo_envio: costoEnvio,
        envio_carrier: zonaEnvio.envioCarrier || zonaEnvio.envio_carrier || null,
        envio_service_code: zonaEnvio.envioServiceCode || zonaEnvio.envio_service_code || null,
        envio_branch_code: zonaEnvio.envioBranchCode || zonaEnvio.envio_branch_code || null,
        notas: datosCliente.notas || null,
      })
      .select('id')
      .single()

    if (errorInsert) {
      console.error('Error al guardar el pedido de Go Cuotas:', errorInsert)
      await deshacerReservas()
      return NextResponse.json({ error: 'No se pudo guardar el pedido. Probá de nuevo.' }, { status: 500 })
    }

    // El pedido ya está guardado: el cupón queda atado a él (si el pago falla, se libera al cancelar)
    if (usoCuentaReservado) {
      await vincularUsoConPedido(usoCuentaReservado.userId, usoCuentaReservado.codigo, pedido.id)
    }
    cuponReservado = null
    usoCuentaReservado = null

    // Se crea el cobro en Go Cuotas
    const firma = firmarReferencia(referencia)
    const consulta = `ref=${encodeURIComponent(referencia)}&t=${firma}`

    let urlPago
    try {
      urlPago = await crearCheckoutGoCuotas({
        montoEnCentavos: Math.round(total * 100),
        email: datosCliente.email,
        referencia,
        telefono: celular,
        urlExito: `${SITIO}/pago-gocuotas?estado=exito&${consulta}`,
        urlFallo: `${SITIO}/pago-gocuotas?estado=fallo&${consulta}`,
        urlAviso: `${SITIO}/api/webhook-gocuotas?${consulta}`,
      })
    } catch (error) {
      console.error('No se pudo crear el cobro en Go Cuotas:', error?.message)
      await cancelarPedidoGoCuotas(referencia)
      return NextResponse.json(
        { error: 'No pudimos iniciar el pago con Go Cuotas. Probá de nuevo o elegí otro medio de pago.' },
        { status: 502 }
      )
    }

    return NextResponse.json({ pedido_id: pedido.id, referencia, total, url_pago: urlPago })
  } catch (error) {
    console.error('Error al crear pedido de Go Cuotas:', error)
    await deshacerReservas()
    return NextResponse.json({ error: 'Error al crear el pedido' }, { status: 500 })
  }
}
