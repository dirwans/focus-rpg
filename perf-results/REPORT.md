# Laporan Optimasi Loading — focus-rpg

Branch: `perf/loading` — **belum di-push, belum di-deploy, server produksi tidak disentuh.**

## 1. Metode pengukuran

- **Baseline live** (VPS `https://focus.158.220.93.129.nip.io/arctron-combat.html?direct=1&class=warrior&mode=solo` dan `/arctron-city.html`) diukur dengan Chrome DevTools Protocol headless, profil mobile Pixel 8, viewport 915×412 @2.5, throttle Lighthouse mobile (1,6 Mbps turun / 750 kbps naik / RTT 150 ms), CPU ×4, cache mati, audio dibisukan.
- **Before/after lokal** (tabel utama): baseline = build `HEAD` (`dd41a13`) di worktree terpisah, after = working tree `perf/loading`; keduanya dilayani Express yang sama di localhost dengan throttle yang sama. Baseline lokal cocok dengan baseline live (payload kota 2.946,5 vs 2.946,4 KB; tempur 10.590,9 vs 10.590,8 KB).
- **APK belum diukur cold start di HP fisik**: sekarang tidak ada perangkat ADB/emulator di mesin ini. Angka "time to first screen" dan "time to playable" di bawah adalah proksi emulasi mobile headless, bukan HP fisik. APK release tes (dengan overlay timing) sudah di-build dan ditandatangani debug key; cold start 3× di HP fisik diukur oleh pemilik HP memakai overlay tersebut (lihat bagian 6). Inti web di dalam APK juga diverifikasi lewat server simulasi core-only + server lama tanpa manifest (0 fallback jaringan untuk file inti, aset remote jatuh ke URL asli).

Catatan: "time to playable" = kota sampai canvas 3D tampil tanpa `.ct-load`; tempur sampai tombol `Play` aktif (`#play:not([disabled])`).

## 2. Tabel before/after

### Ukuran

| Item | Sebelum | Sesudah | Perubahan |
|---|---:|---:|---:|
| APK debug lama (semua aset dibundel) | 3,9 MB | 22,8 MB (debug) | +18,9 MB (362 file / 19,7 MB di `assets/core`) |
| **APK release final** (`app-release.apk`, minify + debug key) | 5,5 MB (unsigned, shell saja) | **4,52 MB** (4.518.703 B = 4,31 MiB) | **−18%** vs release lama; **−80%** vs debug 22,8 MB |
| APK release tes (overlay timing, `apk-test/focus-rpg-perf-test.apk`) | — | **4,52 MB** (4.520.238 B, 158 file core) | +1,5 KB dari release final |
| Isi `assets/core` di APK | 0 | 5,7 MB mentah / 3,09 MB terkompresi di zip (157 file: shell Vite + 41 file opt inti + 3 file inti asli) | hanya shell + aset inti |
| Total `public/assets` asli | ~227 MB | tetap tidak diubah | — |
| Folder baru `public/assets/opt` | 0 | 16+ MB (140 file optimasi + 52 salinan JSON/MP3 ber-hash) | salinan optimasi, aset asli utuh |
| `public/assets/opt-manifest.json` | — | 14,0 KB, 233 key (66 core, 167 remote: 115 optimasi + 52 salinan JSON/MP3), versi `d4f2cc6b` | manifest aset remote |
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

### Aset dari server vs APK (strategi baru: shell + inti di APK, sisanya manifest hash)

- **APK hanya membundel shell + aset inti yang jarang ganti**:
  - shell Vite: `arctron-city.html`, `arctron-combat.html`, seluruh `dist/assets` (JS/CSS);
  - aset inti (66 key → 41 file unik, ~2,1 MB): `glb/core` (`mecha_core.glb`), `glb/city` (`mecha_city.glb`), logo + panel background Arctron, `facing/lv42_front|back`, `def_warrior_armor_set_lv42/*`, `rig/*`, `city/kit-c*.webp`;
  - 3 file inti non-opt: `arctron_logo_512.webp`, `city/kit.bin`, `facing/lv42_back_hand.webp`.
  - Total `assets/core`: 157 file / 5,7 MB mentah (release normal), 3,09 MB terkompresi di dalam APK.
- **Aset konten lain di-fetch dari server dengan cache versi**: `public/assets/opt-manifest.json` memetakan nama aset asli → path ber-hash `opt/<sha1-8>/...` (remote: 167 key). Setiap file hash di-cache `public, max-age=31536000, immutable`; manifest sendiri `Cache-Control: no-cache` sehingga update konten cukup ganti manifest + file hash di server, **tanpa APK baru**. Di runtime, `opt-assets.js` menyimpan manifest di localStorage (`focus-rpg-opt-manifest-v1`), menunggu maksimal 1,5 dtk saat boot, dan memakai URL asli sebagai fallback bila manifest belum ada.
- `CoreWebViewClient.java` mencegat GET same-host untuk `/arctron-city.html`, `/arctron-combat.html`, `/assets/**` dan melayani dari `assets/core` bila ada; sisanya ke jaringan. Karena build `perf/loading` belum di-deploy, APK tes yang dijalankan sekarang terhadap produksi lama otomatis memakai fallback URL asli untuk aset remote, sementara aset inti tetap dari APK.
- Simulasi APK core-only + server lama (manifest & `/assets/opt/` remote 404): kota & tempur siap, 0 fallback jaringan untuk file inti, seluruh aset remote dimuat lewat URL asli tanpa error aplikasi (hanya log 404 manifest dari server lama, diabaikan).

## 3. Daftar perubahan

### Klien / APK
- `android/app/src/main/java/com/dirwans/focusrpg/CoreWebViewClient.java` (baru): melayani file inti dari APK + header cache immutable untuk `/assets/`, header CORS.
- `MainActivity.java`: pasang `CoreWebViewClient` lewat override `load()` sebelum request pertama keluar.
- `scripts/pack-apk-core.mjs`: menyalin hasil build Vite + hanya file inti (`CORE` dari `opt-assets.js`, 41 file opt unik) + 3 file inti asli ke `android/app/src/main/assets/core` (157 file / 5,7 MB); aset remote (lab `mecha_full.glb`, field, stage, audio, JSON non-inti) tidak dibundel.
- `scripts/optimize-assets.mjs`: selain optimasi gambar/GLB, sekarang menyalin 52 file JSON/MP3 yang dipakai field ke path ber-hash dan menulis `public/assets/opt-manifest.json` (`{version, assets}`) + `opt-assets.js` (`OPT`, `CORE`, `optReady`, `optUrl`).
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
- `server.js`: helper `cachedJson` (memori + invalidasi mtime/size file, brotli/gzip pra-kompresi, ETag/304, `Vary: Accept-Encoding`) untuk `/api/audit/all_data` (cache 5 menit + SWR 1 hari) dan `/api/game/gear_coords` (1 hari + SWR 7 hari); `/assets/opt/*` dapat `Cache-Control: public, max-age=31536000, immutable`; `/assets/opt-manifest.json` `Cache-Control: no-cache`; chunk Vite hash tetap immutable.
- **Menunggu ACC**: `nginx_focus_rpg.proposal.conf` (HTTP/2 di nginx 1.24, keepalive upstream, gzip/brotli, lokasi WS `/api/coop` & SSE `/api/save/stream` tetap, opsi layani `/assets/opt/` langsung dari disk setelah path `/opt/focus-rpg` dikonfirmasi).
- **CDN**: Cloudflare Free ($0) — HTTP/2+3, brotli, cache statis di edge Jakarta/Singapura, API dinamis tetap bypass; cukup untuk halaman publik. Cloudflare Pro $20/bln (~Rp 320 rb) opsional (WAF/image resizing). Alternatif murah: Bunny CDN $1/bln minimum + $0,01/GB. Karena inti game sekarang dibundel di APK, CDN tidak wajib.

## 4. Tes & bukti

- Screenshot mobile (viewport 915×412): `perf-results/shot-city.png` (kota, mecha 3D tampil) dan `perf-results/shot-combat.png` (tempur langsung, karakter 3D + UI).
- Screenshot + log build tes ber-overlay: `perf-results/test-city.png` / `test-city.json`, `perf-results/test-combat.png` / `test-combat.json` — kota FCP 968 ms / playable 6.482 ms (mode `--fast`), tempur FCP 744 ms / playable 10.805 ms, `consoleErrors: []`, `failedRequests: []`, `consoleWarns: []`. Overlay tampil di pojok kanan atas dengan first screen, playable, dan daftar percobaan.
- Overlay `focus-rpg-perf-v1:city|combat`: diuji di Chrome headless dengan profil yang sama 3× navigasi berturut-turut — localStorage tersimpan 3 record `{at, first, playable}` dan panel menampilkan `#1..#3`; build normal (tanpa `PERF_TEST=1`) tidak mengandung modul `perf-timing`.
- Log console: `perf-results/shot-city.json`, `perf-results/shot-combat.json` — `consoleErrors: []`, `failedRequests: []`, `consoleWarns: []`, `consoleLog: []`.
- Error/failed request: nol di semua probe after (kota, tempur, dan core-only).
- APK release: `cd android && ./gradlew assembleRelease` sukses (minify R8 + `signingConfigs.debug`, ProGuard keep Capacitor/WebView client). `apksigner verify`: v1 + v2 valid, certificate `CN=Android Debug` (SHA-256 `664e1ead…b618cd`). Ukuran release final 4.518.703 B; build tes `PERF_TEST=1` 4.520.238 B (+1,5 KB, berisi `assets/core/assets/perf-timing-*.js`).
- Simulasi APK core-only + server lama: kota & tempur ready 3× berturut-turut, 3 record overlay tersimpan, 0 request `assets/opt/` remote yang gagal, 0 error aplikasi.
- Simulasi header API lokal: brotli 30.959 B, gzip 36.047 B, identitas 493.315 B, ETag cocok → 304; `gear_coords` br 685 B; `/assets/opt/...` immutable; `/assets/opt-manifest.json` `Cache-Control: no-cache` (diverifikasi via `curl -I`).

## 6. Tes HP tanpa USB (APK release tes + overlay timing)

APK: `D:\Project-X13Lenovo\focus-rpg\apk-test\focus-rpg-perf-test.apk` (4.520.238 B, SHA-256 `2ace4849012e16eb336ed4470a7a446fbb53a8e90806d0cd623ff139f587ed37`). **Tidak di-upload ke server produksi.**

Overlay hanya ada di build `PERF_TEST=1`: panel kecil di pojok kanan atas, font monospace 10px, menampilkan:
- `PERF TEST · CITY` atau `PERF TEST · COMBAT`
- `first screen` = first contentful paint (ms, dihitung dari `performance.timeOrigin`)
- `playable` = kota saat canvas 3D tampil tanpa `.ct-load`; tempur saat tombol `Play` aktif
- `last 3 cold starts` berisi 3 percobaan terakhir (`first / playable` + jam WIB), tersimpan di `localStorage` key `focus-rpg-perf-v1:city` dan `focus-rpg-perf-v1:combat` (terpisah per mode), sehingga percobaan baru tidak menghapus yang lama sampai lewat 3.

Langkah pasang & tes:
1. Copy `apk-test\focus-rpg-perf-test.apk` ke HP (kabel USB/data, Google Drive, atau `adb install -r`). Aktifkan "Install unknown apps" untuk aplikasi file manager, lalu buka APK dan pilih Install.
2. **Cold start kota**: tutup paksa app (Settings → Apps → Focus-RPG → Force stop, atau swipe dari recent apps), lalu buka app dari launcher. Tunggu sampai 3D kota tampil; catat/layar panel `PERF TEST · CITY`. Ulangi 3×, masing-masing diawali force stop. Percobaan ke-2 dan ke-3 akan menampilkan daftar `#1..#3`.
3. **Cold start tempur**: dari kota masuk ke War Gate/Combat (atau buka halaman tempur langsung) sampai tombol `Play` aktif; force stop sebelum setiap percobaan, ulangi 3×. Panel `PERF TEST · COMBAT` menampilkan 3 percobaan tempur.
4. Kirim screenshot panel setelah percobaan ke-3 (atau foto layar) untuk kota dan tempur.
5. Catatan: sampai perubahan server di-ACC dan di-deploy, APK tes memakai aset inti dari APK + aset remote dari URL asli produksi (manifest `/assets/opt-manifest.json` belum ada sehingga fallback otomatis; wajar bila log console menampilkan 404 manifest). Setelah deploy server, cold start berikutnya akan memakai path hash + cache immutable.

## 7. Catatan & belum diuji

- **HP fisik belum diuji oleh agen** (tidak ada perangkat ADB/emulator). APK release tes + overlay disiapkan untuk diuji pemilik HP sesuai langkah bagian 6.
- `solid ranger32*` (~1,45 MB) sengaja tidak dioptimasi karena `hud-preview/mecha-lab/solid.js` sedang dikerjakan sesi lain dan termasuk area yang dilarang disentuh; aset ini remote (tidak dibundel di APK inti).
- `hud-preview/skill-lab/`, `jobs.json`, logika game/combat, dan aset asli `public/assets` tidak diubah (hanya menambah `public/assets/opt/` dan `public/assets/opt-manifest.json`).
- `public/assets` total 227 MB masih berisi banyak aset per-ras yang tidak dimuat halaman demo; tidak dihapus (di luar scope).
- Perubahan server Express di branch belum pernah jalan di produksi; live masih memakai perilaku lama sampai ACC + deploy manual. Branch `perf/loading` belum di-push/deploy.
