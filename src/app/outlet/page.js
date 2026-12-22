import Seleccion from '../Seleccion'
import { OUTLET_IDS } from '@/lib/configSitio'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Outlet' }

export default function Pagina() {
  return <Seleccion titulo="Outlet" ids={OUTLET_IDS} />
}
