/** Folder gambar Arctron. Bengkel nganggo /public/assets/arctron/, Vite/produksi nganggo /assets/arctron/. */
const inWorkshop = typeof window !== 'undefined' && (window.location.pathname.includes('/hud-preview/') || window.ARCADE_BASE === '/public')
export const ART = inWorkshop ? '/public/assets/arctron/' : '/assets/arctron/'
