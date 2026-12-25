/* NPC toko 3D sing urip: miring madhep menu, ngalih bobot, noleh, lan tangane obah yen omong. Pose on twos (12 gambar/detik), padha karo jagoan. */
import { useEffect, useRef, useState } from 'react'

export default function NpcLive({ npc, city, src, name, mood }) {
  const cv = useRef(null), said = useRef(0), [state, set] = useState(''); useEffect(() => { said.current = performance.now() }, [mood])
  useEffect(() => {
    let id = 0, off = false, last = 0, look = 0, aim = 0; const c = cv.current, still = matchMedia('(prefers-reduced-motion: reduce)').matches, move = (e) => { aim = Math.max(-1, Math.min(1, (e.clientX / innerWidth - 0.35) * 1.6)) }; addEventListener('pointermove', move)
    city.host(npc, true).then((h) => {
      if (off) return; said.current = performance.now(); set('on')
      const f = (ms) => { if (off) return; id = requestAnimationFrame(f); if (ms - last < 80) return; last = ms; const pr = Math.min(1.5, devicePixelRatio || 1), w = Math.round(c.clientWidth * pr), hh = Math.round(c.clientHeight * pr); if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh }
        const t = still ? 0 : ms / 1000, d = (performance.now() - said.current) / 1000, talk = still ? 0 : Math.min(1, d / 0.35) * Math.max(0, Math.min(1, (2.6 - d) / 0.5)), nod = still || d > 0.7 ? 0 : Math.sin(d / 0.7 * Math.PI); look += (aim + 0.35 * Math.sin(t * 0.43) * Math.sin(t * 0.9) - look) * 0.3
        try { city.drawHost(h, c, { t, talk, nod, look }) } catch (e) { console.error(e); off = true; set('flat') } }
      id = requestAnimationFrame(f)
    }).catch((e) => { console.error(e); if (!off) set('flat') })
    return () => { off = true; cancelAnimationFrame(id); removeEventListener('pointermove', move) }
  }, [npc])
  return state === 'flat' ? <img className="ct-npc on" src={src} alt={name} /> : <canvas ref={cv} className={'ct-npc live ' + state} role="img" aria-label={name} />
}
