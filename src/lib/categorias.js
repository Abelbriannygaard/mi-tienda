// DESTINO: src/lib/categorias.js  (archivo NUEVO)
// Categorías de la tienda. Los banners van en public/banners/
export const CATEGORIAS = [
  { id: 0, slug: 'ambos', titulo: 'Ambos', banner: '/banners/ambos.jpg', etiqueta: 'Ver ambos' },
  { id: 1, slug: 'chaquetas', titulo: 'Chaquetas', banner: '/banners/chaquetas.jpg', etiqueta: 'Ver chaquetas' },
  { id: 2, slug: 'pantalones', titulo: 'Pantalones', banner: '/banners/pantalones.jpg', etiqueta: 'Ver pantalones' },
]

// Se mira cómo EMPIEZA el nombre, para que "Ambo ... Pantalon con Puños" no caiga en pantalones.
export function grupo(nombre = '') {
  const n = nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()

  if (n.startsWith('ambo')) return 0
  if (n.startsWith('chaqueta')) return 1
  if (n.startsWith('pantalon')) return 2
  return 3
}
