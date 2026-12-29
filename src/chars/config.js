/* Root folder aset 3D (Arctron + Celestra). Bengkel (port 4177) lan kaca field (window.ARCADE_BASE === '/public') maca /public/assets/;
 * Vite dev lan produksi maca /assets/ — server ngarepake public/assets ing loro rongko. */
const inWorkshop = typeof window !== 'undefined' && (window.location.port === '4177' || window.ARCADE_BASE === '/public')
export const ASSET_BASE = inWorkshop ? '/public/assets/' : '/assets/'