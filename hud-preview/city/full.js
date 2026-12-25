/* HP: demekan pisanan ngilangake bar browser lan ngunci layar turu (landscape). Browser mung ngolehi saka demekan, lan pindhah kaca mesthi metu saka layar kebak.
   Mula saka kutha field dibukak ing pigura (iframe) sing ngebaki kaca sing padha: layar kebake lestari, bali menyang kutha uga ing njero pigura kuwi.
   iPhone ora duwe layar kebak kanggo kaca web: ora ana sing owah ing kono. */
const T = (() => { try { return window.top.location.origin === location.origin ? window.top : window } catch { return window } })()
const D = T.document, page = D.documentElement, ask = page.requestFullscreen || page.webkitRequestFullscreen
const on = () => D.fullscreenElement || D.webkitFullscreenElement, touch = matchMedia('(pointer:coarse)').matches
if (ask && touch && !/RisingFantasyApp/.test(navigator.userAgent)) { // APK: jendhelane wis kebak saka Android dhewe
  const mark = () => document.documentElement.classList.toggle('can-full', !on())
  let busy = false
  const go = async () => {
    if (on() || busy) return
    busy = true
    try { await ask.call(page, { navigationUI: 'hide' }) } catch { /* ditolak browser: demekan sabanjure nyoba maneh */ }
    busy = false; mark(); T.screen.orientation?.lock?.('landscape')?.catch?.(() => {})
  }
  for (const e of ['pointerup', 'click']) window.addEventListener(e, go, true)
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, mark)
  mark()
}
/** Pindhah kaca tanpa metu saka layar kebak. clean = mateni kaca iki, ben ora mbuwang tenaga ing mburi pigura. */
export function leave(url, clean) {
  if (window !== T || !on()) { location.href = url; return }
  const f = document.createElement('iframe'); f.src = url; f.allow = 'fullscreen; autoplay'; f.title = 'Arctron'
  f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:99999;background:#0a0d11'
  const old = [...document.querySelectorAll('canvas')]; document.body.append(f); f.onload = () => f.contentWindow?.focus(); clean?.()
  for (const c of old) c.width = c.height = 1 // memori gambar kutha dibalekake
}
