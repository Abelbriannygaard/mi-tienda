export const metadata = { title: '¿Cómo comprar?' }

export default function ComoComprar() {
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '48px 20px', lineHeight: 1.8 }}>
      <h1 style={{ fontSize: 30, fontWeight: 700 }}>¿Cómo comprar?</h1>
      <ol style={{ listStyle: 'decimal', paddingLeft: 20 }}>
        <li>Elegí el producto, el color y el talle.</li>
        <li>Agregalo al carrito.</li>
        <li>Abrí el carrito y finalizá la compra.</li>
        <li>Completá tus datos, elegí el envío y el medio de pago.</li>
      </ol>
      <p>Si tenés dudas, escribinos por WhatsApp.</p>
    </main>
  )
}