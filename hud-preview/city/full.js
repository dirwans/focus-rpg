/* HP: demekan pisanan ngilangake bar browser lan ngunci layar turu (landscape). Browser mung ngolehi saka demekan, lan pindhah kaca mesthi metu saka layar kebak, mula saben kaca njaluk dhewe.
   iPhone ora duwe layar kebak kanggo kaca web: ora ana sing owah ing kono. */
const root = document.documentElement, ask = root.requestFullscreen || root.webkitRequestFullscreen
const on = () => document.fullscreenElement || document.webkitFullscreenElement
if (ask && matchMedia('(pointer:coarse)').matches) {
  const mark = () => root.classList.toggle('can-full', !on())
  let busy = false
  const go = async () => {
    if (on() || busy) return
    busy = true
    try { await ask.call(root, { navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape') } catch { /* ditolak browser: demekan sabanjure nyoba maneh */ }
    busy = false; mark()
  }
  for (const e of ['pointerup', 'click']) window.addEventListener(e, go, true)
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, mark)
  mark()
}
