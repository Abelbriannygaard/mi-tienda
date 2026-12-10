// Color de cada muestra (círculo) en la ficha del producto.
// La clave se escribe en minúsculas y SIN tildes. Si agregás un color nuevo, sumalo acá.
const COLORES = {
  'azul marino': '#1F2A44',
  'azul francia': '#2152A8',
  blanco: '#FFFFFF',
  bordo: '#6D1A2B',
  celeste: '#7FB2E5',
  'celeste bebe': '#BFE0F5',
  fucsia: '#D6247F',
  'gris topo': '#8A817C',
  lila: '#C3A6E0',
  negro: '#111111',
  petroleo: '#1F5F6B',
  rojo: '#C62828',
  'rosa bebe': '#F8D1DC',
  turquesa: '#1FB5B0',
  'verde ingles': '#1F4D2B',
  'verde militar': '#4B5320',
}

export function claveColor(nombre) {
  return String(nombre || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
}

export function hexDelColor(nombre) {
  return COLORES[claveColor(nombre)] || '#CFC7B8'
}
