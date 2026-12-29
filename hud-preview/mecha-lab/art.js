/** Folder gambar Arctron. Bengkel port 4177 nganggo /public/assets/arctron/, Vite/produksi nganggo /assets/arctron/. */
const inWorkshop = typeof window !== 'undefined' && (window.location.port === '4177' || window.ARCADE_BASE === '/public')
export const ART = inWorkshop ? '/public/assets/arctron/' : '/assets/arctron/'
