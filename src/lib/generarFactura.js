import { createClient } from '@supabase/supabase-js'
import Afip from '@afipsdk/afip.js'
import { generarFacturaPdf } from './generarFacturaPdf'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const PUNTO_VENTA = 8
const TIPO_COMPROBANTE = 11 // Factura C (Monotributo)

export async function generarFactura(pedido) {
  if (pedido.factura_cae) {
    return { yaExistia: true }
  }

  const afip = new Afip({
    CUIT: Number(process.env.AFIP_CUIT),
    cert: process.env.AFIP_CERT,
    key: process.env.AFIP_KEY,
    access_token: process.env.AFIP_ACCESS_TOKEN,
    production: true,
  })

  const ultimoAutorizado = await afip.ElectronicBilling.getLastVoucher(PUNTO_VENTA, TIPO_COMPROBANTE)
  const proximoNumero = ultimoAutorizado + 1

  const dni = (pedido.cliente_dni || '').replace(/\D/g, '')
  const docTipo = dni.length >= 7 ? 96 : 99
  const docNro = dni.length >= 7 ? Number(dni) : 0

  // Fecha de Argentina (el servidor usa otra zona horaria)
  const fechaIso = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(new Date())
  const total = Number(pedido.total) || 0

  const data = {
    CantReg: 1,
    PtoVta: PUNTO_VENTA,
    CbteTipo: TIPO_COMPROBANTE,
    Concepto: 1,
    DocTipo: docTipo,
    DocNro: docNro,
    CbteDesde: proximoNumero,
    CbteHasta: proximoNumero,
    CbteFch: fechaIso.replace(/-/g, ''),
    ImpTotal: total,
    ImpTotConc: 0,
    ImpNeto: total,
    ImpOpEx: 0,
    ImpTrib: 0,
    ImpIVA: 0,
    MonId: 'PES',
    MonCotiz: 1,
  }

  const resultado = await afip.ElectronicBilling.createVoucher(data)

  // La factura ya está emitida: un error del PDF no debe perder el CAE
  let facturaUrl = null
  try {
    const pdfBytes = await generarFacturaPdf({
      pedido,
      resultado,
      puntoVenta: PUNTO_VENTA,
      tipoComprobante: TIPO_COMPROBANTE,
      numeroComprobante: proximoNumero,
      fechaIso,
    })

    const nombreArchivo = `factura-${PUNTO_VENTA}-${proximoNumero}.pdf`
    const { error } = await supabaseAdmin.storage
      .from('facturas')
      .upload(nombreArchivo, pdfBytes, { contentType: 'application/pdf', upsert: true })
    if (error) throw error

    facturaUrl = supabaseAdmin.storage.from('facturas').getPublicUrl(nombreArchivo).data.publicUrl
  } catch (e) {
    console.error(`Factura ${PUNTO_VENTA}-${proximoNumero} emitida (CAE ${resultado.CAE}) pero falló el PDF:`, e)
  }

  return {
    yaExistia: false,
    cae: resultado.CAE,
    vencimiento: resultado.CAEFchVto,
    numero: `${PUNTO_VENTA}-${proximoNumero}`,
    pdfUrl: facturaUrl,
  }
}