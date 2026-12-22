import Seleccion from '../Seleccion'
import { PROMO_IDS } from '@/lib/configSitio'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Promo' }

export default function Pagina() {
  return <Seleccion titulo="Promo" ids={PROMO_IDS} />
}
