# Laporan Optimasi Loading — focus-rpg

Branch: `perf/loading` — **belum di-push, belum di-deploy, server produksi tidak disentuh.**

## 1. Metode pengukuran

- **Baseline live** (VPS `https://focus.158.220.93.129.nip.io/arctron-combat.html?direct=1&class=warrior&mode=solo` dan `/arctron-city.html`) diukur dengan Chrome DevTools Protocol headless, profil mobile Pixel 8, viewport 915×412 @2.5, throttle Lighthouse mobile (1,6 Mbps turun / 750 kbps naik / RTT 150 ms), CPU ×4, cache mati, audio dibisukan.
- **Before/after lokal** (tabel utama): baseline = build `HEAD` (`dd41a13`) di worktree terpisah, after = working tree `perf/loading`; keduanya dilayani Express yang sama di localhost dengan throttle yang sama. Baseline lokal cocok dengan baseline live (payload kota 2.946,5 vs 2.946,4 KB; tempur 10.590,9 vs 10.590,8 KB).
- **APK tidak bisa diukur cold start di HP fisik**: `adb devices` kosong, tidak ada emulator/HP tersambung di mesin ini. Angka "time to first screen" dan "time to playable" di bawah adalah proksi emulasi mobile headless, bukan HP fisik. APK berhasil di-build (`gradlew assembleDebug`) dan inti web di dalam APK diverifikasi lewat server simulasi core-only (tanpa fallback jaringan untuk file yang dibundel).

Catatan: "time to playable" = kota sampai canvas 3D tampil tanpa `.ct-load`; tempur sampai tombol `Play` aktif (`#play:not([disabled])`).

## 2. Tabel before/after

### Ukuran

| Item | Sebelum | Sesudah | Perubahan |
|---|---:|---:|---:|
| APK debug (`app-debug.apk`) | 3,9 MB | 22,8 MB | +18,9 MB (inti web dibundel; 362 file / 19,7 MB di `assets/core`, ~16,7 MB terkompresi di dalam zip) |
| APK release unsigned (baseline lama) | 5,5 MB | belum di-build ulang | — |
| Total `public/assets` asli | ~227 MB | tetap tidak diubah | — |
| Folder baru `public/assets/opt` | 0 | 16 MB (140 file) | salinan optimasi, aset asli utuh |
| `dist/` hasil Vite | 205 MB (menyalin semua public) | 5,0 MB | `copyPublicDir: false` + plugin copy `library.html`/`lib` |
| Payload kota (encoded, throttled) | 2.946,5 KB | 2.239,1 KB | **−24%** |
| Payload tempur (encoded, throttled) | 10.590,9 KB | 4.614,6 KB | **−56%** |
| — JS tempur | 483,4 KB | 494,2 KB | +2% (meshopt decoder + manifest) |
| — Gambar tempur | 7.621,2 KB | 3.229,7 KB | **−58%** |
| — GLB tempur | 1.911,7 KB | 316,0 KB | **−83%** |
| — Audio tempur | 554,0 KB | 554,0 KB | sama (MP3 sudah ada) |
| API `/api/audit/all_data` | 493.315 B mentah, tanpa cache | 30.959 B brotli / 36.047 B gzip / 493.315 B identitas, ETag + 304 | **−94%** (br) |
| API `/api/game/gear_coords` | 3.543 B mentah | 685 B br, ETag + cache 1 hari | **−81%** |

### Waktu (emulasi mobile throttled, cache mati)

| Halaman | Metrik | Sebelum | Sesudah | Perubahan |
|---|---|---:|---:|---:|
| Kota (`arctron-city.html`) | First paint / FCP | 8.892 ms | 1.548 ms | **−83%** |
| | Time to playable (canvas 3D siap) | 34.721 ms | 29.927 ms | **−14%** |
| Tempur (`arctron-combat.html?direct=1&class=warrior&mode=solo`) | FCP | 1.068 ms | 764 ms | **−28%** |
| | Time to playable (tombol Play aktif) | 68.947 ms | 42.514 ms | **−38%** |

Run kedua after konsisten (kota 29.927 ms; tempur 42.514 ms); satu run tempur sempat mencatat TTFB 3,7 dtk karena gangguan mesin lokal, diulang dan turun ke 292 ms.

### 10 file terbesar yang dimuat (baseline, encoded/throttled)

Kota:
1. `arctron/mecha/mecha_city.glb` — 410,4 KB
2. `arctron/facing/lv42_front.webp` — 254,5 KB
3. `arctron/city/kit.bin` — 243,2 KB
4. chunk `Inventory` — 235,5 KB
5. `arctron/facing/lv42_back.webp` — 234,8 KB
6. `arctron/arctron_panel_bg.webp` — 199,5 KB
7. `arctron/def_warrior_armor_set_lv42/helmet.png` — 132,5 KB
8. `three.core` — 99,5 KB
9. `arctron/city/kit-c1.webp` — 98,0 KB
10. `three.module` — 88,8 KB

Tempur:
1. `arctron/mecha/mecha_base.glb` — 1.911,7 KB
2. `stage1/trees.webp` — 1.320,9 KB
3. `stage1/plants.webp` — 548,5 KB
4. `arctron/rig/arctron_body_armT.webp` — 521,9 KB
5. `stage1/behemoth.webp` — 503,9 KB
6. `stage1/ground.webp` — 411,1 KB
7. `arctron/facing/lv42_front.webp` — 254,5 KB (dimuat dobel)
8. `arctron/facing/lv42_back.webp` — 234,8 KB (dimuat dobel)
9. `arctron/rig/arctron_body_armPF.webp` — 200,4 KB
10. `arctron/rig/arctron_body_handPF.webp` — 200,2 KB

Setelah optimasi, file terbesar tempur: `stage1/trees.webp` 649,9 KB, `ground.webp` 318,8 KB, `mecha_core.glb` 316,0 KB, `behemoth.webp` 249,8 KB, `plants.webp` 159,2 KB, `facing/lv42_front.webp` 152 KB.

### Aset dari server vs APK

- **Baseline**: APK hanya shell Capacitor (webDir `android-shell` kosong); semua HTML/JS/CSS/aset diambil dari server tiap buka.
- **Sesudah**: APK membundel `arctron-city.html`, `arctron-combat.html`, seluruh `dist/assets` (JS/CSS Vite), seluruh `public/assets/opt` (GLB meshopt, WebP optimasi), JSON field, MP3, `kit.bin`, logo 512, solid ranger32. `CoreWebViewClient.java` mencegat GET same-host untuk ketiga path itu dan melayani dari `assets/core`; yang tidak ada di APK jatuh ke jaringan seperti biasa. Simulasi core-only: kota & tempur selesai tanpa satu pun fallback jaringan untuk file yang dibundel (API demo tetap jaringan).

## 3. Daftar perubahan

### Klien / APK
- `android/app/src/main/java/com/dirwans/focusrpg/CoreWebViewClient.java` (baru): melayani file inti dari APK + header cache immutable untuk `/assets/`, header CORS.
- `MainActivity.java`: pasang `CoreWebViewClient` lewat override `load()` sebelum request pertama keluar.
- `scripts/pack-apk-core.mjs` (baru): menyalin hasil build + aset opt + sisa file field ke `android/app/src/main/assets/core`; `mecha_full.glb` (khusus lab) tidak dibundel.
- `package.json`: `build:android` = `vite build && npx cap sync android && node scripts/pack-apk-core.mjs`; devDependencies `@gltf-transform/*`, `meshoptimizer`, `sharp`; `pixi.js` & `pixi-dragonbones-runtime` dihapus (tidak pernah di-import; halaman DragonBones memakai script CDN/publik).
- `.gitignore`: abaikan `android/app/src/main/assets/core/`.

### GLB & tekstur (aset asli tidak disentuh)
- `scripts/optimize-assets.mjs` (baru): hasil ke `public/assets/opt/<sha1-8>/...`, manifest `hud-preview/mecha-lab/opt-assets.js` (`OPT`, `optUrl`, `window.optAsset`).
  - `glb/core` (`mecha_base.glb`, hanya klip Attack/Walking/Running): 3.535,4 → **451,5 KB** (meshopt + quantize + texture WebP 1024 + prune/dedup/resample).
  - `glb/city` (`mecha_city.glb`, 2 klip): 607 → **390,5 KB**.
  - `mecha_full.glb` (35 klip, untuk lab): 3.535,4 → 2.586,3 KB; tidak masuk APK.
  - 137 gambar → WebP kualitas per-kategori; total 18.574,8 → 12.313,5 KB. Resize proporsional atlas besar: `stage1/trees.webp` 2580×1388 → 1920×1033 (1.320,9→649,9 KB), `plants.webp` 3727×485 → 1920×250 (548,5→159,2 KB), `behemoth.webp` 2040×1613 → 1600×1265 (503,9→249,8 KB). UV atlas berupa fraksi sehingga tetap valid.
- Loader memakai `optUrl`/`window.optAsset`: `mecha.js`, `combat-files.js`, `combat-mecha.js` (`use: ['Attack','Walking','Running','Firing Rifle']`), `combat-vol.js`, `gear3d.js`, `guns.js`, `city-mecha.js`, `CityApp.jsx`, `stage-ui.js`, `gear.js`, `stage.js`, `hopper.js`, `boar.js`, `behemoth.js`, `enemies.js`, `engine.js`, `city.js`, `city-kit.js`, `facing.js`.
- `mecha.js`: opsi `use` memilih klip yang diloop; kota tetap `mecha_city.glb`, tempur memakai `glb/core` dengan `MeshoptDecoder`; lab tetap `mecha_base.glb` 35 klip.
- `arctron-city.html` / `arctron-combat.html`: preload `data-opt` diarahkan ke path hash; ikon mask logo tempur ke path opt.

### Vite / React
- `vite.config.js`: `build.copyPublicDir: false` + plugin `copy-public-root` (copy `library.html` dan `lib/` saja). Build 205 MB → 5 MB.
- `CityApp.jsx`: semua layar & modal di-`React.lazy` + `Suspense`; Inventory chunk 235,5 KB → 23,38 KB (gzip 6,02 KB); gameStore jadi chunk bersama 602 KB (gzip 71,86 KB). JS awal kota 708,7 → 617,4 KB.
- Splash kota langsung tampil di HTML inline (`#boot` logo pulse, `prefers-reduced-motion`), aset lain dimuat di latar; splash tempur = layar judul yang sudah ada + preload GLB inti.

### Server (di branch, **belum di-deploy/restart**)
- `server.js`: helper `cachedJson` (memori + invalidasi mtime/size file, brotli/gzip pra-kompresi, ETag/304, `Vary: Accept-Encoding`) untuk `/api/audit/all_data` (cache 5 menit + SWR 1 hari) dan `/api/game/gear_coords` (1 hari + SWR 7 hari); `/assets/opt/*` dapat `Cache-Control: public, max-age=31536000, immutable`; chunk Vite hash tetap immutable.
- **Menunggu ACC**: `nginx_focus_rpg.proposal.conf` (HTTP/2 di nginx 1.24, keepalive upstream, gzip/brotli, lokasi WS `/api/coop` & SSE `/api/save/stream` tetap, opsi layani `/assets/opt/` langsung dari disk setelah path `/opt/focus-rpg` dikonfirmasi).
- **CDN**: Cloudflare Free ($0) — HTTP/2+3, brotli, cache statis di edge Jakarta/Singapura, API dinamis tetap bypass; cukup untuk halaman publik. Cloudflare Pro $20/bln (~Rp 320 rb) opsional (WAF/image resizing). Alternatif murah: Bunny CDN $1/bln minimum + $0,01/GB. Karena inti game sekarang dibundel di APK, CDN tidak wajib.

## 4. Tes & bukti

- Screenshot mobile (viewport 915×412): `perf-results/shot-city.png` (kota, mecha 3D tampil) dan `perf-results/shot-combat.png` (tempur langsung, karakter 3D + UI).
- Log console: `perf-results/shot-city.json`, `perf-results/shot-combat.json` — `consoleErrors: []`, `failedRequests: []`, `consoleWarns: []`, `consoleLog: []`.
- Error/failed request: nol di semua probe after (kota, tempur, dan core-only).
- APK: `cd android && ./gradlew assembleDebug` sukses (`app-debug.apk` 22.818.949 byte, 316 entri `assets/core`), Java `CoreWebViewClient` terkompilasi.
- Simulasi APK core-only (server :4300 hanya melayani `assets/core`, sisanya proxy ke Express): kota & tempur ready, 0 error, 0 failed, **0 fallback jaringan** untuk berkas ber-prefix `/assets/`.
- Simulasi header API lokal: brotli 30.959 B, gzip 36.047 B, identitas 493.315 B, ETag cocok → 304; `gear_coords` br 685 B; `/assets/opt/...` immutable.

## 5. Catatan & belum diuji

- **HP fisik belum diuji** (tidak ada perangkat ADB/emulator). Untuk verifikasi di HP: `npm run build && npx cap sync android && node scripts/pack-apk-core.mjs`, buka `android/` di Android Studio atau `cd android && ./gradlew assembleDebug`, pasang APK, cek cold start + log `chrome://inspect`.
- `solid ranger32*` (~1,45 MB) sengaja tidak dioptimasi karena `hud-preview/mecha-lab/solid.js` sedang dikerjakan sesi lain dan termasuk area yang dilarang disentuh; tetap ikut dibundel apa adanya.
- `hud-preview/skill-lab/`, `jobs.json`, logika game/combat, dan aset asli tidak diubah.
- `public/assets` total 227 MB masih berisi banyak aset per-ras yang tidak dimuat halaman demo; tidak dihapus (di luar scope).
- Perubahan server Express di branch belum pernah jalan di produksi; live masih memakai perilaku lama sampai ACC + deploy manual.
