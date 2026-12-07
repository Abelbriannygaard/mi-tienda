import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'
import QRCode from 'qrcode'

export async function generarFacturaPdf({ pedido, resultado, puntoVenta, tipoComprobante, numeroComprobante, fechaIso }) {
  const pdfDoc = await PDFDocument.create()
  const page = pdfDoc.addPage([595, 842]) // A4
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  const permitidos = new Set(font.getCharacterSet())

  // Reemplaza o quita los símbolos que la fuente no puede dibujar
  const limpiar = (texto) =>
    Array.from(String(texto).normalize('NFC').replace(/\u2212/g, '-').replace(/\s/g, ' '))
      .filter((c) => permitidos.has(c.codePointAt(0)))
      .join('')

  const fecha = fechaIso || new Date().toISOString().slice(0, 10)
  const dni = (pedido.cliente_dni || '').replace(/\D/g, '')
  let y = 800

  const dibujarTexto = (texto, x, tamano = 11, negrita = false) => {
    page.drawText(limpiar(texto), {
      x,
      y,
      size: tamano,
      font: negrita ? fontBold : font,
      color: rgb(0, 0, 0),
    })
  }

  dibujarTexto('Dimedeti Ambos', 40, 18, true)
  y -= 20
  dibujarTexto('FACTURA C', 40, 14, true)
  y -= 20
  dibujarTexto(`Punto de Venta: ${String(puntoVenta).padStart(4, '0')}  Comp. Nro: ${String(numeroComprobante).padStart(8, '0')}`, 40)
  y -= 40

  dibujarTexto(`Fecha: ${fecha.split('-').reverse().join('/')}`, 40)
  y -= 20
  dibujarTexto(`CUIT: ${process.env.AFIP_CUIT}`, 40)
  y -= 20
  dibujarTexto('Condición frente al IVA: Monotributo', 40)
  y -= 40

  dibujarTexto(`Cliente: ${pedido.cliente_nombre || 'Consumidor Final'}`, 40)
  y -= 20
  if (pedido.cliente_dni) {
    dibujarTexto(`DNI: ${pedido.cliente_dni}`, 40)
    y -= 20
  }
  y -= 20

  dibujarTexto('Detalle:', 40, 12, true)
  y -= 20
  for (const item of pedido.items || []) {
    if (item.nombre?.toLowerCase().startsWith('envío')) continue

    // Una línea con precio negativo es un descuento
    const importe = item.precio * item.cantidad
    const linea =
      importe < 0
        ? `${item.nombre} — -$${Math.abs(importe)}`
        : `${item.cantidad} x ${item.nombre} — $${item.precio}`

    dibujarTexto(linea, 50)
    y -= 18
  }
  y -= 20

  dibujarTexto(`TOTAL: $${pedido.total}`, 40, 14, true)
  y -= 50

  dibujarTexto(`CAE: ${resultado.CAE}`, 40)
  y -= 20
  dibujarTexto(`Vencimiento CAE: ${resultado.CAEFchVto}`, 40)
  y -= 60

  // QR fiscal obligatorio (RG 4291)
  const qrPayload = {
    ver: 1,
    fecha,
    cuit: Number(process.env.AFIP_CUIT),
    ptoVta: puntoVenta,
    tipoCmp: tipoComprobante,
    nroCmp: numeroComprobante,
    importe: Number(pedido.total),
    moneda: 'PES',
    ctz: 1,
    tipoDocRec: dni.length >= 7 ? 96 : 99,
    nroDocRec: dni.length >= 7 ? Number(dni) : 0,
    tipoCodAut: 'E',
    codAut: Number(resultado.CAE),
  }

  const qrUrl = `https://www.afip.gob.ar/fe/qr/?p=${Buffer.from(JSON.stringify(qrPayload)).toString('base64')}`
  const qrDataUrl = await QRCode.toDataURL(qrUrl)
  const qrImage = await pdfDoc.embedPng(Buffer.from(qrDataUrl.split(',')[1], 'base64'))

  page.drawImage(qrImage, { x: 40, y: y - 100, width: 100, height: 100 })

  return await pdfDoc.save()
}