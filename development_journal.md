# Focus-RPG Development Journal & Log

## 2026-12-29: Hotfix: Arctron town is the 3D city again [DEPLOYED]

- The creation release pointed Arctron at the 2.5D city (`/arctron-city.html`). Back to `/hud-preview/city-3d/arctron-city-3d.html`.
- The 3D city shows the player's class (`?class=`) in Set 1 with its weapon (it was a fixed Warrior Set 42); walking into the War Gate deploys to the field.

## 2026-12-29: Char intro & creation screen [DEPLOYED]

- New `src/components/CharIntro.jsx` replaces the class, hair and name steps of `CharacterCreate.jsx`: class tabs, intro and name, live Set 1 hero, stats from `jobs.json`. Flow: race > this screen > town. The hair picker is gone.
- Arctron town is now `/arctron-city.html` (`hubs.js`); Celestra opens the Sanctuary with `?class=`. Dev server maps `/arctron-city.html` to its source.
- `server.js` serves `/src/chars` (without it the Sanctuary stayed on "Summoning hero").
- Login always starts on the home screen, not the 2D screen left open last time.
- New characters are Set 1 in armour and weapon on the creation screen and in both towns (`src/chars/loadout.js`). Demo switchers: set 1/32/42/55, weapon and shield on the creation screen; weapon row in Arctron City.
- Creation screen: full-screen 3D stage behind a see-through HUD (nothing clipped), each class holds its weapon in its idle, ATTACK plays the normal combo (Arctron sword combo / firing, Celestra class combo with its effects), swipe or mouse drag turns the hero. Landscape phone, tablet and desktop.
- Creation screen fixes: one framing for the four Celestra classes, the view follows a travelling combo and backs off for a leap, blade glows no longer paint black boxes, the Arctron Warrior stands as a knight (sword out, shield strapped flat to the forearm in front of the left side, face clear), the Sentinel holds her shield the same way, the Pathfinder's bow stays in her hand, a new class starts straight in its idle.
- `mecha.js` (lab source): a light `only` load can now wield a weapon. `arms.js`: staff model URL works in the built app.

## 2026-12-29 - [DEPLOYED] Character create: class step shows Set 1 gear + idle, Celestra appearance step
- Flow re-ordered: faction -> class (preview already in Set 1 gear, class idle, never the bare body) -> appearance (Celestra only) -> confirm + name. Arctron/Bionex stay 3 steps; Celestra 4. Bionex keeps the 2D pilot sprite (no 3D body yet).
- New `src/components/CharStage3D.jsx`: per-race cached 3D stage (dynamic imports, module CACHE). Mecha branch plays `Stand` with Set 1 gear; Celestra branch builds face/build/hair/gear and swaps hair style/color live. Hair options split into `src/chars/celestra/hair-data.js` so the creation screens never pull the celestra simulation chain.
- Fixed a NaN latch found headless: `mecha.js` `pose()` eases `ground` toward `lifts[now]`, so with `now` unset the first frame latches `hero.position.y = NaN` forever (blank preview, 131k tris drawn off-screen). CharStage3D now calls `play('Stand')` before the animation loop starts and keeps the BUILDING overlay until the first dressing lands, so the class step also never flashes the bare body.
- `server.js` POST /api/chars accepts an optional `appearance` ({hair <=32 chars, hairColor #rrggbb, gearSet <=32}); invalid or missing keeps old characters working unchanged. Accounts/chars structure untouched.
- Verified headless (Edge CDP, fresh users): all three races end to end. Arctron 0 console errors, Celestra only the pre-existing Vite-dev `props.js` 500 + favicon 404; Celestra redirects to sanctuary-3d.html, Arctron to arctron-city-3d.html, Bionex stays in the SPA. Server saves show `appearance` on the Celestra/Arctron test chars and none on Bionex. Screenshots in `%TEMP%/qoder-cc-flow-shots/`.
- Deferred on purpose: bare->Set 1 transformation animation (phase 2); CharacterSelect responsive/3D rework still queued. No commit, no push, no deploy.

## 2026-12-29 - [DEPLOYED] 3D character chains moved into src/chars/ (mecha + celestra + gear + hair)
- `hud-preview/mecha-lab` and `hud-preview/celestra-lab` code closures moved with `git mv` into `src/chars/mecha/` and `src/chars/celestra/` (gear/ included); the labs now import from `src/chars/`. Celestra 3D data (body, ears, faces, clips.json, gear/) moved to `public/assets/celestra/`; bake tools updated to the new paths.
- Every hardcoded `/public/assets/...` replaced by one `ASSET_BASE` constant in `src/chars/config.js` (`/public/assets/` on the 4177 workshop / ARCADE_BASE builds, `/assets/` in Vite dev and production).
- Sizes re-measured after the move: arctron `mecha_base.glb` 3,620,292 B / 4,218 tris, `mecha_city.glb` 621,560 B / 4,218 tris, 33 GLBs under `public/assets/arctron/mecha` totalling 15.14 MB / 470,351 tris. Celestra `body-female` 22,659 verts / 45,294 tris (bin 815,580 B, fix 1,087,632 B), `clips.json` 1,350,256 B; Set 1 gear bins: sentinel 1,623 KB, pathfinder 1,032 KB, oracle 1,660 KB, arcanist 1,571 KB.
- Verified: lab server 4177 and Vite dev all asset 200; both lab pages render in headless Edge with only pre-existing favicon / opt-manifest 404s; no new console errors after the move.
- Known leftovers, not touched: `hud-preview/gen3d-test/body.mjs` still points at old paths; production `server.js` has no `/src` route yet (deploy-time follow-up); Vite dev cannot serve `hud-preview/sanctuary/props.js` (import.meta.url glob) - pre-existing, works in production. No commit, no push.

## 2026-12-29 - [PENDING DEPLOYMENT] Bionex body: hand rig refit and arm weights repainted

- `hud-preview/bionex-lab/tools/fix-hand-rig.py` (new) turns `gear/body-male-headfix.glb` into `gear/body-male-handfix.glb` (source untouched). It moves the Hand and finger/thumb joints onto the mesh's own wrist and finger centrelines and recomputes the inverse bind matrices; rest pose renders the same and the retarget in `bionex.js` is unchanged.
- Weights: hand, fingers and the whole arm surface are repainted by inverse distance to the bone segments, fading into the old weights at the deltoid (5-12 cm from the shoulder joint) and radially at the arm surface (tube 15.5 cm at the elbow down to 6 cm at the wrist). The old weights put ForeArm up to 0.5 on the fingertips, most finger flesh on the tip markers, and Hips/Spine/UpLeg bleed down the forearm and arm. The forearm segment stops 2.5 cm short of the wrist, and the 4th finger bones (tip markers) carry no weight.
- `bionex.js` loads `gear/body-male-handfix.glb?v=handfix11` (revert: `body-male-headfix.glb`).
- Headless check (all 44 clips x 5 frames): 0 console errors, no NaN, no bone NaN. Before, hands shattered (fingers 30-40x stretched); now the worst hand-zone edge is the pinky-base web, 9.9 mm -> 29 mm in the strongest fist; forearm zone bad triangles 752 -> 14; hands hold fists/relaxed poses in Run, Ready, Shoot, Bolt.
- Known, still open (pre-existing, untouched): chest/armpit skin sheet stretches when the arm lifts forward (old Spine/RightArm 50/50 weights on chest verts near the armpit, e.g. [-0.12, 1.274, 0.045]); visible in Marksman Shoot. Fixing it means a shoulder/chest weight repaint, next step after this.

## 2026-12-29 - [DEPLOYED] 3D Arctron city: floating dock, open sky, NPCs, outlines
- `hud-preview/city-3d/city-3d-old.html`: the walkable area grew from 23 x 23 m to about 74 x 56 m, a floating dock with a lit rail. Past the rail are a sunset cloud sea, giant ships and small dropships flying by.
- 12 shopkeepers (with name signs) from the sheets the 2.5D city already has, and 4 strolling pilots as real 3D Mecha Lab models. Contact shadows under all of them. Shops do not open yet.
- Thin, soft outlines on the shopkeeper pictures (gold). The 3D hero and pilots keep only the Mecha Lab's own dark ink: a white rim tried on them showed through thin armour as white patches. Their armour is now drawn from both sides.
- Checked headless on the laptop: 60 fps, walking to three shops by their signs. Not tried on a phone.

## 2026-12-29 - [DEPLOYED] Arctron City camera matched to Celestra Sanctuary

- Normal and zoom-in views use Sanctuary angle (43 deg pitch down, hero feet at NDC -0.29 / 64.5% from top, ~7.3 m vertical span, ~22% hero height, no horizon/sky); camera centered on hero without walk lead.
- Zoom-out (from ZOOM.start 1.40 down to ZOOM.min 0.58) smoothsteps back to the wide sunset view (camh 2800, feet -0.53, horizon at NDC +0.09 with sky, giant ships, and towers). Saved zoom key bumped to kutha-zoom4; redundant Camera Wide/High/Normal button removed.
- Sky/horizon/port/distant ships are skipped when the horizon is above the screen; floor top vertex clamped to 1.02; hero card and ?bake tilt match real pitch (43 deg) and ground blob shadow ellipse scales with pitch; __PERF_TEST__ defined in hud-preview/city/vite.config.mjs.
- Still pending: pre-baked NPC/crowd .webp sheets in public/assets/arctron/mecha/people/ were still photographed at 0.3 rad (re-bake after user verdict), and real phone touch/pinch has not been tested.






## 2026-12-29 - [DEPLOYED] Celestra field: the whole workshop combo, no Arctron tracers

- While fighting, each class plays the workshop Combo end to end (no cutting and restarting per move); animation runs on the clock, so hit-stop no longer freezes it.
- Arctron shot, tracer and slash effects are off for a Celestra pilot; workshop dummy and floor grid hidden; a loading screen until all three heroes are in (about 12-15 s locally).

## 2026-12-29 - [DEPLOYED] Celestra field: workshop basic attacks, effects and sounds

- All four classes attack with the Celestra Lab Tap 1-4 and Finisher and their own effects; the lab combo files are now committed (they were untracked, so the field had no attack motions).
- Mecha muzzle flashes, Berserker axe effects and gun/axe sounds are off for a Celestra pilot; bow, light-bolt and sword sounds instead.
- Still Arctron: skill names, skill icons, damage timing.

## 2026-12-29 - [DEPLOYED] Sanctuary switches like the Celestra Lab

- Class tabs change the hero on the spot (no reload, no "Summoning hero"). `Set 1/32/42/55` are direct buttons; the other sets of the class load in the background.

## 2026-12-29 - [DEPLOYED] Celestra fights in Lumora as Celestra

- From the Sanctuary War Gate the field shows Sentinel, Pathfinder and Oracle (or Arcanist) with the set and weapons picked there (`field-celestra.js`).
- The fight itself (skills, skill names, effects, icons) is still the Arctron one; only the bodies, their motions and names are Celestra.

## 2026-12-28 - [DEPLOYED] Sanctuary Pathfinder holds the sculpted 3D bows

- `‹ Weapon ›` for the Pathfinder: Bow 1, 32, 42, 55 (the `gen3d-test` models) instead of the wooden placeholder. The Celestra Lab itself is unchanged.

## 2026-12-28 - [DEPLOYED] Sanctuary: change set, weapon, shield and Random

- `‹ Set ›`, `‹ Weapon ›`, `‹ Shield ›` (Sentinel) and `Random` on the Celestra Sanctuary, using the Celestra Lab's own modules. The server now serves `mecha-lab` and the staff models.
- Shipped the lab's current gear files (all 16 sets) as they are in the checkout, including Oracle work still waiting for the owner's check.

## 2026-12-28 - [DEPLOYED] The Arctron city shows the player's own name, class and gear

- The city reads the real save (read only); after Character/Gears closes, the hero is dressed again. Its CHAR/GEARS map places open the same real windows. City shops are still a demo (purchases are not saved).

## 2026-12-28 - [DEPLOYED] Menu in the 3D towns: Character and Gears

- New page `town-menu.html` (`src/town/`) shows the real account's CHARACTER and GEARS screens in a frame over the Arctron city and Celestra Sanctuary. Buttons are inside `Menu`.
- Testing note: `.env` sets `VITE_API_URL` to the live server, so a plain local build talks to LIVE. Build with `VITE_API_URL= npm run build` for local tests.

## 2026-12-28 - [DEPLOYED] Old 2D home screens deleted (user: "hapus total")

- Removed `src/screens/HQScreen.jsx` and `src/screens/Sanctuary.jsx`, and the `Character` buttons in the Arctron city and Celestra Sanctuary. `Log out` stays.
- Consequence: Arctron and Celestra players have no way into CHAR, GEARS, RANKS, BATTLE, SHOP until the 3D town gets its own. The files are in git history (before this commit) if wanted back. Bionex is unchanged.

## 2026-12-28 - [DEPLOYED] The old 2D home is no longer shown to Arctron and Celestra

- Their home (`hq`/`main`/`sanctuary` screens) now goes to the 3D town. The town buttons are `Character` / `Character & gear` and `Log out`. The other menu screens (CHAR, GEARS, RANKS, ...) are unchanged.

## 2026-12-28 - [DEPLOYED] Menu and Log out in the 3D town

- Sanctuary has `Menu` and `Log out` buttons at the top; the Arctron city has `Game menu` and `Log out` inside its Menu button. They go to `/?menu=1` and `/?logout=1`.

## 2026-12-28 - [DEPLOYED] Web players also go to the 3D town

- Arctron and Celestra accounts opening `/` now go to `/arctron-city.html` or `/sanctuary-3d.html` in the browser too (before: only in the APK, so the web showed the old 2D Sanctuary). "Back" returns to the old menu.

## 2026-12-28 - [DEPLOYED] Faction and class screens fit a phone held sideways

- `CharacterCreate.jsx`: the portrait stack did not fit the landscape-locked app, so the class list had no height and could not be scrolled. Short landscape screens now get two columns with a scrolling list. Checked at 800x355 in the browser, not on a phone.

## 2026-12-28 - [DEPLOYED] Phone field picture fixed, APK 1.2.1 opens at login and faction choice (c00518c)

- Field 3D canvas was stretched 1.27x upwards on wide phones by the old 16:9 canvas rule; it now keeps the screen shape.
- APK: starts at `/` (username login/register, Google hidden in the app), then faction choice; Arctron goes to `/arctron-city.html`, Celestra to `/sanctuary-3d.html`, Bionex stays in the main game. Android back returns to the main game.
- Open: the city and sanctuary still use a sample player, not the account save.

## 2026-12-28 - [DEPLOYED] Lumora 3D field connected to Arctron city and Celestra Sanctuary (commit 3f43090)

- Live on the VPS (`/opt/focus-rpg`): `/field-game.html`, `/arctron-city.html`, `/sanctuary-3d.html`. APK versionName 1.2.0 (versionCode 5).
- The `[PENDING DEPLOYMENT]` entries of 2026-12-28 below went live with it, as far as their files are in that commit. Still not committed: enemies-lab packed outputs and other sessions' work in progress.
- Sanctuary shows a Credits list for its CC BY models. User decided to ship the `skill-lab/lib` effect pictures although no licence was found: replace them or find the licence before a store release.
- Not tested on a real phone. `deploy.ps1` still points to `~/focus-rpg`; the app is in `/opt/focus-rpg`.

## 2026-12-28 - [PENDING DEPLOYMENT] Field 3D tester: unified camera with Mecha Lab heroes and 3D enemies (waiting for the user's check)

- Second page `hud-preview/field-alt/field-full.html` (dev server: http://localhost:5174/hud-preview/field-alt/field-full.html): the old field with all its systems (AUTO, waves, HUD, 3D heroes and enemies) and only the look changed (higher view, greener ground, more grass, rocks, crystals). `?look=old` compares. No rule or number changed.
- Third page `hud-preview/field-alt/field-game.html` (dev server): the whole old game (AUTO, waves, boss, HUD) seen through the 3D camera prototype. It uses the field's own heroes, combos, turns and slash effects (combat-mecha.js, combat-vol.js) instead of copies, so they load once: ready in about 10 s instead of 40 s on the dev server, about 100 draw calls instead of 690. The camera zooms by party size and spread (`?crowd=10` tests ten places). Lighter loading: the unseen 2D body pictures are not downloaded or cut, later enemies load during play, shaders are prepared early; compact build with `field-game.vite.mjs` into `release/`, served by `field-game.serve.mjs` (port 4178). `?flat=0` on the dev server loads the old pictures to compare. Not done: drops, Culprit marks, enemy 3D effects, phone test. Rebuild: `python -I hud-preview/field-alt/field-game.build.py`. Tester only: livelier camera, trees sorted so no loose pieces float, enemies turned 66 degrees from the camera, Puffling and Leaf Boar open their mouths to 60 degrees when attacking, Puffling squash halved, Boar's snout held in front of the hero (picture only). Boar's picture turns to the nearest hero when attacking or standing (the game itself is unchanged). Later the same day (user's choice): low 15 degree camera, closer to the led hero like a side-scrolling brawler, small enemies turned 45 degrees instead of 66. Its Warrior now has the four Berserker skills and three passives of the Skill Lab (`field-skills.js`, lab files only imported; keys 1-4, AUTO casts them; effects painted with the lab's glow and bend passes; skill sounds use the field's own sound system). Skill bar there has icons and frames painted in Google Flow (`ui/`, sheets in `ui/source`). The camera zooms in briefly while a hero winds up an ultimate.
- New separate page `hud-preview/field-alt/field-3d.html` (http://localhost:4177/hud-preview/field-alt/field-3d.html), copied from the camera prototype in `focus-rpg-field`. Warrior, Ranger, Technician (Sets 1/32/42/55) from `mecha()`; the five enemies as GLB with the Enemies Workshop motions.
- The live field, the city, the app and the prototype worktree are unchanged. Old-field combos and effects are not ported. Not measured on a real phone.

## 2026-12-28 - [PENDING DEPLOYMENT] 3D enemies are the default in the Lumora field

- User's yes 2026-12-28. The field now draws the five enemies and their effects in 3D without a switch; `?foes3d=0` = the 2D enemies. An enemy whose model does not load is still drawn in 2D (tested with all models blocked). The field downloads 6.7 MB more.
- Before a deploy: `public/assets/enemies3d/`, `hud-preview/enemies-lab/` and `hud-preview/city/combat-enemies3d*.js`, `enemies3d-pose.js` are not in git yet and must go along. A real phone and three-player co-op are not tested.

## 2026-12-28 - [PENDING DEPLOYMENT] 3D field enemies stage 2: Behemoth and Twig Imp effects in 3D (approved by the user 2026-12-28)

- New `hud-preview/city/combat-enemies3d-fx.js`: flying rocks, giant roots, gathering and falling crystals of the Behemoth, and the Twig Imp's Root burst, with the shapes approved in the Enemies Workshop. Only with `?foes3d=1`; `&foes3dfx=0` keeps the 3D bodies with the 2D effects. The matching 2D drawings are switched off so nothing doubles.
- Cracks, dust, sparks, the Lumora beam, waves, claw lines, leaves and red marks are still the field's own drawings: same data and timing as in the workshop.
- Checked: 0 effect tiles cut, no random numbers used while drawing, field state unchanged, frame time equal with and without (about 8 ms on this laptop, 915x412), 0 errors, Low mode too. Not checked: a real phone and three-player co-op.

## 2026-12-28 - [PENDING DEPLOYMENT] Lumora Behemoth: 2D picture whole again, 3D body no longer cut (field enemies back with Claude)

- The 2D Behemoth was drawn in pieces since the asset optimisation of 2026-12-26: `behemoth.webp` was shrunk from 2040 to 1600 px wide but the cut coordinates in `behemoth.json` were not. `src/arcade-rig/behemoth.js` now scales the cut by the picture's real width. Earlier 2D/3D height comparisons used the broken picture.
- 3D Boss, `hud-preview/city/combat-enemies3d.js`: the raised arms were cut off in the double slam. The picture room is now measured on the field's own move keys and through the tile camera. Checked every tile of 1-1 to 1-5, all six Boss moves, turn and death: 0 cut.
- 3D Boss raised 1.1 m in the picture (`BOSS_BACK`): the front paw stood on the grass, below the 2D one.
- Drawing leaves the enemies, party and marks unchanged (0 of 90 checks in 1-5). Still behind `?foes3d=1`; not tried on a real phone, no production build made. Backups in `hud-preview/backups/enemies3d_fix/`.

## 2026-12-28 - [PENDING DEPLOYMENT] Celestra Arcanist ring combo

- Celestra Lab: bare-hand 5-tap combo with three energy rings on each forearm (stand-in rings, not gear), after a muse.ai pencil sketch. Files `arcanist-combo.js`, `arcanist-fx.js`; `tools/oracle-mx.mjs <packs> arcanist` builds the clips from the Mixamo magic pack.
- Clipping pass: forearms, hands and flying rings measure 0 cm inside the body on Sets 1/32/42/55 (the earlier 1.4 cm was the checker counting her own upper arm as torso). Set 55 pauldrons still overlap the upper arm a little as armour. Rings now go round the front on the way to the halo. Not checked: hair; no sound, damage or input rules.

## 2026-12-28 - [PENDING DEPLOYMENT] Celestra Summoner (Oracle) staff combo, five taps (Celestra Lab, waiting for the user's check)

- From the muse pencil sketch v3 (hud-preview/celestra-lab/ref/arcanist-combo/), made for the Arcanist and given to the Summoner by the user. The Arcanist stays bare-handed and gets rings later (own design).
- oracle-combo.js, tools/oracle-mx.mjs (Mixamo Pro Magic Pack into clips.json), oracle-fx.js (bolts, circle, blast, stand-in enemy). Staffs 1A/1B/32/42 are the models of gen3d-test/weapons/try-real, offered in arms.js.
- The sheet's timing is stretched 1.5 times (full combo 3.9 s): at its own pace the arms snapped. No sound, input rules or damage.
- Clipping pass (user: no arm or hand through the body): the free left arm swung into her back and belly by up to 5.8 cm; it is now held out, turned with the chest. Measured on Sets 1/32/42/55: right arm and staff 0, left arm at most 1.4 cm where the upper arm rests against her side.

## 2026-12-28 - [PENDING DEPLOYMENT] Stage 1 of the five 3D field enemies: bodies installed, switch still off by default

- New `hud-preview/city/combat-enemies3d.js` and `hud-preview/city/enemies3d-pose.js`. Installed the way the mecha hero is installed: `Stage.prototype.drawFoe` is replaced and the old one is kept as a fallback. Integration is 5 lines: one `await import('./combat-enemies3d.js')` after `combat-mecha.js` in `arctron-combat.js`, and the five GLBs (6,7 MB) join the load list in `combat-files.js` only when the switch is on. `?foes3d=1` turns the bodies on; without it the field is the same code path as before.
- The bodies come from the approved lab motion modules driven by the field's own `f.e.pose`: no second animation player, no `evaluate()` per frame, nothing written to `f`, `f.e` or `f.e.pose`, no `Math.random` (co-op compares three players). Measured tick cost is unchanged: 0.4 ms with cards, 0.3–0.6 ms with bodies.
- One WebGL renderer and one tiled sheet for all enemies: every visible foe is drawn into a single atlas at the first `drawFoe` of the tick, uploaded once, and each enemy is then one textured quad in the field's own front-to-back order. Sheet size follows on-screen size and is capped per graphics mode (2048 / 1536 / 1024 px side, 2.6 / 1.3 / 0.5 M atlas pixels); Low drops the enemy shadows too; off-screen foes are skipped; each kind is measured and its programs compiled once before its first enemy shows.
- Same camera and lights as the hero (17° tilt). Enemy scale 1 m = 300.9 field px (680 / 2.26, never the hero's UNIT), Behemoth 0.903 of that; left/right is a mirror of the picture, not a turn of the model; `pose.fl` lifts the actor until its lowest point is on the floor; `f.frz` is a 9 px shake; hit flash 0.16 (Boss) / 0.45 (Culprit) / 0.8 (others) through the lab's `hit-flash.js`; alpha is `pose.al * f.fade`.
- Kept in 2D by the field, copied into the override: blob shadow, small HP bar, red attack marks, leaves, waves. Stage 1 still calls `f.en.def.fx`, but the effect anchors `core`, `tipL`, `tipR` now read 3D bone screen positions (chest off `body`, hands off `handL` / `handR`; the arm called L in the 2D picture is the model's R bone).
- Cost, headless Edge, software raster (worst case), render ms median 2D vs 3D: at 915x412 a pack of 4–5 foes 359.4 vs 383.1 (x1.07), the Behemoth 394.1 vs 412.7 (x1.05); at 1920x1080 the pack 692.7 vs 700.1 (x1.01), the Behemoth 752.5 vs 809.0 (x1.08). 0 console errors in all eight rows. The p95 of the two modes overlap, so the real cost is the sheet upload and fill, not CPU work.
- Feet against the field's own shadow ellipse in screenshot pixels, 3D vs 2D: Puffling 25 / 26 and 17 / 17, Moss Hopper 26 / 26, Leaf Boar 32 / 32 and 26 / 26, Behemoth 63 / 63, Twig Imp 24 / 33 (the only kind that sits higher than its card, about 4% of body height). The shadow rectangles are identical in both modes.
- Verified that the fight itself does not change: 3000 seeded ticks hashed over foes, party, counters and clock — 2D vs 3D differ in 0 ticks, and a 2D vs 2D control also in 0. During those phases the module provably never drew: `state.T`, the forced kind and the texture cache untouched, 0 foes holding a tile. Tick cost unchanged.
- The one thing a draw pass did change was `st.fx.length` (18 → 9 over 120 renders with the bodies on). Handed the identical fx list (same objects, same ages) as 2D, 3D, 2D, 3D, both modes drop the exact same 14 entries (26 → 12), add none, and change no kill: the effects age out inside the field's own render, not because of the bodies.
- Switch off, one pinned frame: render-to-render noise 0.0000 %, restoring every stage scalar 0.0000 %, plain page vs module page 2.4984 % of pixels (>2) and 0.3751 % (>40), all of it inside the enemy band. With the switch off `Stage.prototype.drawFoe` is the original function and no tile is ever built, so what is left is a page that also fetched the five GLBs, not a different picture from the same code.
- The Behemoth measured against its own card with the driver the field actually uses — `ArcadeBehemoth.MOVES` through `f.mv`; `CLIPS.boss` holds reaction clips only and `CLIPS.boss.idle` is a function, so the earlier "mislabeled boss shots" note is retracted: `mount-boss-hook/rage/sweep/ult/turn/shake-*.png` are the real move names. Over the 8 moves at 915x412: height 3D/2D = 0.975–1.189 (median 1.02), width 0.72–1.15, top row equal in 6 of 8, lowest pixel 0–37 px below the card's. The ~1.32 the user saw is the spawn frame, where the 2D card is still the crouched mound and the body is already standing.
- Why it reads paler: mean ink RGB 2D 70/69/48 against 3D 81/83/62 (turn) — brighter in all three channels, so less saturated, from the GLB's white bark albedo under the hero's own ACES / exposure 1.05 / env 0.55. The chest core is not missing: green crystal pixels are higher in 3D than in 2D in all 8 moves (1614–4301 vs 1053–3317), but the crystal materials carry no emissive and the 2D additive glow driven by `f.gl` is not part of the body, so it reads as pale mint instead of a lamp.
- Why the feet go under the floor line: the standing box is hw 10.75 / up 11.75 / dn 3.75 m and the strike box dn 4.0 m, so the tile reserves 3.75–4 m below the anchor on purpose — the lab's own poses reach that far, nothing clamps them (`toGround` runs only for `pose.fl`), and the 2D card's own lowest pixel in the same frame already sits about 54 px below the ground line.
- Before the default can be flipped: `vite.config.js` runs with `copyPublicDir: false` and a `copy-public-root` plugin, so `public/assets` never reaches `dist` (built: 5.2 MB, 0 GLBs), and `public/assets/enemies3d/` is still untracked. The five GLBs have to be committed first or the online field would ask for bodies that are not there.
- Not done on purpose: stage 2 effects (`behemoth-fx.js`, `twigimp-fx.js`) wait for the user's OK on stage 1; the default stays 2D; no real phone measured (no device on hand); the AUTO 1-1 → Boss win/lose/stuck comparison over 5 runs and the live three-player co-op sync run were not done (the seeded tick-hash test covers the same risk deterministically, a live session does not). Backups of the touched files in `hud-preview/backups/enemies3d_before/`. No commit, no push, no deploy.

## 2026-12-28 - [PENDING DEPLOYMENT] Celestra Sentinel sword and shield combo, five taps (Celestra Lab, approved by the user: "wuih cucok", keep the tempo)

- Finisher changed after the user marked the sketch: she leaps, dives and drives shield and sword down into the ground together, holds the crouch, then gets up; the side cut after the slam is gone. Waiting for the user's check.
- The stab pose (shield down-forward, blade down) is now set already in the air and stays through the landing (user: it was arranged only on the ground).
- The user ended the Sentinel round after the new finisher ("wes mas").
- Celestra Lab: walk and run are Mixamo's only (user, 2026-12-28); the older ones are not offered. The old melee "Combo" button (Triple_Combo_Attack) and the old "Slash" button (One Hand Sword Combo) are hidden too; the five-tap combo is the Sentinel's. Stand/idle, attack, cast, run and the rest stay.
- Anime beat "on twos" tried the same day and taken out again (user: "malah wagu"); the smooth version stays. To decide later in gameplay; hud-preview/celestra-lab/beat.js is kept, not loaded.
- Rebuilt the same day after the user's check (first version stiff, trails ugly, tiny steps): the body now comes from Mixamo sword and shield clips (slash, slash 3, slash 4, slash 5, attack), cut, blended and bent to the muse sketch by tools/sentinel-mx.mjs into clips.json. Feet stand or step instead of sliding (leg IK), wide lunge, forward dive, shield edge driven into the ground in front, blade led over the knee. New trails.js: ribbon light for blade and shield. Combo is 4.4 s with the get-up, blows from 0.34 to 3.40 s; the sheet asks 2.48 s.
- New sentinel-combo.js (Gliding Slash, Pivot Reverse Slash, Shield Edge Bash, Vaulting Crescent, Meteor Aegis; timings from hud-preview/celestra-lab/ref/sentinel-combo/) and sentinel-fx.js (blade light, shield burst, cracked ground, waves, stand-in enemy, hitstop, shake, view follows the chase).
- The shield is the Mecha Lab one (Shield 55 if none is worn); its point goes forward for the bash and the meteor fall. The sword stays the current straight sword, not the curved blade of the sketch.
- Not made: sound, input buffer / cancel / dodge rules, damage in the game.

## 2026-12-28 - [PENDING DEPLOYMENT] Handover note for Qoder: the five 3D enemies in the field
- `hud-preview/enemies-lab/QODER-pasang-musuh-3d-field.md`: how to install Puffling, Moss Hopper, Leaf Boar, Twig Imp and Lumora Behemoth in Lumora Fields. Core: the field's own `f.e.pose` drives the 3D bones, no separate animation player.
- Checked: the note's pose code ran on the real `Stage` for 10,616 ticks (Culprits and six Boss moves included): 0 NaN, field data unchanged. Nothing in the field was changed; the drawing itself is not built yet.

## 2026-12-28 - [PENDING DEPLOYMENT] Celestra Lab: each class shows only its own motions

- The melee buttons (Slash, High kick, Combo, Sweep) and the warrior motions in the list now show for the Sentinel only; Pathfinder, Arcanist and Oracle see their own class motions plus walk, run, splits, hit and fall.
- The old Mixamo Tap 1-5 / Combo5 buttons of the Pathfinder are hidden (the own basic combo replaced them).

## 2026-12-28 - [PENDING DEPLOYMENT] Celestra Arcanist gear Set 55 (Celestra Lab, waiting for the user's check)

- Science-fantasy set for Arcanist and Oracle: design approved in Flow, one Meshy run (35 credits, 710 left). Crown, armour, shoulder pylons, forearm guards, thigh boots, six rigid skirt blades.
- New code of this set only: `gear/blades.js` (rigid plates that hang, swing and are pushed out by the legs) and `gear/arcanist55-fx.js` (turning halo, floating crystal blades, rings round the forearms).
- Files `celestra-lab/gear/arcanist55*`, tools `gen3d-test/celestra-arcanist-55/tools`, 95,195 triangles. Pictures `celestra-lab/shots/arcanist-55*.jpg`.
- After the user's notes the skirt was rebuilt in code (`gear/arcanist55-skirt.js`) to match the drawing: one see-through amber layer from under the belt with eight straight armour plates on it; the Meshy blades are no longer shown. Hip guards end in a silver rim, the front V lies flat, the forearm rings are a glass hologram band inside a mechanical ring from Meshy Community (by Ev3rM0r3, CC0, free; lightened to 90k triangles, lights turned orange: `tools/ring.mjs`, `tools/ringpaint.py` -> `gear/arcanist55-ring*`). At rest only the hologram band shows on each bracer; the mechanical rings, the back circle and its crystals open only during attacks and casts. Crystals are now faceted with a lit core and turn and pulse; the back pieces float upright and trail behind her. Still open: a ragged navy patch on the outer side of both cups (missing in the Meshy mesh). Not as in the design: no visor. Not committed.
- Sets 1, 32, 42: black teeth inside the boot tops fixed (skin was hidden above the boot rim).

## 2026-12-28 - [PENDING DEPLOYMENT] Celestra Arcanist gear Set 42 (Celestra Lab, OK for now by the user)
- Set 42 added for Arcanist and Oracle: Flow design approved, one Meshy run (35 credits) from the gear-only sheet; shoulder guards are the CC0 "spallaccio cosplay gotico" from Meshy Community, dyed purple and silver.
- Files: `hud-preview/celestra-lab/gear/arcanist42*`, tools in `hud-preview/gen3d-test/celestra-arcanist-42/`, entries in `gear.js` and `celestra-lab.js`.
- Side skirts: one cloth panel per side that goes round the hip (new opt-in `wrap: true` in `gear/cloth.js`; other sets keep the old path); the drape keeps its own hem, so no loose shreds. Measured over 15 motions: largest stretch 1.8x (Sweep_Kick), at most 1.4x in the Arcanist's own motions.

## 2026-12-28 - [PENDING DEPLOYMENT] Celestra Arcanist gear Set 32 (Celestra Lab, waiting for the user's check)

- Arcanist and Oracle: "Set 32" button. Crimson, black and gold coat with standing collar, belt, split skirt with glowing red lines, boots; circlet, shoulder pads, silver forearm guards; black sleeves, shorts and gloves are second skins.
- Dress and boots: one Meshy run (35 credits) plus one Free Retry (0); both left out the small parts. Circlet, pauldron and arm guards are CC0 Meshy Community models (sources in `gen3d-test/celestra-arcanist-32/model/community-sources.txt`), recoloured to the design.
- Tools `gen3d-test/celestra-arcanist-32/tools` (`cm.mjs`, `merge.py`, then `fit.py`, `paint.py`, `export.py`, `simplify.mjs`, `bake.py`). Files `celestra-lab/gear/arcanist32*`, 65,594 triangles. Own entries only in `gear/gear.js` and `celestra-lab.js`.
- Pictures `celestra-lab/shots/arcanist-32*.jpg`. Not committed, nothing in the game uses it.

## 2026-12-28 - [PENDING DEPLOYMENT] Celestra Arcanist gear Set 1 (Celestra Lab, approved by the user)
- Arcanist and Oracle wear it: circlet, lowered hood, robe top, shoulder pads, forearm guards, belt with crystal and pouch, split robe skirt (cloth), knee-high boots; very short shorts, black sleeves and fingerless gloves are second skins. Design approved by the user in Flow (project "Celestra").
- One Meshy run (35 credits, 765 left). Tools: `hud-preview/gen3d-test/celestra-arcanist-1/tools` (`fit.py`, `export.py`, `paint.py`, `simplify.mjs`, `bake.py`). Files `celestra-lab/gear/arcanist1*`, 57,394 triangles.
- Shared files: own entries in `gear/gear.js` and `celestra-lab.js`; a cloth panel may now set its own `side` and `gap` (defaults unchanged for other sets).
- The big collar is soft now (`gear/collar.js`): it gives way when a raised shoulder brings a cap up and lies over the cap's inner edge; caps also move out up to 5 cm (`clear` in `SEAT`). Layering from a second Flow redraw (`art/blast-front-flow-ref.png`).
- Shoulder caps face outwards with the arm inside the cup, also with the arms stretched forward (user's marks): placement fitted by numbers to a Flow redraw of the Blast pose (`art/blast-pose-flow-ref.png`); they grow up to 26 % while the arm is up (`SEAT` in `gear/gear.js`, this set only). Underarm cleaned: oval armholes in `tools/bake.py`, inner top and sleeves joined in one colour.
- Pictures `hud-preview/celestra-lab/shots/arcanist-1.jpg`, `arcanist-1-motion.jpg`. Not committed, nothing in the game uses it.

## 2026-12-28 - [PENDING DEPLOYMENT] Celestra Pathfinder finisher (Celestra Lab, waiting for the user's check)

- Own keyed motion `Pathfinder_Finisher` (`poses.js`, 1.5 s): crouch, leap, arrow of light, shot down at one enemy, small blast, enemy thrown back, landing. User's choice: focused on one target, not an area around her. Button "Finisher" under Motion.
- New `hud-preview/celestra-lab/finisher-fx.js`: energy arrow, blast, stand-in target, slow charge, hit freeze, camera shake. `neck.js` keeps the eyes on the target. Video `shots/pathfinder-finisher.mp4`.
- Later the same day, after the user asked for a higher leap and the other taps: finisher leap raised (hips about 2.8 m), and taps 1 to 4 keyed after the sheet (snap, cross-step, spin fan, back salto with half twist) in `pathfinder-combo.js`, chained into `Pathfinder_Combo`. `poses.js` can now turn and flip the whole body. Buttons Tap 1 to Full combo. Video `shots/pathfinder-combo.mp4`.
- Not made: sound, input and cancel logic in the game, damage, a real enemy model. Not committed.

## 2026-12-27 - [PENDING DEPLOYMENT] Lumora Behemoth's ground and air effects in 3D (Enemies Workshop, approved by the user)

- `hud-preview/enemies-lab/behemoth-fx.js` (new) draws the lists the field code already fills (cracks, rocks, dust, waves, claw slash, giant roots, falling crystals, beam charge and rays, warning marks). `behemoth-motion.js` now also counts marks, leaves and waves on; the approved poses are unchanged (worst difference 0).
- Checked at 1440x810 and 915x412, 0 errors, all five enemies. No camera shake in the lab. Not tried on a real phone, not committed, not used by the game yet.

## 2026-12-27 - [PENDING DEPLOYMENT] Celestra Pathfinder bow combo, five taps (Celestra Lab, waiting for the user's check)

- Own bow skill set chosen by the user (not the NOVUS Rifle skills). Made so far: the basic 5-tap only: quick shot, turn shot, double shot, backstep shot, charged shot. Buttons under "From Mixamo": Tap1 to Tap5 and Combo5 (7.7 s).
- Built from Pro Longbow Pack clips by `tools/clips.mjs ... add` (new: speed per part, legs borrowed from another clip, a small turn, a chain of entries); the 20 approved Mixamo clips are byte-identical. Shot timing in `poses.js` (`STRING`), second and thicker arrow in `props.js`, eyes on the target for the taps in `neck.js` (`ARCHER`).
- Measured at release: arrow line 7 to 9 degrees off straight ahead and level, face 4 to 8 degrees off, hands 0 cm inside the trunk. The neck turns about 95 degrees from the chest. The approved Shoot was not changed (face about 33 degrees off there).
- Not made: the 4 active and 3 passive skills, arrow effects, hitstop. Picture `hud-preview/celestra-lab/shots/pathfinder-5tap.jpg`. 0 credits, not committed.

## 2026-12-27 - [PENDING DEPLOYMENT] Twig Imp plays the field's 2D motions (Enemies Workshop, approved by the user)

- `hud-preview/enemies-lab/twigimp-motion.js` (new): 11 motions on the 24-bone rig of the user's Treant (the GLB and its source have no animation). Clips and walk hop from `src/arcade-rig`; the model is turned 3/4 and every angle turns in the screen plane, as the art does. Arms start from the model's own rest pose (it already is the art's pose); swings twist the hips and chest. Claws dip under the floor (idle up to 16 cm, attack 28 cm).
- `enemies.js` and `enemies-lab.js` wire it in. No Meshy credits.
- Claw swipe is a pounce on the 3D model (crouch, 42 cm leap, 62 cm lunge, dust and leaves; same 54 frames, hit on 24). New Root burst motion from stage.js signature(imp): 4 marks, roots 13 frames apart (`twigimp-fx.js`). Checked at 1440x810 and 915x412, 0 errors. Not tried on a real phone, not committed, not used by the game yet.

## 2026-12-27 - [PENDING DEPLOYMENT] Lumora Behemoth plays the field's 2D motions (Enemies Workshop, backhand sweep approved by the user)

- `hud-preview/enemies-lab/behemoth-motion.js` (new): 11 motions on the model's own skeleton, timed by the real `src/arcade-rig/behemoth.js`. `enemies.js` and `enemies-lab.js` wire it in and turn the boss 36 degrees to the camera.
- Backhand sweep is an arc round the shoulder (`backhand()`): wound across the chest, elbow first, flung out at the side. A per-frame collision push shook and a forward offset looked like a straight punch; both are gone. Arm touches the thigh in 2 of 52 sampled frames.
- Seen: the claw passes higher mid-sweep than in 2D; in Slam and Hook the upper arm still touches the front thigh. Missing: slash light, ground cracks, dust, shockwaves, rage shards.
- Also in this round: Moss Hopper wings and antennae, and modelled mouths for Puffling and Leaf Boar.
- Lab checked at 1440x810 and 915x412, 0 errors. Not tried on a real phone, not committed, not used by the game yet.

## 2026-12-27: Celestra Pathfinder Set 55 in the Celestra Lab [PENDING DEPLOYMENT]
- Own Meshy model (35 credits, 800 left), 11 loose pieces: winged tiara, breastplate, shoulder guards, forearm guards, belt with pouches, engraved front plate, back and side hip plates, boots with knee plates. Tools: `hud-preview/gen3d-test/celestra-pathfinder-55/tools`.
- `gear/holo.js` (new): see-through hologram skirt at the back only, moving lines of light, hangs as cloth through `cloth.js`. The visor is a separate glass piece.
- White flash in the armpit fold fixed for Sets 42 and 55 (`FOLD` in `gear.js`).
- Checked: stand, shoot, walk, run and dodge keep the skirt within 2 mm of the leg volumes; Combo5 has about 1% of frames with up to 37 mm.
- 2026-12-28, after the user found it less rich than the drawing (no credits): shoulder guards about 20% larger, side hip plates flared, trims repainted as real gold, waist lines cyan again, stones and light lines built as raised shapes (`tools/trim.py` -> `gear/pathfinder55b.*`), gold hem and side stripes on the shorts. White reflection on a plate seen edge-on reduced. Skirt against the leg volumes: up to 2 mm in stand, shoot, walk, run, dodge and side split; Combo5 60 mm in 1% of frames, high kick 67 mm in 5%, front split 22 mm in 10%.
- 2026-12-28, user asked for a wider back skirt: each hologram panel 25 -> 35 cm wide at the hem (`gear/holo.js`). Deepest point in a leg volume: run 8 mm, dodge 14 mm, Combo5 48 mm (1% of frames), high kick 54 mm (7%), front split 25 mm (11%).
- 2026-12-28, skirt rebuilt after the Flow drawing because the user found the shape too different (replaces the wider skirt above): full hip width at the top, 29 cm to each side at the hem, down to 29 cm above the floor, wrapped round to the sides, paler cloth, gold outer edge (`tools/holo.py`, `gear/holo.js`). Hip wings flared 8 cm and 20% deeper (`tools/fit.py`). Deepest point of the skirt in a leg volume: walk 0, shoot 19 mm, run 21 mm, front split 15 mm, Combo5 41 mm (2% of frames), dodge 65 mm (5%), high kick 67 mm (6%).
- 2026-12-28, the user gave another drawing for the skirt (`art/skirt-reference-S55.webp`), which replaces the panels above: three pointed feathers per side, 15% wider than drawn, traced by `tools/feather.py`, built by `gear/holo.js`. `gear/cloth.js` got an option `leg`: the feathers follow 40 to 60% of the thigh's swing. The hip wings are now pieces of their own (`flankL`, `flankR`) weighted to the thigh bones. Deepest point of a feather in a leg volume: stand, shoot, walk, side split 0; run 32 mm (4% of frames), Combo5 58 mm (2%), high kick 55 mm (5%), dodge 64 mm (8%), front split 32 mm (13%).
- 2026-12-28, S55 on the user's request: the back hip plate is gone, the feathers now start under the belt and lie over the shorts, and the hip wings are bent in close to the thighs (`tools/fit.py`, `tools/feather.py`). The lining of the front plate is black. Deepest point of a feather in a leg volume: stand, shoot, walk 4 mm; side split 5; run 29 (2% of frames over 15 mm); Combo5 62 (1%); high kick 51 (4%); dodge 52 (8%); front split 17 (3%).
- 2026-12-28, S55 hip wings rebuilt: the user found Meshy's plates boxy, so `tools/trim.py` now builds long oval plates (32.5 cm) round the side of each thigh, 12 mm or more from the skin, with a gold rim, a light line and raised gold feathers, weighted to the thigh bones. Meshy's `hips` piece is not used any more.
- 2026-12-28, S55 back to the approved drawing (`art/design-S55.jpg`), which replaces the feather skirt, the oval wings and the missing back plate: Meshy's own back plate and hip wings (wings still on the thigh bones), two long see-through back panels and a front cloth with gold vines (`tools/panels.py`, `gear/holo.js`), front cloth hung on the groin plate (`hang`, `drag`, `push` in `gear/cloth.js`), chest plate higher, pauldrons smaller, darker brass, brown pouches, no bloom from the cloth. The former version is in `gen3d-test/celestra-pathfinder-55/feather-version/`. Pathfinder shoulders loosened for stand, walk, ready and run (`LOOSE` in `celestra-lab/neck.js`): they were still (0-2 degrees) and pulled up. Clipping of the cloth against the leg solids: run 50 mm in 17% of the frames, combo 68 mm in 2%, high kick 59 mm in 3%, stand, walk and shoot 0. Compare `art/design-vs-lab-S55.jpg`. 0 credits. Approved by the user on 2026-12-28. After that, on request: the skirt is lit like the armor (`gear/holo.js`): vines in the same polished gold, brighter teal cloth, no running lines, bands or flicker. The user then found it flat like a sticker lying over the plates: the back panels now come out from under the hip plate and wings, all panels have modelled folds, the front cloth curves round the thighs, the outer edges have a gold hem, and the cloth is denser where a fold turns away (`shape` in `tools/panels.py`). Clipping: run 36 mm in 11% of the frames, dodge 45 mm in 6%, combo 37 mm in 3%, high kick 61 mm in 3%, side split 40 mm in 7%, front split 51 mm in 28%, stand, walk and shoot 0. The front cloth no longer ends at the tip of the groin plate: it runs up behind it to the belt, gold hems included, and turns with the plate. On request the skirt now billows with motion and wind (`flutter` in `gear/cloth.js`: swinging gusts and a ripple to the hem; the lab's wind slider sets the strength), receives shadows, and its gold lines throw them. The studio lamps are capped on the thin cloth, which had blown out to white. Clipping: run 33 mm in 2% of the frames, dodge 70 mm in 5%, combo 51 mm in 1%, high kick 58 mm in 5%, front split 60 mm in 34%, stand, walk, shoot and side split 0. Then, the user finding the skirt narrowed by the tuck under the plates: the back panels again wrap round the hips to the side, pointed hem kept (`shape` in `tools/panels.py`). Clipping now: run 44 mm in 8% of the frames, dodge 64 mm in 6%, combo 56 mm in 2%, high kick 58 mm in 5%, front split 65 mm in 32%.

## 2026-12-27 - [PENDING DEPLOYMENT] Celestra Pathfinder gear Set 42

- Celestra Lab: Pathfinder now has Set 42 (hood with circlet, breastplate, pauldrons, lower plates, forearm guards, belt, hip plates, thigh holster, knee plates, greaves, shoes) over a dark violet suit, short tight shorts, gloves and over-knee socks.
- Made the Sentinel way: the sheet drawn with every piece apart, one Meshy run (35 credits), 18 loose pieces fitted by `gen3d-test/celestra-pathfinder-42/tools`.
- Meshy left out the visor of the design. Hair is held inside the hood for this set only.
- After the user's check: two back panels (the hip plate turned to the back) cover the seat, hip plates and belt sit close to the body, and the shorts have a pointed girdle and violet side piping. No Meshy credits.
- Hood: a glowing violet cord (real geometry) round the face opening and along the hem. A new belt with a violet crystal buckle and a split assassin skirt are drawn in Flow.
- Belt and skirt in the lab (`pathfinder42b`, second Meshy run, 35 credits): crystal buckle in front, small crystal behind, throwing knives, two hip panels, two front panels, two coat tails. They replace the metal hip plates, the back panels, the old belt and the thigh holster.
- Coat tails and front panels of Set 42 move as cloth (`celestra-lab/gear/cloth.js`): weight, air, and thighs, shins and hips as solid parts. The cloth is heavy and calm: a leg lifts a panel but never throws it, and it starts fresh when a motion starts over.
- Fixed the relief of all right-hand pieces of Set 42 (knee, greave, shoe, forearm, shoulder, skirt): the normals were flipped when the relief was baked, which gave a blotchy shine.

## 2026-12-27 - [PENDING DEPLOYMENT] Celestra Pathfinder gear Set 32 (Celestra Lab, waiting for the user's check)

- One Meshy run (35 credits, balance 940). New files `gear/pathfinder32*` and `pathfinder32b*`, tools in `hud-preview/gen3d-test/celestra-pathfinder-32/tools`.
- Meshy made the hood, vest, belt and over-knee boots but left out the shoulder pads, forearm guards and eye visor. Pads and guards are the Set 1 shapes painted dark green; there is no visor yet.
- After the user's check: elf ears hidden under the hood, high turtleneck collar, back hair kept inside the head, so no skin or hair comes through (checked on lab pictures, standing and in motion).
- Hood follows the head at the top and the chest at the drape; hair is pressed under it (`HELM`). Checked standing, running, shooting, dodging, high kick and split.

## 2026-12-27 - [PENDING DEPLOYMENT] Celestra Pathfinder gear Set 1 (Celestra Lab, waiting for the user's check)

- The user approved the sci-fi designs for Sets 1, 32, 42 and 55 and one Meshy run (35 credits, balance 975) for Set 1.
- New files `hud-preview/celestra-lab/gear/pathfinder1*`, made by `hud-preview/gen3d-test/celestra-pathfinder-1/tools` (fit.py, export.py, paint.py, simplify.mjs, bake.py). Goggles with headset, vest with lowered hood, belt and pouches, shoulder pads, forearm guards, thigh strap, boots; shorts, sleeves and gloves are second skins.
- Own entries only added to `gear/gear.js` (SOFT, HIDE, FILES) and `celestra-lab.js` (SETS). Checked standing, running, shooting, dodging, high kick and split.
- Seen, not from this set: white patches at the groin in High Kick and at the armpit in Shoot also show on the bare body.

## 2026-12-27 - [PENDING DEPLOYMENT] Leaf Boar skeleton plays the field's own 2D motion (Enemies Workshop)
- `public/assets/enemies3d/boar/boar_rig.glb`: 16 bones (root, hips, spine, chest, neck, head, jaw, tail and four 2-bone legs flu/fll, fru/frl, blu/bll, bru/brl), translation-only, baked from `boar.glb` by `hud-preview/enemies-lab/rig_enemy.py` + `boar/rig.json`. 1,273,716 bytes.
- `hud-preview/enemies-lab/leafboar-motion.js` (new): re-states `src/arcade-rig/boar.js` `act()` — the charge windup (pawing, head low, coiled), the charge gallop and the head-butt, the walk gait with its plant calibration (`f.gp += f.vx/(K*z)/(4R)`), the idle micro-behaviours, the hit/limp flail, the landing spring — plus the four-leg 2-bone IK turned into bone angles, and the same for `CLIPS.boar` (atk, hit, launch, air, air2, crash, down, dead, spawn). Built from the `field-motion.js` makers only; clip data, size and timings read from the running field (`window.ArcadeEnemies.CLIPS.boar`, `T.boar.size`), nothing hand-copied.
- The 25 deg bone cap is the whole story of this rig: the sprite's front limb is 119 art px (hip 108 above the hoof, a 42° rest fold) while the model's chain is 140.6 px (hip 138 above, nearly straight), so the art's crouches ask for up to −68° of thigh and +134° of knee. Spending the budget on the thigh first left the knee aiming at a spot the shin was never pointed at, so the two turns are now shared by a bounded descent that walks the hoof closest to the art's spot without ever running a joint back past its own rest — that keeps the knee bending the side the art bends it.
- Foot lock: `legAngles` also reports how far the lowest hoof ends up under the floor and `poseBones` rides the body up by that much. It has to go on `hips`, not `root` — every vertex of `boar_rig.glb` hangs off `hips` (joint 0 carries no skin weights at all, so the root bone moves the hierarchy and nothing else). Standing gaits need 6 cm or less and stay clean (hoof min +0.020 m); the charge crouch, the swing and the death flop ask 23–29 cm, so the lift is capped at 14 cm and they keep a 6–13 cm dip rather than floating at standing height with coiled legs. `air`/`air2`/`down` carry the field's own `pose.fl`, which the workshop clamps at actor level with `toGround()` (`enemies-lab.js:232`), so they render exactly on the floor.
- Checked in the workshop (headless Edge at 915x412, 0 console errors): 12 motions, all 16 bones, no bone past 25.0°, no NaN in any frame. Walk plant over the moving frames: hind hooves slide 0.0–0.6% of a 22 cm stride, front hooves 10–27% (2–3 cm of skate) — the residual of the cap against a limb the model makes 18% longer than the sprite draws it. Side by side against the 2D card: `shots/rig-boar-{mlaku,langkah,ngerempet,slam,ngoyak,keno,mati,ndheprok,mabur}-*.png`, grouped 2x in `shots/cmp-boar-{1,2,3}.png`. The 3D reads longer-legged and less hunched than the card at every crouch, which is the cap, not the mapping.
- Not committed, and nothing in the game uses it: the field still draws the 2D sprite. Next: the same treatment for the Behemoth.
- Later the same day, after this measurement: `boar/rig.json` was re-baked with the four foot bones (`flf`/`frf`/`blf`/`brf`), so `boar_rig.glb` is now **20 joints / 1,550,628 bytes**, and `leafboar-motion.js` moved from the single 25 deg cap plus body lift to **per-joint caps** (`u 62 / l 115 / f 110`, spine 25, hips 60) with the IK carrying the art's **ankle displacement in metres** instead of its angles, the foot bone taking the pastern and `floorLift` handling throat/belly/chin. That is what the 16-bone chain made impossible: the model's front limb measured 140.6 art px against the sprite's 119.3 (ratio 1.18), while the 20-bone bake lands at 123.7 (1.04) front and 127.7 vs 117.8 (1.08) hind.
- `hud-preview/enemies-lab/RIGGING_PLAYBOOK.md` (new) and `.qoder/rules/enemies-lab.md` (same rules, auto-loaded): the pipeline, bone naming and the biped / quadruped / six-leg chain templates, the leg proportion rule with the Boar numbers above, the joint cap defaults, the checklist before reporting, and the scope split — Qoder builds rig + walk + idle and stops, attack/hit/feel belongs to Opus.

## 2026-12-27 - [PENDING DEPLOYMENT] Moss Hopper skeleton plays the field's own 2D motion (Enemies Workshop)
- `public/assets/enemies3d/hopper/hopper_rig.glb`: 20 bones (root, hips, abdomen, chest, head, jaw, aN, aF, and six 2-bone legs n1-n3 / f1-f3), translation-only, baked from `hopper.glb` by `hud-preview/enemies-lab/rig_enemy.py` + `hopper/rig.json`. 1.2 MB.
- `hud-preview/enemies-lab/field-motion.js` (new): the playback every enemy shares — the clip sampler (engine.js enemyTick), the soft spring, the jig springs, the root pose chain and the sprite rig box. Each enemy module is built from these makers, so the next creature only writes its own layers.
- `hud-preview/enemies-lab/hopper-motion.js` (new): re-states `src/arcade-rig/hopper.js` `act()` (claw combo, leap crouch and hop, walk gait, idle micro-behaviours, landing spring, limp flail) plus the six-leg 2-bone IK turned into bone angles. Nothing is hand-copied: clip data, size and timings come from the running field (`window.ArcadeEnemies.CLIPS.hopper`, `T.hopper.size`).
- `enemies-lab.js` picks the module per enemy from the new `fieldMotion` key in `enemies.js` (a `FIELD_MOTION` registry), so the Puffling and the Hopper share one page. Renamed: `motion-from-2d.js` → `puffling-motion.js`, the old `puffling-motion.js` (only the hit flash) → `hit-flash.js`.
- Tick order now matches the field exactly (clip pose + soft spring → drive → act → markTick last, `stage.js:496-500`), and every bone angle is wrapped to ±180° so blending between two ticks does not spin a folded leg backwards.
- Checked in the workshop (headless Edge at 915x412, 0 console errors): 13 motions, all 20 bones, no angle past ~132°; leap apex py -453 = -sin(π·0.3)·560, claw travel 460 = the field dash distance, spawn px 189. Pictures `hud-preview/enemies-lab/shots/rig-hopper-*.png`. Clicked through all five enemies, every show/view button and Play all with the field layers off: 0 console errors, and the boss/twig/boar still use their own GLB clips. The Puffling was re-checked after the split (0 errors) and one bug was found and fixed: `capHi` in `puffling-motion.js` never returned the pose, so every clipped Puffling motion came out empty.
- Left out on purpose (workshop only): the FX layers (cutFx, dust, leaf, shake, gust), enrage, and the auto-rush while walking, which runs as a treadmill. The field still draws the 2D sprite; nothing in the game uses the GLB yet. Not committed. Next: the same rig for the Leaf Boar.

## 2026-12-27 - [PENDING DEPLOYMENT] Celestra Sentinel gear Sets 32, 42 and 55 (Celestra Lab, approved by the user: "Wis cocok")
- Designs follow the game's own art (`public/assets/celestra/defcelestrawarriorlv32/42/55*.png`), cut slim, with groin plate and back skirt; approved in Flow. One Meshy run per set (3 x 35 = 105 credits, 1,010 left)
- Every part is its own piece on its own bone: helmet, breastplate, belt, shoulder dome and lower plate (S55 also a wing), forearm guards, hand plates, hip plates with back skirt, groin plate (new bone `Front`, swings with the leading leg), knee plates, greaves, shoes. About 54,000 to 58,000 triangles per set
- Tools for all three: `hud-preview/gen3d-test/celestra-sentinel-32/tools/` (`sh run.sh 32|42|55`, places in `sets.py`). By script: S55 back scales (the model came back smooth), smeared emblems on the back of S32 removed, S42 shoulder spikes shortened
- Lab: new set buttons; hair under the closed S42 helmet is pressed into the shell. `tools/poke.js` counts, without pictures, the pixels of skin, cloth or hair that come through the plates: 16 Sentinel motions, mostly at or below the approved Set 1. Other three classes unchanged
- Collars of S42 and S55 set to the height of Set 1 and S32 (within about 1 cm; the user saw necks of different length). Picture `shots/sentinel-collars.jpg`
- Upper arms no longer look shrunken (all four sets): the sleeve had been sunk 13 mm into the arm to stay inside the shoulder plates; now full thickness, only the covered top of the shoulder sinks. Set 1 shoulder lower plate and forearm guard widened a little. Picture `shots/sentinel-arms.jpg`
- Not checked yet: the blade against the new plates (`tools/blade-test.js`). Picture `hud-preview/celestra-lab/shots/sentinel-32-42-55.jpg`

## 2026-12-27 - [PENDING DEPLOYMENT] Celestra Sentinel gear Set 1 (Celestra Lab, approved by the user)
- Five slots on the Sentinel, each can be taken off: Helmet (winged tiara), Armor (breastplate, shoulder plates, black sleeves), Gloves (forearm guards, leather gloves), Pants (tight black shorts, belt, hip plates, back skirt), Boots (above the knee). Design chosen by the user: `hud-preview/gen3d-test/celestra-sentinel-1/art/flow-C.png`
- Hard plates: one Meshy run (35 credits), cut and fitted by `hud-preview/gen3d-test/celestra-sentinel-1/tools/` (`sh run.sh`), 50,316 triangles, color and normal maps 2048. Shorts, sleeves and gloves are a second skin made from the body in `hud-preview/celestra-lab/gear/gear.js`
- Changed after review: shoulder plates go with the upper arm; back skirt shortened and narrowed as in design C
- After the approval a hinged, hollow shoulder plate was tried; the user chose to go back to the approved one (2026-12-27)
- Then the breastplate and shoulder plates were made again with the shoulder plates apart from the start: Flow picture `art/flow-gear-apart.png`, one Meshy run (35 credits), tools in `hud-preview/gen3d-test/celestra-sentinel-1b/`. Dome and lower plate each turn on their own shoulder joint, the breastplate only goes with the trunk, the belt is a raised part of its own on the hips. The user keeps it ("wes cukup") to save credits, with one remark: shoulder plates and forearm guards look too rich for a level 1 set
- Studio light in `look.js` (approved by the user 2026-12-27: "Wis cocok"): warm and cool back lights with a rim on both sides, dark gradient behind the hero, and a drawn photo studio that only the gear mirrors, so gold shines, white stays satin. Switch "Studio shine" in the Look panel, off = the approved look before. 0 credits
- `hair.js`: ponytail locks now start below the fringe; before, their cut-off ends showed as cracks from above
- Known gap: a small slit can show at the armpit when the arm is raised very high
- Not committed. Nothing in the game uses it yet.

## 2026-12-27 - [PENDING DEPLOYMENT] Moss Hopper and Leaf Boar 3D models (Enemies Workshop, approved by the user)
- `public/assets/enemies3d/hopper/hopper.glb` and `boar/boar.glb`: 2,968 triangles each (limit 3,000), texture 1024, 1.37 m and 1.65 m (heights are estimates). Shape from Meshy (20 credits each) from views drawn in Google Flow after the 2D field sprites; colour and normals baked by `hud-preview/enemies3d-work/tools/bake_mob.py`.
- No skeleton or motions yet. Not used by the field.

## 2026-12-27 - [PENDING DEPLOYMENT] Lumora Behemoth 3D model and Enemies Workshop (shape approved by the user, motions not yet)
- `hud-preview/enemies-lab/enemies-lab.html`: workshop page for the five Stage 1 enemies, laid out like the Celestra and Mecha workshops. Only the boss has a 3D model; the others show the 2D sprite and "3D model not made yet".
- Boss model `public/assets/enemies3d/lumora_behemoth/lumora_behemoth.glb`: 14,800 triangles, texture 1024, 24 bones, 1.3 MB. Bark darker with deeper cracks, crystals with dark facets, closer to the 2D sprite. Built by `hud-preview/enemies3d-work/tools/build_behemoth.py`.
- User's decision: once all bosses and mobs are 3D, their motions must match the existing 2D field animations. Plan: `hud-preview/enemies3d-work/motion-plan.md`. Idle, Slam and Roar are temporary.
- Not committed. Nothing in the game uses it yet.

## 2026-12-27 - [PENDING DEPLOYMENT] Celestra Lab presentation pass (approved by the user: "Wis cocok")
- New `look.js`: warm key, cyan back light and rim, soft fill and ground shadow; two-step toon shading patched into the existing materials (textures kept); outline width in one slider; small bloom for gems, lightning and burning swords only. Panel "Look" with switches (all off = old look) and sliders, kept in the browser.
- New Sentinel idle `Sentinel_Idle` (`poses.js`): weight on one leg, hip tilted, sword raised, breathing every 3.6 s. 14 weapons checked in it with `tools/blade-test.js`: no cuts.
- Measured on the PC (GTX 1050): 6.3 ms per frame before, 7.4 ms after. Not measured on a phone. Seen, not changed: white streak at the collar (armor model, `gear/`). Pictures `shots/look-before.jpg`, `look-after.jpg`. 0 credits, not committed.

## 2026-12-27 - [PENDING DEPLOYMENT] Celestra Sentinel and Pathfinder, softer joints, living neck, Mixamo motions (Celestra Lab, approved by the user)
- Two more female classes on the same body: Sentinel (sword, gold ponytail, lean athletic muscle from `muscle.js`, not bulky) and Pathfinder (bow, short green hair, slim). Own Stand, Walk and Attack / Shoot in `poses.js`; training sword and bow in `props.js`, on/off with "Training weapon". All four female classes are done now.
- Arms and knees: `twist.js` spreads the turn of the arm along its length and keeps elbow and knee thick when they bend. `guard.js` leads hands and forearms around the trunk, also while one motion fades into the next (checked on 182 pairs: 24 cm inside before, 0.1 cm now).
- Neck: `neck.js` lets the head move a moment before the chest, keeps the eyes on the target, tilts with the shoulders and pushes the neck forward in fast moves. Settings in `FLOW`. In Mixamo and Mecha Lab motions the shoulders now follow the arms (`girdle` in `celestra.js`).
- Hands (later the same day, reported and then approved by the user): `fingers.js` gives each finger its own three joints and closes the hand around a handle (`HOLD`), so sword and bow lie in the palm instead of going through the fingers; the arrow now passes above the hand. Deepest skin contact with the handle 2 mm. Gloves must use these finger bones too. Known: the sword tip brushes a leg for a moment at the end of Mixamo Slash and of Sentinel Attack.
- Sentinel gaze (same day, look not approved yet): in her sword motions the face stays on an enemy straight ahead, leans with the swing and keeps small movements when still (`GAZE` in `neck.js`). Ready now uses `sword and shield idle (4)`, the old clip looked 120 degrees aside. In Run the blade is held lower so that it does not cross the face (`CARRY` in `celestra.js`).
- Weapons for the Sentinel (same day, provisionally approved by the user: "insyallah cocok"): `arms.js` loads the finished Mecha Lab weapons live (11 swords, 3 axes, 5 shields; no copies), scaled 0.62 to 1.0 for her hand, one hand each; new "Weapon" section on the page. `steer.js` (rewritten after the user saw the blade in the thigh) knows the real outline of each weapon and points on skin and armor, and leads the blade past legs, trunk and head with wrist and shoulder; Attack got two passing poses (`SU`, `SR` in `poses.js`), axes are held lower. Exact test `tools/blade-test.js`: all 14 weapons, 8 Sentinel motions and 4 changes between motions, 0 cuts (before: up to 9 of 44 frames in Attack). Left: a small twitch of the hand with Sword 1A in Run; shields move away from the body, a short touch is left in about 1 to 3 % of the frames of the strikes (up to 9 % with Shield 32 in Attack; Shield 42 was made smaller after the measurement). Open: the pauldrons of Set 1 do not follow the upper arm yet (`gear/`, session Celestra Gears). Picture `shots/sentinel-weapons.jpg`.
- 20 Mixamo motions, five per class, in `clips.json` (513 KB), made by `tools/clips.mjs` from `tools/clip-list.mjs`; buttons under "From Mixamo". New packs from the user's Mixamo account: Pro Longbow Pack, Longbow Locomotion Pack. The zip files in `3D-motions/packs` are not ignored by git: do not commit or publish them.
- Checked: all 70 motions without errors. Known gaps: Arcanist and Oracle share the Mixamo Walk and Run, sword and bow can still touch the body, in Arcanist Cast hair crosses the throat for a moment, eyes and mouth are painted, no spell effects. Not made yet: male body.
- Pictures in `hud-preview/celestra-lab/shots/`. 0 credits spent. Not committed. Nothing in the game uses it yet.

## 2026-12-27 - [PENDING DEPLOYMENT] Celestra female base body, Arcanist and Oracle (Celestra Lab, approved by the user)
- New workshop page `hud-preview/celestra-lab/celestra-lab-3D.html`: Celestra elf base body, female, 49,492 triangles with ears (hair 12,900 to 19,300 extra), own skeleton that plays the Mecha Lab motions, moving hair in 5 styles and 9 colors, side and front split. Nothing in the game uses it yet.
- Arcanist (mage) and Oracle (summoner) share the same slim body (user's rule). Only face, hair, hair color and posture differ: Arcanist = `face-female.png`, long silver hair; Oracle = `face-oracle.png`, pink twin tails with silver rings. Own Stand, Walk and Cast for each in `poses.js` (`CLASSES`, `POSE`).
- Checked: all 44 motions on both classes without errors. Known gaps: eyes and mouth are painted (no blinking or talking), small dark outline scratches near the shoulder in side close-ups, no spell effects. Not made yet: Sentinel, Pathfinder, male body.
- Pictures `hud-preview/celestra-lab/shots/arcanist-oracle.jpg`; Flow references in `hud-preview/gen3d-test/celestra-female/art/`. 0 credits spent. Not committed.

## 2026-12-27 - [PENDING DEPLOYMENT] Game characters and weapons synced with the latest Mecha Lab
- The field, city and live app now wear the sculpted gear from the Mecha Lab: Warrior Sets 1, 32, 42, 55 and Tyrant 55, Technician Sets 1, 32, 42 and 55, the sculpted bare Warrior/Ranger bodies (Technician keeps its body and uses the Ranger clawed boots), and the 18 sculpted weapons (Axe 32/42/55, Sword 1A-1D/32, Rifle 1/32/42/55, Launcher 32/42/55, Shield 1/32/42). `SHOP` in `mecha-lab/solid.js` and `mecha-lab/weapons/library.js` is now true on every page except `/hud-preview/backups/`; `?solid=0` still turns the bodies back to the built sets (weapons stay sculpted). Before this, the field/city/live app used old built Warrior/Technician bodies and old weapons; only Ranger sets were already new in the field.
- `hud-preview/city/combat-files.js`: preload list now includes the default solid bodies/bare sets (`warrior0`, `warrior42`, `ranger0`, `ranger32`, `technician32`, High or `-low` by `gfx`) and the default sculpted weapons (`axe42`, `gun42`, `gun32`), skipped when `?solid=0` for the solids. Old field PNG/WAV entries stay (WebP/MP3 copies).
- Committed with the needed Mecha Lab work from the working tree (`mecha.js`, `weapons/hold.js`, `weapons/shields.js`, `weapons/sculpted.js`, `lab.js`) and `public/assets/arctron/mecha/solid/*`, `public/assets/arctron/mecha/weapons/*`. Originals in `public/assets` were not overwritten.
- Headless Edge (SwiftShader, muted, temp profile) at 915x412 dpr 2 Mobile: `field-warrior-high`, `field-ranger-high`, `field-technician-high`, `field-team-high`, `field-warrior-low`, `city-high`, `city-low` all ready with 0 console errors and 0 failed requests; screenshots + `perf-results/char-align/summary.json`. Field screenshots show new purple Warrior 42 + new axe, new Ranger 32 + gun, new Technician 32 + gun, all three in team; city shows new Warrior 42 hero (High and Low). Main app dev preview `/?combat3d=1` at 1280x720 (the sandbox flag only exists in DEV): new Warrior 42 + new Shield 32 loaded, 0 errors (`perf-results/char-align/main-combat-preview.png`, `main-preview.json`). Not tested on a physical phone; `?solid=0` fallback was not screenshotted.
- Still old: city NPC/crowd baked sheets `public/assets/arctron/mecha/people/*_stand|walk.webp` (Dec 24, old bodies; city hero is live 3D new). Sword 42/55, Shield 10/55, blood/lava 55 and tower remain old by design (not in `SCULPTED`). Known cost: the default new 3D bodies + weapons are larger downloads; preload now fetches them in the background from the city.
- Test/tool artifacts: local Express (`:4011`) and Vite (`:5175`) were only for checks and were stopped after; temp browser profiles removed. No push/deploy done for this entry.

## 2026-12-26 - [DEPLOYED] Phone landscape combat HUD (branch hud/phone-landscape, layout only)
- Phone landscape only (`max-height: 500px` + landscape, `.st.phone-land`; desktop/tablet untouched): top-left stage pill `1-x` opens the 1-1..1-5 list; top-right only `x2` + pause; Low/Medium/High graphics, Sound and City moved into the pause menu (`src/arcade-rig/stage-ui.js`, `hud-preview/city/arctron-combat.js` adds `City` to `.pmenu [data-n=extra]`). Party panel is 3 compact portraits + HP bars, EXP/CRD on one small line below; all visible HUD text >= 15px; safe-area notch respected; centre 50% of the screen kept free of HUD.
- Culprit found becomes a small top-centre toast (Fight / If strong / Avoid), hides itself after choosing. Chosen policy is remembered in localStorage `focus-rpg-culprit-policy`; default `If strong` preselected, 2600 ms fallback, next culprits auto-apply and only show a passive `Culprit found · <choice>` toast for 1400 ms. Touching a choice cancels the fallback timer; co-op keeps the original modal ask.
- Camera (`src/arcade-rig/stage.js`): in phone landscape the hero is anchored at ~40% from the left (`x = st.wx + 0.22 / (q * K)`, `q = proj(this.z)`, `K = 2 / VIEW * z`, camera lerp 0.35); joystick is faint at rest (`opacity .16`, `auto .14`) and `.95` while touching; enemy/hero name labels get `.hit-hud` and hide when they collide with the HUD or the top band.
- Screenshots: `hud-results/before-915x412.png`, `hud-results/after-915x412.png`, `hud-results/before-800x360.png`, `hud-results/after-800x360.png` (physical PNG at dpr 2). Headless Chrome mobile probe at 915x412 and 800x360: 0 console errors, hero head at 0.381 / 0.394 of screen width, no HUD text under 15px; desktop 1280x720 regression: no `phone-land`, old top bar/graphics/sound/City layout intact. Not tested on a physical phone; headless emulation is only a proxy.
- Test APK: `apk-test/focus-rpg-hud-test.apk` (4,522,446 B, SHA-256 `057d69b5a2961b2990310d58ef19853873df711590b474943165c0b5dd54d57e`), release minify + debug key, built on top of `perf/loading` `de6a192`; APK local only, not uploaded. Deployed 2026-12-27 to production (PM2 `focus-rpg` restarted, live page verified: `phone-land` active at 915x412, 0 console errors). Game/combat logic, `jobs.json`, `hud-preview/skill-lab/` and original `public/assets` untouched.

## 2026-12-27 - [PENDING DEPLOYMENT] 3D fire on Sword Blood 55 A and Lava 55 A
- Flame ribbons that twist up the blade, licks, embers and a soft glow, in the style of a Sketchfab example the user chose ("Sword Magic effect" by tamminen; only looked at, nothing downloaded). Our own code in `hud-preview/mecha-lab/weapons/fire.js`, one draw call, about 3,000 triangles; the blade carving stays visible; lava flows and blood beats on the steel. Shows on every page that uses the Mecha Lab weapons. Starts just above the guard and reaches past the tip. Approved by the user 2026-12-27 ("Wis cocok"). Two earlier fires (flat sprites, then a CC0 camp fire volume) were rejected. Checked in Gear Library (laptop and phone size) and Mecha Lab; not on a real phone, field or city.

## 2026-12-27 - [PENDING DEPLOYMENT] Sword 32 with living electricity
- The stiff lightning of the model is cut off; `hud-preview/mecha-lab/weapons/electric.js` draws moving bolts, sparks, glow and power running to the tip. The steel is darker real metal. Shows on every page that uses the Mecha Lab weapons. The files from before are in `hud-preview/backups/sword32_before/`. Approved by the user.

## 2026-12-27 - [PENDING DEPLOYMENT] 3D shards and Arcanite (workshop only)
- Eleven shards (5 elements, 6 rarities) and eight Arcanite stones made from code, no model files: `hud-preview/library-gears/crystals.js`, at most about 2,000 triangles each. The Arcanite signs float inside the stone as moving holograms, traced from the old pictures. In the Gear Library under Items. Approved by the user; the game still shows the old pictures.

## 2026-12-27 - [PENDING DEPLOYMENT] 3D ores and mining batteries (workshop only)
- Five ores (Ignis, Kryos, Virel, Zephra, Umbrix) from one CC0 rock and batteries S, M, L from one CC0 tube, tinted by code: `hud-preview/library-gears/props.js`, files in `public/assets/arctron/props/` (about 1.4 MB together). New group Items in the Gear Library. Approved by the user; the game still shows the old pictures.

## 2026-12-27 - [PENDING DEPLOYMENT] Gear Library page (workshop only)
- `hud-preview/library-gears/library-gears.html`: all weapons, shields, bows and armor sets by race, type and level, one 3D model at a time; `?item=axe42` opens one. Models come live from the Mecha Lab (`WEAPONS`, `SETS`), nothing is copied; new items show up by themselves. Bows are under Celestra; Bionex is still empty.
- Marks for not approved or old looks are in `NOTE` in `library-gears.js`. Small pictures `thumbs/<id>.webp` are fixed pictures: make a new one (`__lib.thumb(item)` in the console) when a model changes its look.
- Checked: all 42 items open, Ranger 42 looks the same as in the Mecha Lab, phone sizes 390x844 and 844x390 (browser only, not on a real phone). Not committed.

## 2026-12-27 - [PENDING DEPLOYMENT] 18 realistic weapons in the Mecha Lab (approved by the user)
- Axe 32, 42, 55, Sword 1A-1D, 32, Rifle 1-55, Launcher 32-55, Shield 1, 32, 42: free CC0 models from Meshy Community, original colours and metal, no black line, 10-27 thousand triangles, about 1 MB each. The carving of the heavy model is kept in a normal map.
- `mecha-lab/weapons/sculpted.js` (new loader, holds the grip points of the guns), `library.js` (list SCULPTED), `shields.js` (sculpted plates). Axe 55 lost its cartoon paint; the old one is in `gen3d-test/weapons/axe-55/cartoon-old/`.
- Sword 42 (Azure Circuitblade, silver metal, the sign on its lamp replaced by a plain blue stone) and Sword 55 (Fantasy Lightning Scimitar) added the same day, CC0 (approved by the user).
- Shield 10 (Claw Shield) and Shield 55 (Crimson Core Shield, brown metal made silver) added the same day, CC0 (approved by the user). The field, city and live app code use the sculpted weapons too since commit d3391d5 (see the entry above); the look of Swords 42/55 and Shields 10/55 there is not checked.
- Sword Blood 55 A (`sword55a`, Deamon Sword 003) and Sword Lava 55 A (`sword55b`, Legendary Inferno Greatsword) added the same day, CC0, 15 thousand triangles (approved by the user). The old `blood55` and `lava55` stay next to them (user's decision).
- Tower Reactor (`tower1a`, Teal Standalone Sci-Fi Mech Power Reactor) added the same day next to the old `tower`, CC0, 24 thousand triangles, 1.4 MB, its light breathes (approved by the user).
- Bows 1 (Pathfinder), 32 (Hells bow), 42 (Futuristic Bow), 55 (Azure Crescent) added the same day, CC0, 13-14 thousand triangles (approved by the user). They are for Celestra, not for Arctron: no Arctron class carries them, only the test page `weapon-review.html?w=bow1` shows them on the Ranger as a stand-in (`LAB` in `library.js`). To do when the Celestra body is ready: give them to it. String that bends and an arrow (`BOW` in `sculpted.js`), bow hold with draw and release on Shoot (`hold.bow` in `hold.js`). The Star Wars emblem and text on Bow 42 are painted over.
- Axes are always two-handed (approved by the user, 2026-12-27): longer handles (`HANDLE` in `sculpted.js`), both hands on the shaft in every Mecha Lab motion, Slash is a two-handed chop (`hold.js`). An axe and a shield cannot be held together in the lab.
- Tools and credits: `hud-preview/gen3d-test/weapons/` (`credits.md`, `tools/`, `weapon-review.html`, `weapon-gallery.html`).

## 2026-12-26 - [PENDING DEPLOYMENT] Axe 55 rebuilt from a free CC0 model (Mecha Lab, approved by the user)
- New shape: "Solar Eclipse Waraxe" by bananaman235632 from the Meshy Community (CC0, no credits spent). 9,924 triangles. Repainted to our look (gold, dark violet stone, glowing fire edge) with `hud-preview/gen3d-test/weapons/tools/paint-axe55.py`; shaft 20% slimmer for the hand. Credits list: `hud-preview/gen3d-test/weapons/credits.md`.
- `hud-preview/mecha-lab/weapons/sculpted.js` loads such weapons; `SCULPTED` in `library.js` lists them. Field, city, motion-lab and the live app keep the old Axe 55.
- Checked in the hand of the Warrior (Set 55): Stand, Guard, one moment of Slash.

## 2026-12-26 - [DEPLOYED] Perf loading follow-up: APK shell + core only, remote opt-manifest hash, release test APK + timing overlay
- Strategy update (deployed 2026-12-27 together with commit `085a766`): APK now bundles only Vite shell + core assets that rarely change (66 core keys = 41 unique opt files, ~2.1 MB: `mecha_core.glb`, `mecha_city.glb`, logo/panel, lv42 hero facing + armor, rig, city kit-c*) + 3 original core files. `scripts/pack-apk-core.mjs` output: 157 files / 5.7 MB raw (3.09 MB compressed in APK). All other content (167 remote manifest keys incl. field GLBs/images/JSON/MP3) is fetched from server via `public/assets/opt-manifest.json` (`version` + hash paths `opt/<sha1-8>/...`, served immutable; manifest `Cache-Control: no-cache`) and cached in localStorage (`focus-rpg-opt-manifest-v1`); if manifest absent, `optUrl` falls back to original asset URLs, so test APK works against current production until deploy.
- `scripts/optimize-assets.mjs` also writes 52 hashed copies of field JSON/MP3, manifest, and `opt-assets.js` (`CORE`, `OPT`, `optReady`, `optUrl`). Asset loaders wrapped with `optUrl` (`mecha.js`, `combat-files.js`, `blades.js`, `stage.js`, `behemoth/boar/hopper.js`, `sfx.js`, etc.). Original `public/assets` untouched.
- Release build: `android/app/build.gradle` release now `minifyEnabled true` + `signingConfigs.debug` (debug key cukup), `proguard-rules.pro` keeps `com.dirwans.focusrpg.**`, `com.getcapacitor.**`, `com.getcapacitor.plugin.**`. `gradlew assembleRelease` OK; `apksigner verify` v1+v2 valid, CN=Android Debug. Final release `app-release.apk`: 4,518,703 B (4.31 MiB) vs old debug 22.8 MB (-80%). Test release with overlay: 4,520,238 B, copied to `apk-test/focus-rpg-perf-test.apk` (gitignored, not uploaded anywhere).
- Test-only timing overlay (`hud-preview/city/perf-timing.js`, enabled by `PERF_TEST=1` define): tiny top-right panel showing first screen (FCP) + playable (city canvas ready / combat Play enabled), stores last 3 attempts per mode in localStorage `focus-rpg-perf-v1:city|combat` with WIB time, shows all 3. Normal build tree-shakes the module out (no `perf-timing` in normal APK). Headless mobile probe: city FCP 968 ms / playable 6,482 ms, combat FCP 744 ms / playable 10,805 ms, 0 console errors / 0 failed requests; 3-attempt persistence and old-server fallback verified in core-only simulation. Not tested on physical phone by agent; install/cold-start steps in `perf-results/REPORT.md` section 6. `server.js` manifest no-cache added locally only (not deployed/restarted). `skill-lab`, `jobs.json`, game/combat logic untouched.

## 2026-12-26 - [DEPLOYED] Perf loading: APK core bundling, meshopt/WebP assets, lazy Vite screens, cached API (branch perf/loading)
- Deployed 2026-12-27 bersama commit `085a766`. Client/APK: `scripts/optimize-assets.mjs` writes optimized copies to `public/assets/opt/<hash>/` (originals untouched): `mecha_base.glb` 3535->451 KB (meshopt, 3 clips Attack/Walking/Running; city GLB 607->390 KB; full 35-clip 2586 KB for lab only), 137 images 18.6->12.3 MB WebP incl. resized stage atlases (trees 2580->1920, plants 3727->1920, behemoth 2040->1600, uv fractions unchanged). `CoreWebViewClient.java` serves `/arctron-city.html`, `/arctron-combat.html`, `/assets/**` from APK `assets/core`; `MainActivity.load()` swaps client before first request; `scripts/pack-apk-core.mjs` packs 362 files / 19.7 MB (debug APK 3.9 -> 22.8 MB). `vite.config.js` stops copying 227 MB public; `CityApp.jsx` lazy screens/modals; `pixi.js` & `pixi-dragonbones-runtime` removed (unused imports).
- Server (deployed/restarted 2026-12-27): `server.js` cachedJson brotli/gzip + ETag/304 + cache headers for `/api/audit/all_data` (493 KB -> 31 KB br) and `/api/game/gear_coords` (3.5 KB -> 685 B br); `/assets/opt/*` immutable 1y. `nginx_focus_rpg.proposal.conf` (HTTP/2, keepalive, gzip/brotli, WS/SSE preserved, optional direct `/assets/opt/`) awaits ACC; CDN proposal Cloudflare Free $0.
- Measured local throttled mobile (Pixel 8, 1.6 Mbps, RTT 150 ms, CPU x4, cache off), baseline HEAD vs branch: city payload 2946->2239 KB, FCP 8.9->1.5 s, playable 34.7->29.9 s; combat 10591->4615 KB, FCP 1.07->0.76 s, playable 68.9->42.5 s. Headless screenshots + console logs: 0 errors, 0 failed requests. Gradle `assembleDebug` OK; core-only server sim 0 network fallbacks. Not tested on physical phone (no adb device/emulator); `solid ranger32*` untouched (other session owns solid.js); skill-lab, jobs.json, game/combat logic untouched. Report: `perf-results/REPORT.md`.

## 2026-12-26 - [PENDING DEPLOYMENT] Technician Sets 1, 32, 42 and 55 rebuilt as sculpted bodies with Meshy (Mecha Lab, approved by the user)
- One Flow sheet and one Meshy run per set (140 credits in all, balance 1,275). Cut into the five gear slots with `hud-preview/gen3d-test/tools/cut-technician.sh N` (sizes per set in `technician-N/cut.py`): 47,620 to 47,719 triangles each, Low about 20,000, far about 13,500. Waist about 20 cm wide, straight. Chrome replaced by our own paint (`cut-paint-technician.py`), carving baked into the normal map, chest triangle of Set 32 modelled (`technician-32/lamps.py`), seams smoothed (`smooth-cut.py`).
- `solid.js`: `TECH_EYES`, `TECH`; worn on the workshop pages only, the field keeps the built Technician. Upload with it: `public/assets/arctron/mecha/solid/technician*`.
- Checked in the Mecha Lab: stand from four sides, walk, run, High Kick, Kicking, Triple Combo, Taunt, sitting, each slot on the bare body with one set, a mix of Sets 1 and 42, a rifle, Low and far versions, Warrior 55 and Tyrant 55, Ranger 32 and 55; no console errors. The rifle, single pieces and Triple Combo were seen with the build before the last seam fixes. Not checked: field, phone, tower, shield.

## 2026-12-26 - [PENDING DEPLOYMENT] Bare Warrior and Ranger rebuilt as sculpted bodies, new feet for the bare Technician (Mecha Lab)
- New Flow sheets, one Arusly run each with Tripo H3.1 MV (6,245 credits left). Cut with `hud-preview/gen3d-test/tools/cut-bare.sh warrior|ranger [bake|fit]` and `bare-warrior/cut.py`, `bare-ranger/cut.py`: Warrior 49,168 triangles (Low 20,586, far 13,218), Ranger 49,024 (Low 20,420, far 13,092).
- `solid.js` (`BARE`), `gear3d.js` (`tone`), `mecha.js`: seen with every gear slot off, and under single pieces. The Technician keeps its body; only its feet are now the Ranger's clawed foot in darker steel. `lab.js`: the right panel shows the new Flow views. The floor of the Mecha Lab no longer hides the black outline under the soles (all bodies and sets).
- Workshop pages only; the field and city keep the earlier bodies. Upload with it: `public/assets/arctron/mecha/solid/warrior0*`, `ranger0*`, `public/assets/arctron/arctron_*_bare_*.webp`.
- Checked in the Mecha Lab: stand from four sides, walk, run, High Kick, Triple Combo, Taunt, Low, Warrior 1 and Ranger 32 complete, single chest, gloves and boots, axe, sword, shield, rifle, launcher; field Stage 1-1 unchanged. Not checked: phone. Approved by the user on 2026-12-26.

## 2026-12-26 - [DEPLOYED] Co-op demo: three players in Lumora Fields, live
- Rooms with a four-letter code, a name and a hero; no login, no save, no rewards. Page: `arctron-combat.html?coop=1` (invite link `?coop=CODE`). In the city: DEPLOY, choose a class, Co-op, then the room shows "Waiting for party" (added the same day).
- `coop-server.js` (WebSocket `/api/coop`, new package `ws`, attached in `server.js`): the server is only the clock. 20 times a second it sends everybody the same list of inputs; every phone runs the same fight from the same seed (`hud-preview/city/coop.js`). No player is the host. A player who leaves is replaced by AUTO and catches up on return.
- `stage-ui.js`, `arctron-combat.js`: small hooks for it; pause, double speed, restart, stage jump, hero and weapon switch are off in co-op.
- Local: `node hud-preview/city/coop.serve.mjs` (port 4185, `--lan` for phones on the same Wi-Fi).
- Deployed 2026-12-26 (bccb8b4) by hand in `/opt/focus-rpg`, not with `deploy.ps1`: that script commits the whole working tree and points at `~/focus-rpg`, which does not exist on Contabo. nginx got `location = /api/coop` for WebSocket (old file: `/root/nginx-backup/`). The current combat effects, enemy changes, sounds and sculpted Ranger files went with it.
- Loading made lighter (same day): the field's PNG files have lossless WebP copies and the sounds MP3 copies (`hud-preview/city/tools/pack-field.py`, run it again after changing one of those files), the city also preloads the new Ranger and the logo, `/assets` may be reused for a week while it refreshes. First download 21.1 MB -> about 15.6 MB. The co-op camera now always keeps the player's own hero in view.
- Tested live with three windows on one computer: in step, about 200 ms ping.
- Tested on this computer with three separate Chrome windows of different size and graphics level: a whole Stage 1 to the dead Behemoth (38,104 steps, 58 enemies, speeded up) with equal fingerprints on all three, one dropped connection, one page reload in the middle, Play again. At normal speed: 20 seconds, one window with the full 3D heroes. Not tested: real phones, mobile data, the APK.

## 2026-12-26 - [PENDING DEPLOYMENT] Warrior Tyrant 55 (sculpted, whole body) in the Mecha Lab
- Dark red and black demon armour from a new Flow sheet (head 10% smaller, broader shoulders and chest), one Arusly run with Tripo H3.5 MV (12,153 credits, 24,474 left; 1.96 million triangles). Cut with `hud-preview/gen3d-test/tools/cut-warriortyrant55.sh` and `warrior-tyrant55/`: 47,224 triangles, Low 19,625, far 12,581. H3.5 shapes the teeth, crystals, vents and skulls itself, so nothing was modelled by hand; our own paint makes the red deeper and draws the seams.
- `solid.js`: worn as `?class=warrior&set=tyrant55` on the workshop pages only; its hip plates follow the thigh fully. The field keeps the built Set 55. Upload with it: `public/assets/arctron/mecha/solid/warriortyrant55*`.
- Approved by the user on 2026-12-26. Checked in the Mecha Lab: stand from four sides, walk, run, High Kick, Triple Combo, Taunt, Low, Sets 1, 32, 42 and Valiant 55. Not checked: weapons, single pieces on the bare body, phone, field.

## 2026-12-26 - [PENDING DEPLOYMENT] Warrior Set 55 made by Meshy is now the Set 55 of the Mecha Lab

- Same three pictures as the approved Set 55, made with Meshy 7.5 (35 credits), reduced from 2,362,534 to 47,487 triangles with the carving baked into the normal map and the chrome replaced by our own paint. The user approved it on 2026-12-26 and it is the default; `?class=warrior&set=55&tripo` still opens the earlier Tripo version. Names chosen by the user: this one is "Valiant 55"; the older dark red and black built set, still worn in the field, is "Tyrant 55" and has its own button in the Mecha Lab (`?set=tyrant55`). The user chose this version over Tripo if the lamps were fixed: chest crystal, vents and round shoulder lamps are now real geometry (`warrior-55m/lamps.py`), 48,471 triangles, approved. Broken black lines between plates when zoomed in: the outline skin poked through the plates and the belly/hip cut ran across a white plate. Now the cut follows the carved grooves (`groove.py`, `snap.py`), the seams are drawn from those grooves into the picture (`paint.py`), and this set alone uses an outline that stays behind the plates (`inkFine` in `gear3d.js`, flag `fine` in `solid.js`). Build: `hud-preview/gen3d-test/tools/cut-warrior55m.sh`.

## 2026-12-26 - [PENDING DEPLOYMENT] Warrior Set 55 (sculpted, whole body) in the Mecha Lab
- White and red hero armour from the approved Flow sheet, one Arusly run (9,115 credits, 36,627 left), cut into the five gear slots with `hud-preview/gen3d-test/tools/cut-warrior55.sh`: 44,196 triangles, Low 19,196, far 13,380. The black and blood-red tyrant version is set aside. Approved by the user.
- Chest lamps are modelled shapes now (`tools/cut-lamps55.py`): faceted crystal in a steel frame, recessed side vents with four slats, two framed shoulder lamps. The model's own lamps had rough painted edges. Lamps on the belt, back and legs are still the model's own.
- `solid.js`: Set 55 is worn on the workshop pages only; the field keeps the built Set 55.
- Checked in the Mecha Lab with the final build: stand from five sides, walk, run, High Kick, Triple Combo Attack, every piece alone on the bare body, Low. Checked with the build before the lamp change only: axe, sword and shield, other motions, Sets 1, 32, 42 and Ranger 55. Not checked: phone, field.

## 2026-12-26 - [PENDING DEPLOYMENT] Warrior Set 42 (sculpted, whole body) in the Mecha Lab
- Violet dragon armour from the approved Flow sheet, one Arusly run (Tripo3D H3.1 MV, 9,115 credits, 1,481,106 triangles), cut into the five gear slots with `hud-preview/gen3d-test/tools/cut-warrior42.sh`: 43,186 triangles, Low 18,276, far 12,528. The dragon head on the belt, the chest crystal and the knee crests are real shapes from the model.
- `solid.js`: Set 42 is worn on the workshop pages only (Mecha Lab, motion viewer); the field keeps the built Set 42. `shoulderOf` gives the new set the arm joints of Set 32's width.
- `mecha.js`: Set 42 is built after the hands exist (it brings its own hands), and the old body skin is not drawn under it.
- Checked in the Mecha Lab: stand, walk, run, ten other motions, every piece alone on the bare body, axe, sword and shield, Low, Sets 1, 32 and 55; Chop in the motion viewer. Not checked: phone, field (it cannot be opened from the lab's server).

## 2026-12-26 - [PENDING DEPLOYMENT] Warrior Set 32 (sculpted, whole body) in the Mecha Lab

- `hud-preview/mecha-lab/solid.js`: Set 32 of the Warrior is now the new white armour with cyan lamps and the crossed blades, cut into helmet, armor, pants, gloves and boots. 43,581 triangles, 18,591 on Low, 12,765 far away. Only in the Mecha Lab and `motion-3d`; the field keeps the old one.
- Upload with it: `public/assets/arctron/mecha/solid/warrior32.*`, `warrior32-normal.webp`, `warrior32-orm.webp`, `warrior32-low*`, `warrior32-far.geo`.
- Source: Google Flow sheet, then Tripo H3.1 through Arusly (9,154 credits); cut with `hud-preview/gen3d-test/tools/cut-warrior32.sh` and `warrior-32/cut.py`. Arusly ignored the 50k limit (1.47 million triangles came back), so the cut makes it light.
- Emblems on the chest and the waist are real raised shapes now (`hud-preview/gen3d-test/tools/cut-emblem32.py`); the generated model only had them painted. Checked standing, running, hammer swing and Low.
- Checked in the Mecha Lab: standing, walking and running from both sides, ten other motions, axe, sword with shield, every gear piece alone on the bare body, High and Low; in `motion-3d`: Chop with the axe. Not checked: field, phone.

## 2026-12-26 - [PENDING DEPLOYMENT] Warrior Set 1 (sculpted, whole body) in the Mecha Lab

- `hud-preview/mecha-lab/solid.js`, `gear3d.js`: Set 1 of the Warrior is now the new silver armour with orange lamps and small cyan ones on the belt, cut into helmet, armor, pants, gloves and boots. 43,186 triangles (High), 18,225 (Low). Waist 19.7 cm wide, 25.1 cm deep. Knees have round joints inside the leg, and lamps have no ink line across them. Only the pages in `mecha-lab/` and `motion-3d/` use it; the field keeps the old Set 1. `?solid=0` shows the old one in the lab.
- Upload with it: `public/assets/arctron/mecha/solid/warrior1*`.
- Checked in the Mecha Lab: standing, walking, running, axe in one hand, sword with shield, High and Low; in `motion-3d/axe-motions.html`: stance and all seven motions with both hands on the axe, seen in still pictures. Ranger 1, 32, 42, 55 and Warrior 32, 42, 55 still load. Known: a dark part of the left thigh shows through the hip plate for a moment in Side cut. Not checked in the field, with the far version, or on a phone.
- Hip fix: the small belt blocks beside the buckle were cut as part of the thighs and rose with the leg; they now belong to the belt (`warrior-1/cut.py`, `cut-warrior1.sh`).

## 2026-12-26 - [PENDING DEPLOYMENT] Ranger Set 55 (sculpted, whole body) in the Mecha Lab

- `hud-preview/mecha-lab/solid.js`, `lab.js`: Set 55 of the Ranger is now the new red and teal dragon armour with cyan lamps, cut into helmet, armor, pants, gloves and boots, with the standard waist of Set 32 (16.5 cm wide, 21.6 cm deep). The approved sheet is shown beside it. Its rifle sits 4 cm further out, so that the beak stays clear of it.
- Upload with it: `public/assets/arctron/mecha/solid/ranger55*`. These files are not yet in the preload list `hud-preview/city/combat-files.js`. Keep the sculpted Ranger sets local until the owner confirms the Tripo credits were paid ones.
- Checked in the Mecha Lab: standing, walking, running, kicking, sitting, holding Rifle 55 (High), standing and running (Low); Sets 1, 32 and 42 still load and look the same. Not checked in the field, with the far version, or on a phone.

## 2026-12-26 - [PENDING DEPLOYMENT] Ranger Set 42 (sculpted, whole body) in the Mecha Lab

- `hud-preview/mecha-lab/solid.js`, `lab.js`: Set 42 of the Ranger is now the new ivory armour with orange lamps, cut into helmet, armor, pants, gloves and boots, with the standard waist of Set 32 (16.7 cm wide, 21.7 cm deep). The approved sheet is shown beside it. Waist rules: `hud-preview/gen3d-test/SOP-waist-ranger.md`.
- Upload with it: `public/assets/arctron/mecha/solid/ranger42*`. These files are not yet in the preload list `hud-preview/city/combat-files.js`. Keep the sculpted Ranger sets local until the owner confirms the Tripo credits were paid ones.
- Checked in the Mecha Lab: standing, walking, running, kicking, holding Rifle 42, High and Low; Sets 1 and 32 unchanged. Sitting cross-legged shows a flat dark disc at the knees. Not checked in the field, with the far version, or on a phone.

## 2026-12-26 - [PENDING DEPLOYMENT] Ranger Set 1 (sculpted, whole body) in the Mecha Lab

- `hud-preview/mecha-lab/solid.js`, `gear3d.js`, `lab.js`: Set 1 of the Ranger is now the new silver armour with the waist and hips of Set 32, cut into helmet, armor, pants, gloves and boots; white eyes, white chest lamp, blue waist lights, amber lamps on knees and shins. The approved sheet is shown beside it.
- Upload with it: `public/assets/arctron/mecha/solid/ranger1*`. These files are not yet in the preload list `hud-preview/city/combat-files.js`. Keep both sculpted Ranger sets local until the owner confirms the Tripo credits were paid ones.
- Checked in the Mecha Lab: standing, walking, running, crouching, holding Rifle 1; Set 32 unchanged. Not checked in the field or on a phone.

## 2026-12-25 - [PENDING DEPLOYMENT] The Ranger holds the rifle in the field as in the Mecha Lab

- The arms looked shrunken because the field lifted the elbows toward the camera. New `hud-preview/mecha-lab/lab-hold.js` takes chest, arms and hands from the lab poses (Firing Rifle for standing and shooting, Walking for walking and running); used in `hud-preview/city/combat-mecha.js`, Ranger with a rifle only. The model is unchanged. Lying, steep aiming and the middle of a turn keep the old pose.
- Checked: Solo High, Team Medium and Low, facing both ways, no page errors. Not tested on a phone.

## 2026-12-25 - [PENDING DEPLOYMENT] Ranger Set 32 (sculpted, whole body) is the default in the field

- `hud-preview/mecha-lab/solid.js`: the Ranger always wears the sculpted Set 32; `?solid=0` shows the built gear from before. Default field weapon of the Ranger: Rifle 42 (`gun42`).
- Checked in the field: Team on High, Solo on High, Medium and Low (Low uses the lighter files), no page errors. Not tested on a phone.
- Upload with it: `public/assets/arctron/mecha/solid/ranger32*`. These files are not yet in the preload list `hud-preview/city/combat-files.js`.

## 2026-12-25 - [PENDING DEPLOYMENT] Field heroes with the mecha lab look, behind ?herolight=lab
- `hud-preview/city/combat-mecha.js`: lab light with the sun kept upper left, a little more contrast and colour, no inner seam lines on sculpted gear and thinner ones on built gear, hero picture up to 1024 px on High (832 before) with a fallback on slow machines. Without the switch the old settings are used. Backup: `hud-preview/backups/hero_light_before/`.

## 2026-12-25 - [DEPLOYED] Sponsor demo: city, class choice, Stage 1 combat online
- City (`/arctron-city.html`): a DEPLOY button and the War Gate open a new panel (`DeployPanel.jsx`). A class (Warrior, Ranger, Technician) must be chosen before Deploy works.
- New page `/arctron-combat.html?class=...`: Lumora Fields to the Behemoth, the chosen class leads, "City" and "Back to city" return. Without a class it sends the visitor to the city. No login, no `/api`, no game save. `?safe=1` shows the older Stage 1 look (not tested).
- The city downloads the field in the background, so Deploy opens it sooner; the field page shows a loading percentage.
- The field opens only when every 3D hero is ready, so the old 2D heroes no longer show first.
- Warrior axe: back to the original two-handed fight pose and walk; the one-handed carry was rejected.
- Phones: the first touch in the city hides the browser bars and locks landscape; it stays full screen into the field and back (not possible on iPhone). AUTO gunners that have not fired for 2 seconds turn to the nearest enemy and shoot.
- Gunners tilt the rifle along the laser, change place between shots at the Boss, and no longer freeze against the wall on AUTO.
- Hero pictures are drawn lighter (combat-mecha.js, from the Combat Field session).
- Deploy panel: Team (3 mechas) or Solo (the chosen class alone, with more HP and attack). Solo on AUTO: won 10 of 10 as Ranger, 4 of 4 as Technician, 2 of 2 as Warrior (Warrior before the last tuning).
- City menu: new Credits window naming the four Sketchfab authors (CC BY 4.0) and Kenney.
- Both pages fill the whole landscape screen; upright screens get a "turn to landscape" notice.
- New `combat-vfx3d.js`: 3D slashes, explosions, ground waves, dome and shards above the stage picture, pooled, `?fx3d=0` turns it off. Texture from the Kenney Particle Pack (CC0).
- Goes online with it, from the entries below: wide arena, hero turning, merged meshes, ink lines, deeper city backdrop, new NPC looks.
- `twig_imp` and `puffling` pictures copied to `public/assets/stage1/foes/`: `ref/` is not served online.
- Checked locally: AUTO as Ranger from 1-1 to the Boss, won in about 295 s of game time, no errors; views at 1366x650, 1280x720 and 844x390. Not tried on a real phone; frame rate not measured in a visible window.

## 2026-12-25 - [PENDING DEPLOYMENT] Stage 1 wider arena behind ?wide=1 - Round 2 fixes (Step 2E-2)
- `src/arcade-rig/stage.js` only (Round 1 `behemoth.js` depth clamps still in place; no new Round 2 edits were needed there). Hero stacking and follower lag: normal-play checks (AUTO off, manual walk front/back/left/right) and AUTO combat show the three bodies separate on screen at all depths; followers speed up toward their formation spot (up to 2.1x) instead of trailing in a line.
- Boss: wide mode caps hero depth at `WBOSSZ = 660` during the Boss wave, easing the cap and hero depth by at most 8 units per tick; hero targeting, lane depth, attack depth, markers and AUTO all read `this.zlim`. In the natural AUTO Boss run the cap reached 660 and the heroes settled in front of the Boss, all three visible.
- Forest and floor: large trunks, bright crystals, mushrooms and plants sit behind the new boundary in layered depth, fog only in the farthest layer; centre stays open. The playable floor is dirt with a noisy front grass fringe and a far grass transition instead of flat green. Nature object count old 287 (trunks 68, plants 118, mushrooms 101) vs wide 291 (81, 110, 100), +4 objects.
- Hit FX: non-Boss enemy effects are tagged with their owner in `onHit` and drawn with the enemy's lens and height scale, so bursts and stars sit on Pufflings, Imps, Hoppers and Boars at any depth; hero shots/beams and Boss effects stay on the hero lens.
- Checks: plain page without the switch keeps `wide=false`, `zlim=[60,860]`, `hz0=230`, `camh=1280`, `horBase=0.71`, `slotR=190`, 3 party, 287 decor objects. City demo opens normally. Landscape phone 844x390 keeps hero feet clear of the skill buttons.
- Clip: `hud-preview/arena-wide-shots/r2-wide-walk-fight-25fps.mp4`, 13.06 s, 327 captured frames (about 25 fps, encoded at 25 fps, 676x380), recorded in the real loop with Low graphics (the 675x380 minimum canvas at High in headless only reached about 23 fps): walk front to back, back to front, left and right, then one 1-1 fight.
- AUTO `?wide=1` from 1-1 through Boss, 5 runs, all WIN, 0 wipes: run 1 (1280x900, default gfx) 276 s, 3 hero downs (W1/R1/T1); run 2 (1280x900, default gfx, natural Boss shot) 238 s, 0 downs; runs 3-5 (960x600, Low gfx) 234 s / 210 s / 223 s, 4 downs (W2/R1/T1), 1 down (R1), 1 down (R1). Total 9 downs (W3/R4/T2).
- Screenshots for this round in `hud-preview/arena-wide-shots/r2-*.png` (old vs wide 1-1, 1-3, Boss; city; phone).
- Known outside this file: `hud-preview/city/combat-mecha.js:504` still clamps the hero foot shadow depth to 60..860, so deep wide heroes can have a misplaced shadow; left for the owner of that file.

## 2026-12-25 - [PENDING DEPLOYMENT] Glowing helmet eyes for the three Arctron heroes

- New `hud-preview/mecha-lab/eyes.js`: eyes, visors and lamps of all 12 helmets (sets 1, 32, 42, 55), outlines traced from the original art; bright core plus soft halo in the colour of the set, one draw call per helmet, no postprocessing.
- `gear3d.js` builds them when a set has `eyes`; `mecha.js` passes them for the three heroes only, NPCs unchanged. Ranger 32 and 55 got lit round lamps on the ear discs. Works in the field (High, Medium, Low, `?look=depth` on and off) and in the city.
- Upload `eyes.js` together with `gear3d.js` and `mecha.js`.

## 2026-12-25 - [PENDING DEPLOYMENT] Combat: depth look for the three Arctron heroes (switch ?look=depth, off, waiting for the user's verdict)
- New `hud-preview/mecha-lab/depth-look.js`: same sets and colours, calmer textures, more metal with sharp highlights, a lit and a shaded side, a rim of light, soft shadow between the plates, thin lines. Hooked into `hud-preview/city/combat-mecha.js`; `seams.js` can take another line material. Low keeps the normal look. Without the switch the file is not loaded.
- Checked in the real field with sets 32, 42 and 55: standing, walking, attacking, facing left and right, live gear swap. Drawing the field with three heroes on a GTX 1050: High 7.66 -> 7.57 ms, Medium 7.12 -> 7.16 ms, so no measurable cost. Not tested on a phone.

## 2026-12-25 - [PENDING DEPLOYMENT] Mecha Workshop: Warrior Set 42 boots in separate plates (sample, waiting for the user's verdict)
- New `hud-preview/mecha-lab/set42-boots.js`: ankle, instep, toe cap, heel and sole stand out from each other, so every seam gets its line. Pictures come from the set's own art. `set42.js` is unchanged; only `cel-look-test.html?boots` uses the new boots.
- Same number of draw calls (27), 1,126 triangles more. Seen in one or two frames of each of the seven axe moves and from the front, side and back.

## 2026-12-25 - [PENDING DEPLOYMENT] Mecha Workshop: old colours with ink lines between the gear pieces (look approved by the user 2026-12-25, not connected yet)
- The user found the cel colours flat, so colours, metal and shadows are the old ones again. `cel.js` stays, behind its own switch, off.
- New `hud-preview/mecha-lab/seams.js`: draws every piece once more as a flat number and puts a line where two numbers meet. Outline 2.7 px, seams 2.3 px, thinner on small parts and weapons, plus a faint shadow on the lower piece. No hand work per set; seen on Warrior sets 1, 32, 42 and 55; works with `merge.js` and gear swap. Nothing in the game, combat or city loads it.
- `cel-look-test.html`: switches for Lines and Cel colours, and a close up of the legs.
- Measured merged, no other test running: High 0.91 to 1.73 ms, Medium 0.77 to 1.32 ms, Low 0.65 to 1.09 ms; draw calls 16 to 27 (Low 13 to 24). Not tried on a phone, nor on Ranger and Technician.

## 2026-12-25 - [PENDING DEPLOYMENT] Mecha Workshop: cel look sample (off by default, waiting for the user's verdict)
- New `hud-preview/mecha-lab/cel.js`: two flat tones with tinted shadows, hard highlight and rim light, smoothed shading normals, calmer textures, thin inner and thicker outer ink lines with a width in screen pixels. Works on top of `merge.js` and live gear swap; switched off it gives the old picture back exactly. Nothing in the game, combat or city loads it.
- New test page `hud-preview/mecha-lab/cel-look-test.html`: old and new side by side in front of the Stage 1 forest, at combat size and close up.
- Measured merged, Warrior Set 42 with the axe, medians of interleaved runs while another session's test browser was open: High 1.15 ms old, 1.09 ms new; Low 0.93 ms old, 1.00 ms new. Draw calls 16 to 15, triangles 330,934 to 479,945 (the second ink line).
- Still open: soft texture patches on legs and hips, less detail on the back armour, sets 1, 32 and 55 need their own tuning. Ranger and Technician not tried.

## 2026-12-25 - [PENDING DEPLOYMENT] Stage 1 wider arena behind ?wide=1 (Step 2E)
- `src/arcade-rig/stage.js`: behind `?wide=1` only, the Stage 1 hero depth path grows from 230..860 to 400..1950 (about 2.5x), the camera follows hero depth smoothly and sits slightly higher, and `proj()`, `ground()`, `screen()`, floor/3D shaders, nameplates, red markers, shadows and effects all share the same camera. Trees, rocks, crystals and bushes move behind the new far edge; the centre stays open and nothing sits in front. Waves and the 3-hero formation spread across the new depth, with enemies coming from front, back and sides. One depth limit `this.zlim = [near, far]` is used for bounds. Without `?wide=1` every value and path stays as before.
- `src/arcade-rig/behemoth.js`: depth bounds in `mark()`, falling crystals, cracks, debris and smoke read `st.zlim` instead of hardcoded 60/860; non-wide defaults stay the same.
- `City` (`src/arcade-rig/city.js`) is untouched and the wide flag is false for subclasses, so the city keeps its own camera and behaviour.
- Checks: old page without the switch keeps `wide=false`, `zlim=[60,860]`, `hz0=230`, `camh=1280`, `horBase=0.71`; city demo opens normally; AUTO `?wide=1` from 1-1 through Boss won 5 of 5 runs; landscape phone 844x390 keeps hero feet clear of the skill buttons.
- Known temporary issue: `hud-preview/city/combat-mecha.js:504` still clamps the hero foot shadow to 60..860, so the shadow can sit wrong when the hero is deep in the far half. During the Boss fight the camera depth stays near 0, so heroes at the very back look small (same as the old Boss back view).

## 2026-12-25 - Android APK 1.1.0: new city and combat only
- `rising-fantasy-1.1.0.apk` (4 MB, versionCode 4, gitignored) opens `/arctron-city.html` on the server; the old app screens and Google login are out of it. Android itself hides both bars, locks landscape and keeps the screen on. Shows `android-shell/offline.html` without a connection. Same debug key as 1.0.2, so it installs over it. Not tested on a phone yet.
- `full.js` does nothing inside the app (user agent `RisingFantasyApp`).

## 2026-12-25 - [DEPLOYED] Warrior walks with the axe in the standing fight pose
- `hud-preview/motion-lab/hero-turn.js` (`CARRY.axe.guard` / `step`) and `combat-pose.js` (`B.top`, `B.dip`): with the axe the upper body keeps the two-handed fight pose, blade up at the rear shoulder, chest to the camera; only the legs walk, wide and low. Walking straight away from the camera still shows the back.
- Checked: all directions, start, stop, turns and an attack out of the walk, sets 42 and 55. Axe attacks, sword, shield, Ranger and Technician are identical to the version before (bone positions compared).

## 2026-12-25 - [PENDING DEPLOYMENT] Stage 1 new hero look connected, behind `?v2=1`
- **Where**: `hud-preview/city/combat-mecha.js`. Off by default; without `?v2=1` the heroes are drawn as before and the new files are not loaded. Full version: `warrior-rig-test.html?v2=1&wide=1#stage1`. It also works without `wide=1`. Backup: `hud-preview/backups/step3_before/`.
- **What v2 does**: merged hero meshes (`merge.js`), turning and the low weapon carry (`hero-turn.js`, camera 7 m instead of 14 m), ink lines between gear pieces (`seams.js`, not around effects, thinner on small heroes), foot shadows limited by `this.zlim`, hero canvas in steps of 64 px that follows the size on screen (High 512-832, Medium 448-704, Low 384-512). On Low the lines have no soft shadow, and the gun flash and slash sit on the real weapon.
- **Buttons, for everyone** (`src/arcade-rig/stage-ui.js`): on small screens Low / Medium / High have their own row. No overlaps at 844x390, 740x360, 390x844 and 1320x900; buttons at least 40 px on phones, the party rows 30 px when the phone is upright.
- **Speed on this laptop, three heroes** (hero part of a frame, current -> v2): Low 11.0 -> 5.3 ms, Medium 13.7 -> 5.9, High 17.1 -> 6.2; boss Low 8.4 -> 3.8, High 15.6 -> 6.1. Draw calls in 1-1, all heroes: Low 1497 -> 64, Medium and High about 2430 -> 73 to 78. The laptop was noisy: earlier Low runs under load came out equal or up to 3 ms slower. With phone size and a 4x slower processor a Low frame went from about 105 to about 75 ms (simulated, not a real phone).
- **Tests**: hits, HP and positions identical with and without v2 (all three heroes, 1,500 ticks each). AUTO from 1-1 through the Boss won three times with `wide=1` (High, Medium, Low) and once without, no errors. Weapon, armour, shield, hero and graphics change, death, revive, combo into turn: no errors. The city page loads none of the new files.
- **Still wrong**: for single frames a weapon sinks 6 to 13 cm into the body (13 to 34 hero frames per full game); a hero lying on the ground is still cut by the weapon; small heroes in the Boss camera look busy with lines; the old 2D heroes show for a moment while the 3D ones load. Not tested on a real phone.

## 2026-12-25 - [PENDING DEPLOYMENT] Stage 1 heroes turn and walk in real 3D (test page, not connected to the game yet)
- **New** `hud-preview/motion-lab/hero-turn.js`: decides how the three 3D heroes get from one pose to the next. Walking uses the Walking and Running clips in 8 directions (right and left keep a diagonal front view); turns run through the front in about 0.25-0.3 s, head first, then chest, hips and feet; the weapon changes hands in one frame while it is held in the middle of the chest; fight poses are blended in 2-8 frames, always before the first hit. If an attack starts during a turn, the attack wins.
- `hud-preview/motion-lab/combat-pose.js`: `apply()` takes an optional fourth argument (the walking or turning body). Without it the fight poses stay as they were.
- **Test page** `hud-preview/motion-lab/stage-turn.html` with buttons New motion / Old motion / Slow motion. It uses `combat-mecha-turn.js`, a copy of `hud-preview/city/combat-mecha.js` with the new motion connected and the camera at 7 m instead of 14 m. Delete the copy once the original is connected.
- **Fixed after the first clips**: the axe handle no longer enters the body in a turn on the run (0.15 m before, under 0.005 m now); the shield has its own path in front of the chest, facing forward at the moment the hands change; a new direction must last 3 frames before the body turns, so AUTO no longer makes a hero twitch left and right; walking feet floated about 0.12 m above the ground and slid, now they stand on it and stay in place (typically about 1 cm per tick, up to 3.4 cm just before they lift).
- **Getting up** after a knockout was already right in real play (sits, kneels, stands, about 1 s); the jump from lying to walking came from a test that ended the move by force.
- **Lane depth**: the depth of a step is asked from the stage camera (`st.ground`, `st.proj`), and foot shadows use `stage.zlim` when it is there, so the deeper lane (`?wide=1`) works. Only a short walk up and down was tried there.
- **Checks**: Stage 1 on AUTO from 1-1 until the Behemoth was beaten, with the new motion and before the foot fix; after the foot fix 4,200 ticks (waves 1-4) again. No stuck turns, no gun pointing away from the enemy, no attack landing while the picture faced the wrong way. Same random seed, 2,500 ticks: hits, HP, positions and move frames identical between old and new (all three classes before the foot fix, Warrior and Ranger after it). Cost per hero and frame was measured before these fixes: old about 0.9-1.5 ms, new about 1.0-1.5 ms (headless Chrome on the PC).
- **Weapon carry, after the user's change ("Cocog, geser kapake")**: while walking, turning and standing the Warrior now holds the axe low in front with both hands, blade down, instead of in front of his face; the sword is carried the same way while walking and turning. Checked on sets 1, 32, 42 and 55 with axe and sword (there is no axe for set 1, so axe 32 was used): the face is free in every sampled frame, the chest at most about 13% covered.
- **Clipping fixed**: Axe Sweep (0.15 m and 0.07 m), Diagonal Chop (0.09 m), Skyfall (0.07 m), also Axe Tempest (0.16 m) and the start of a hit reaction (0.09 m) are now under 0.02 m. `combat-pose.js` got an extra step at the end of the two-handed grip: a weapon that is still inside the body is pushed out and, if needed, turned forward, while the left hand slides along the shaft. Against the previous version 552 of 597 sampled axe frames are identical; the others belong to these moves. All 467 sampled frames of the sword-and-shield attacks are identical. Sword and shield while turning: 0.04 m before, at most about 0.02 m now.
- `combat-pose.js` is already used by the game page, so the clipping fix is active there too; the new carry and turning are not.
- **Checks after this**: Warrior, same random seed, 2,500 ticks: hits, HP, positions and move frames identical between old and new.
- **Still open**: in some axe moves the left hand does not reach the shaft (up to 0.35 m for a frame or two; the old version has this too), lying on the ground the weapon still cuts into the body, as before. Not tested: phone, a full run of `?wide=1`, a real knockout caused by enemies. The user approved the turning look on 2026-12-25; the new carry is waiting for a verdict. Next: connect `hero-turn.js` in `combat-mecha.js`.

## 2026-12-25 - [PENDING DEPLOYMENT] Mecha Workshop: merged meshes for the 3D heroes (off until a page connects it)
- New `hud-preview/mecha-lab/merge.js`: one mesh per material that follows the original parts, so weapons, shields, hinges and fingers keep moving on their own. The original parts stay in the scene for other code, only undrawn. Nothing changes until a page calls `merge(M)`; combat and city are not connected yet.
- Draw calls per hero in the test scene: 545-983 before, 12-24 after, floor and shadows included (28 with the Technician's tower, which stays separate). Warrior Set 42 with sword and shield: 18 for colour and 2 for shadow.
- Triangles, Warrior Set 42: 432,145 to 322,201 with sword and shield. Only the shadow caster is simplified (143,532 to 33,478, at most 0.5 mm off). Not done: simplifying the black outline (visibly different) and removing hidden geometry (12% at most).
- Three dressed heroes on the desktop (GTX 1050): 8.8 to 3.3 ms per picture with shadows, 5.6 to 1.9 without. Building all three takes about 0.4 s while loading. Geometry data is about the same size, 18.8 and 19.6 MB. Not measured on a phone.
- Swapping gear is rebuilt in steps of about 4 ms per frame (rare peaks of 15-22 ms seen); until it is ready the new piece is drawn the old way. Graphics memory stays constant over repeated swaps.
- Compared with the original pictures: 3 classes, bare and sets 1 / 32 / 42 / 55, mixed sets, all weapons, shields and guns, 12 NPCs, and attack poses with the real combat code. Not bit for bit equal: up to about 150 of 409,600 pixels differ, scattered along edges and shadows, about as many as when the camera moves 0.001 mm to 3 times that.
- Test pages: `merge-test.html` and `merge-combat-test.html`.

## 2026-12-25 - [PENDING DEPLOYMENT] Stage 1 Combat 3D — Step 2B (Low/Medium/High presets, Kenney CC0 WebP atlas, 30 fps cap, alloc cleanup)
- **Defaults & Bagian 1 polish**:
  - `hud-preview/city/combat-mecha.js` & `src/arcade-rig/stage.js`: set `depth=abcd2` and `buf=832` (`1051x832`) as default.
  - Reduced `DEPTH2` background fog by ~25% (`FS_FLOOR` fog `640..2080`, max `0.93`, dim `0.86`; sky `[0.82, 0.87, 0.89]`; trees `z>900` fog max `0.72`, tint `0.70`) so forest colors stay rich while heroes remain clearly separated.
  - Technician repositioning in `stage.js` `brain()`: picks an unobstructed visible spot *before* firing on non-boss enemies (no sliding during attack animation). Confirmed no nameplate bug — missing labels in `step2d2_1_3_full.png` / `step2d2_boss_full.png` were only from the temporary comparison CSS (`tmp-cmp`) left active during screenshots; verified all labels visible in `step2b_1_3_check.png` and `step2b_boss_check.png`.
- **Bagian 2 — Graphics presets (`Low / Medium / High`, English UI in `stage-ui.js`)**:
  - **High**: `1051x832`, shadow map `1024`, 3D `combat-fx.js` shaders, full particles, 60 fps.
  - **Medium**: `768x608`, shadow map `512`, 3D shaders, reduced particles (motes 24, leaves 45), 60 fps.
  - **Low**: `566x448`, 3D shadow map **OFF** (per-foot + body silhouette shadows stay ON), 3D shaders **OFF**, **replaced** (not stacked) by single 31 KB Kenney CC0 WebP additive atlas (`public/assets/vfx/kenney_low_atlas.webp` + `.json` + `KENNEY_CC0_LICENSE.txt`), fixed pre-allocated 24-sprite pool, reduced particles (motes 10, leaves 18), **30 fps cap** catching up fixed 60 Hz ticks (`renderFps: 30.5`, `ticksPerSec: 63.4` verified).
  - Saved in `localStorage` (`focus-rpg-gfx`); first open auto-selects once from 90 active combat frames (`>28 ms` Low, `>17.5 ms` Medium, else High) and locks (no mid-battle flip-flop).
- **Memory allocation cleanup (in-scope files only)**:
  - Reused scratch vectors/arrays in `combat-mecha.js` (`_moveVec`, `_foeVec`, `_fvA/_fvB`, `_feet`, `_uv`, `_shTris`, `_lowTris`) and `stage.js` (`_mk`, `_renderList`, `_fogTris`, `_tint`, `_moteCol`, `_skyCol`).
  - Remaining allocators reported (OUT OF SCOPE, untouched): `combat-fx.js:117` (`add`, 16.3 KB/60f) & `combat-fx.js:5` (`V`, 4 KB), `engine.js` (`solve`, `leg`, `enemyTick`, `spark`, `moveTick` ~38 KB/60f), `puffling.js:1226` (4.1 KB), `three.module` (`clone`, 4 KB). Heap still grows ~103-380 KB/f even on Low (shader FX off), so GC spikes (-890 to -1050 KB/f avg over 90f windows) come mainly from outside `combat-fx.js`.
- **Active Benchmarks (3x90 frames, `WINDOW_VIS: visible`, 1-1 = 5 active foes, Boss = 1-5)**:
  - High 1-1: `jsMed 16.9-19.0`, `jsAvg 17.0-20.0`, `jsMax 22.3-102.1 ms`, `calls: 2,429`, `tris: 867,823`.
  - High Boss: `jsMed 17.3-18.5`, `jsAvg 17.4-21.2`, `jsMax 19.6-85.9 ms`, `calls: 2,429`, `tris: 867,880`.
  - Medium 1-1: `jsMed 17.7-18.1`, `jsAvg 18.2-19.4`, `jsMax 24.0-93.5 ms`, `calls: 2,429`, `tris: 867,894`.
  - Medium Boss: `jsMed 16.6-16.9`, `jsAvg 16.7-21.4`, `jsMax 19.8-96.6 ms`, `calls: 2,429`, `tris: 867,636`.
  - Low 1-1: `jsMed 14.7-15.0`, `jsAvg 14.9-15.4`, `jsMax 17.5-22.8 ms`, `calls: 1,503 (-38%)`, `tris: 580,358 (-33%)`.
  - Low Boss: `jsMed 14.5-15.1`, `jsAvg 14.6-15.8`, `jsMax 17.2-28.0 ms`, `calls: 1,503 (-38%)`, `tris: 580,358 (-33%)`.
- **Artifacts**: `step2b_1_3_check.png`, `step2b_boss_check.png`, `sheet_2b_lmh.png`, `step2b_cmp_high.png`, `step2b_cmp_medium.png`, `step2b_cmp_low.png`. `STAGE_ERRORS: []`.
- **Known Issues / Honest Notes**:
  - In `step2b_1_3_check.png`, Warrior ran across Technician's line *after* Technician had already started `Bullet Flip`, briefly overlapping; 1-1 and Boss separate cleanly.
  - `sheet_2b_lmh.png` shots were taken a fraction of a second apart in fight phase (still same 1-1 wave, 5 Pufflings).
  - Real mobile device / Android APK untested. Stopped after Step 2B awaiting user ACC (no commit/push/deploy).
## 2026-12-25 - [PENDING DEPLOYMENT] City zooms out further
- The start view shows about 28% more width than before, and the player can zoom out to about 72% more. The start view is now called 100%; the range is 74% to 385% by mouse wheel, + and - buttons, or pinch. `ZOOM` in `city.js` holds the limits.
- When zooming out the camera also rises, so floor and sky stay balanced. Walking and running are unchanged.
- Container yards and more dock were added outside the side walls, so the ends of the city are not empty at the widest zoom.
- Building names can be clicked directly. EVENT and LIBRARY names are drawn over the light masts from the plaza.
- Checks: wheel, buttons and pinch over the full range, clicks at five zoom levels, 23 of 23 routes, 60 fps at the widest zoom on the laptop. Not tested on a real phone.

## 2026-12-25 - [PENDING DEPLOYMENT] Stage 1 Combat 3D — Step 2D-2 (?depth=abcd2 stronger 3D depth, per-foot shadow, warm/cool light, background separation)
- **Kept `depth=abcd` and `buf=832` (`1051x832`) as default comparison baseline**; added `?depth=abcd2` switch (no 2B started, no commit/push/deploy).
- **Changes**:
  - `hud-preview/city/combat-mecha.js` (`abcd2` only): camera tilt raised `12 -> 17 deg` (`feetErrPx: 0`); attack body turn stays at `-12 deg` toward camera instead of `0 deg` (idle/walk `-22 deg`, smooth lerp); punchy warm sunlight key (`3.65`, `0xfff0d4`, `[-2.6, 4.1, 3.3]`, `shadow.intensity: 0.58` so raised-axe Warrior chest stays sculpted & readable) + cool slate fill (`0.42`, `0x5d82a8`) + thin forest emerald rim (`1.35`, `0x9ff2b8`) + `envIntensity: 0.34` + `exposure: 1.08`; two tight dark per-foot contact shadows from `LeftFoot/RightFoot` world bones + fading vertex-alpha body silhouette shadow (`0.60` at feet -> `0.06` at tip) that detaches/fades on jump/fall.
  - `src/arcade-rig/stage.js`: cheap background separation active only on `?depth=abcd2` (no blur/extra pass: dimmed far sky, closer/cooler `FS_FLOOR` fog via `farDim`, dimmer/foggier trees `z > 900`); tighter non-boss camera framing (`+1080`, min zoom `0.62`) and stronger Technician-vs-Warrior sideways nudge in `stride()`.
- **Artifacts**: `pair_idle_abcd_vs_abcd2.png`, `pair_axe_abcd_vs_abcd2.png`, `pair_ranger_abcd_vs_abcd2.png` (1040 px side-by-side, zero leftover FX/numbers), `step2d2_jump_shadow.png`, `step2d2_walk_atk_idle.webp` (42 frames), `step2d2_1_3_full.png`, `step2d2_boss_full.png`.
- **Active-Combat Pure JS Benchmark (3x90 frames, `abcd2`, `buf=832`)**:
  - 1-1 (`foes: 5`): `jsMed` `20.6-24.7 ms`, `jsAvg` `23.33-27.94 ms`, `jsMax` `51.8-70.7 ms` (`hero: 15.0-17.7`, `three: 8.9-10.4`, `foe: 4.7-5.5`, `otherRend: 2.6-4.0`, `tick: 0.55-0.68`, `bar: 0.46-0.52 ms`).
  - Boss (`foes: 1`): `jsMed` `19.2-21.2 ms`, `jsAvg` `22.14-23.61 ms`, `jsMax` `60.2-76.3 ms` (`hero: 15.4-16.1`, `three: 9.2-9.8`, `foe: 2.8-3.6`, `otherRend: 2.9-3.2`, `tick: 0.32-0.41`, `bar: 0.38-0.66 ms`).
  - **Spike diagnosis (83-116 ms+)**: (1) `renderWithNewT` allocates `~0.339 MB/frame` (vs `tickOnly: 0`, `barOnly: 0`), growing JS heap `+17-84 MB` across 90 frames and triggering `-40 to -103 MB` V8 Major GC pauses; (2) when Edge was occluded/hidden, Chromium throttled rAF to `1000 ms` (and external stalls produced `gap: 533-783 ms` with `js: 14.5-29.3 ms`).
- **Known Issues / Honest Notes**:
  - In `step2d2_1_3_full.png`, Technician briefly stayed behind Warrior during Warrior's rush at a left-flanking Puffling (because `stride()` only nudges when `!this.mv`).
  - Full active `1-1 -> Boss` simulated completion & City `4180` re-checked in Step 2D-2 report.
  - Real mobile device / Android APK untested; active 5-enemy JS time (`23-28 ms`) exceeds `16.67 ms` 60 Hz budget (headroom for 2B Low / GC reduction).
- **Status**: STOPPED after Step 2D-2 awaiting user ACC (before 2B).
## 2026-12-25 - [PENDING DEPLOYMENT] Huge ships at an outer port; finished Skydock pieces restored
- Corrects the entry below: the CHAR container dock, the landing ship and its ground pad, the tall dock tower and the plaza arches are back as they were. The two front light masts moved 110 units outward so names stay visible.
- The plain back wall is open on both sides of BASE, so the plaza looks out over a far horizon.
- Three giant ship silhouettes hang behind the far skyline with docking pylons, haze and blinking lights. They hover slowly, and the cargo ship leaves and returns about every 2 minutes 20 seconds. Drawn in code, in `city-dock.js`.
- Checks: 23 of 23 routes, no contact in 560 flight positions, 60 fps on the laptop, about 6 KB more code than before the wide view. Not tested on a real phone.

## 2026-12-25 - [PENDING DEPLOYMENT] Wide city view with sunset sky and raised dock
- New default camera "Wide" at zoom 100% (C cycles Wide, High, Normal). Zoom and camera choices are saved under new keys, so everyone starts on the wide view once.
- The tall back row of buildings is now one low raised dock with rails, stairs, parked ships and container stacks near the ends. The seven hall entrances stay in it. ASCENSION, EVENT and LIBRARY moved slightly so their names are visible from the start point.
- New sky drawn in code: purple to orange sunset, drifting clouds and three skyline layers that move at different speeds. No image files.
- The landing pad moved on top of the dock, so the landing is visible from the start point. The dock control tower is lower. `?spire` still shows the old glass tower.
- Objects between the camera and the player fade at any distance. On phones the picture is centred vertically, so the sky is not cut off.
- Checks: 23 of 23 routes, no contact in 560 flight positions, 60 fps on the laptop, about 2.4 KB more code to download. Not tested on a real phone.

## 2026-12-25 - [PENDING DEPLOYMENT] Stage 1 Combat 3D — Step 2D (spacing, damage HP-bar gap, ?buf=608/832, ?depth=0/a/ab/abc/abcd)
- **Bagian 1**:
  - `src/arcade-rig/stage.js`: raised hero min Z to `HZ0 = 230` (feet cleanly above skill buttons: 69-129 px clearance in 1-3), spread `PARTY` (`warrior [0,-60]`, `ranger [-1020,40]`, `technician [-680,290]`), widened `stride()` sideways separation (`580x280`, stronger X push `0.75`), and staggered non-boss gunner reach (`ranger 1220`, `technician 980`, `warrior 700`; Boss unchanged at `1480/1290/1120`). Full AUTO `1-1 -> 1-2 -> 1-3 -> 1-4 -> 1-5 Boss` cleared in `191.8 s` (x2), 58 kills (Warrior `Down 5`, Ranger `850`, Technician `1000`).
  - `src/arcade-rig/stage-ui.js`: damage popup collision boxes now union `.tag`/`.ftag` with `.bar2` (HP bar) plus `+10 px` stroke allowance and `px=16, py=18` tag margin. Stage 1-3 busy check: `nearOrOverlap: []` across 7 damage pops and 4 visible nameplates/bars.
  - `hud-preview/city/combat-mecha.js`: URL buffer switch `?buf=832` (`1051x832`, default) and `?buf=608` (`768x608`), still one `R.setSize()` call total (`setSizes: 0` per frame).
- **Bagian 2 (URL switches `?depth=0/a/ab/abc/abcd`)**:
  - **A**: 12 deg tilted telephoto `PerspectiveCamera` (`dist = 14`) with `setViewOffset` pinning feet `(0,0,0)` to exact ground line (`feetErrPx: 0`, `headNdcY: 0.5393`).
  - **B**: 22 deg chest turn toward camera (`+Z`) on idle/walk, easing smoothly to `0` on attack so weapons/muzzle stay aimed at enemies (`P.outer.updateMatrixWorld(true)` before `P.weapon()`); verified facing both right and left.
  - **C**: Single warm sun key from upper-left matching forest rays (`envIntensity: 0.26`, `key: 2.85`, cool bounce fill `0.28`, thin emerald rim `0.95`); X flips with `this.dir` so sunlight stays fixed upper-left after UV mirror.
  - **D**: Slanted body silhouette shadow on ground from the already-rendered hero texture (`bb(0)`, `k=[0,0,0,shA]`, `shH=0.28*hUp`, `shear=+0.52*hUp`, zero extra 3D render); contact blob softened to `0.38` when D is active.
- **Benchmarks (3x alternating, tab active in front, `vis: visible`, `setSizesTotal: 0`)**:
  - 1-1 `buf=608` vs `832` (`depth=abcd`): med `16.7` / worst `83.4 ms` (avg `18.42`) vs med `16.7` / worst `99.9 ms` (avg `19.05`).
  - Boss `buf=608` vs `832` (`depth=abcd`): med `16.7` / worst `33.4 ms` (avg `18.29`) vs med `16.7` / worst `33.5 ms` (avg `17.94`).
  - 1-1 `depth=0` vs `abcd` (`buf=832`): med `16.7` / worst `83.4 ms` (avg `19.06`) vs med `16.7` / worst `83.3 ms` (avg `18.92`).
  - Boss `depth=0` vs `abcd` (`buf=832`): med `16.7` / worst `66.8 ms` (avg `19.76`) vs med `16.7` / worst `116.5 ms` (avg `20.20`).
- **Artifacts**: `step2d_1_3_spacing.png`, `sheet_idle.png`, `sheet_axe.png`, `sheet_ranger.png`, `cmp_idle_left_abcd.png`, `cmp_axe_left_abcd.png`, `step2d_city_compare.png`.
- **Known Issues / Honest Notes**:
  - In `step2d_1_3_spacing.png`, Technician briefly stood behind Warrior when a flanking Puffling spawned from the left.
  - In `sheet_axe.png` under `abc`/`abcd`, Warrior's raised-axe shadow darkens the purple chest plates slightly (can lift `envIntensity` or fill slightly if chosen).
  - Old `depth=0` ortho camera had `(0,0,0)` projected lower than `depth=a`'s exact ground pin (`feetErrPx: 0`), so `depth=0` sits slightly lower in the contact sheets; a stray leftover damage pop/smoke also appeared on two comparison frames.
  - Boss `depth=abcd` run #1 had one `116.5 ms` spike (runs #2/#3 were `33.5` / `66.6 ms`).
  - Real mobile device / Android APK untested. Stopped after 2D awaiting user ACC (2B not started; no commit/push/deploy).
## 2026-12-25 - [PENDING DEPLOYMENT] Flying dropship and dock control tower in Arctron City
- New `src/arcade-rig/city-dock.js`: the dropship arrives, lands beside CHAR, stays 26 seconds and takes off again on a 74-second loop, with engine glow, dust, shadow and pad lights. Three distant ships cross the sky; the old light dots are gone.
- The glass spire in the plaza is replaced by a dock control tower with a flight board that follows the real ship. The spire is still there: open the city with `?spire`, or set `TOWER` in `city-map.js`.
- CHAR moved from x 4180 to 3980 so the ship fits between CHAR and BASE.
- Checks: no contact with buildings in 560 sampled flight positions, nobody can walk under the pad, all 23 places reachable, 60 fps on the laptop. About 5 KB extra to download, no new images or models.

## 2026-12-25 - [PENDING DEPLOYMENT] Stage 1 Combat 3D — Step 2A-kecil (damage vs nameplate avoidance, Culprit dialog, 5x Boss AUTO, Warrior crop)
- `src/arcade-rig/stage-ui.js`: damage popups now avoid visible hero `.tag` and enemy `.ftag` nameplates (in addition to other damage popups) using smallest-overlap placement across a 6x7 search grid. Stage 1-3 busy check confirmed `hits: []` across 4 damage pops and 4 visible nameplates.
- `src/arcade-rig/stage-ui.js`: added `.st.asking .tag, .st.asking .ftag { visibility:hidden !important; }` toggled while the Culprit dialog is open (and cleared on reset). Verified on Culprit Puffling: `tagsVis: 0` while open, `tagsVis: 4` after closing.
- `src/arcade-rig/stage-ui.js`: removed unused `popSeq` variable.
- AUTO Boss 5x per version (x2 speed, no FPS/ms benchmark per instruction): Current (`1480/1290/1120`) **4 WIN + 1 TIMEOUT** (run 1 timed out at 101.2 s with boss HP `58%`, cause not yet isolated); avg over 4 wins: **45.7 s**, Warrior **768.3**, Ranger **825.0**, Technician **1,000.0**, total **2,593.3/3,100**. Backup (`arcCharcombat3Dproto01`) **5/5 WIN**; avg: **47.4 s**, Warrior **602.8**, Ranger **362.0**, Technician **861.0**, total **1,825.8/3,100** (2 heroes downed on run 5). No distance reduction needed.
- Warrior 100% native-pixel crop comparison (`360x420`, `dpr: 1`, canvas `1558x876`): backup dynamic (`warrior_crop_before_dyn.png`) vs locked `768x608` (`warrior_crop_after_768.png`). Locked `768x608` is visibly slightly softer on helmet horns/chest seams/ink lines when zoomed 100% (fine at normal view); backup script intercepted `combat-mecha.js` but `__wAll` did not log exact frame sizes in that run.
- City `http://localhost:4180/hud-preview/city/arctron-city.html` re-checked after edits (see Step 2A-kecil report). `combat-pose.js` untouched; no FPS/ms benchmark run; no commit/push/deploy.

## 2026-12-25 - [PENDING DEPLOYMENT] Stage 1 Combat 3D — Step 2A (lag diagnosis, buffer lock, boss separation, damage spacing)
- Diagnosis (2A-1, no repo edits during profiling): Stage 1-1 dynamic rAF avg 30.15 ms (max 83.3), JS avg 29.20 ms, `gpuFinish` 0.01 ms (CPU/JS-bound), `setSize` 2.09/f (2.61 ms, 8.3%), `R.render` 3.03/f (7.18 ms), `texImage2D` 0.08 ms. Boss dynamic rAF avg 28.09 ms, JS avg 26.87 ms, `setSize` 2.21/f (2.54 ms, 9.0%). Top hotspot (out of scope): `combat-pose.js` `updateMatrixWorld`/`multiplyMatrices`/`updateWorldMatrix` = 29.1% (1-1) / 31.5% (Boss).
- `setSize` A/B proof (locked vs dynamic): Stage 1-1 JS avg 29.20 -> 23.64 ms (-5.56 ms, max rAF 83.3 -> 33.5 ms); Boss JS avg 26.87 -> 22.46 ms (-4.41 ms, max rAF 49.9 -> 33.4 ms).
- 3x alternating Boss benchmark (current vs backup `arcCharcombat3Dproto01`): current JS avg 25.53 ms (rAF 26.59) vs backup JS avg 25.52 ms (rAF 26.34) — 0.01 ms diff (earlier 30.52 ms was single-run variance, not a Step 1 regression).
- Changes (2A-2): `hud-preview/city/combat-mecha.js` locked studio buffer to `768x608` (0 `setSize`/f) and marks `this.me.__drawn3d = this.T`; `src/arcade-rig/stage.js` separated Boss reach (`ranger 1480`, `technician 1290`, `warrior 1120`) and skips 2D `drawTrail()` only when `h.__drawn3d === this.T`; `src/arcade-rig/stage-ui.js` added width-aware damage popup avoidance and fixed duplicate Culprit nameplate (`!/culprit/i.test(f.name)`).
- Verification (2A-3): 1-1 rAF avg 27.53 ms / JS 26.51 ms (`setSizeCalls: 0`), Boss rAF avg 23.22 ms / JS 22.30 ms (`setSizeCalls: 0`), `STAGE_ERRORS: NONE`; City 0 app errors. Known remaining items addressed or tracked in 2A-kecil above; real mobile/APK untested.

## 2026-12-25 - [PENDING DEPLOYMENT] Stage 1 Combat 3D Baseline & Step 1 (formation, staggered damage numbers, enemy HP labels)
- Backup Master: saved working 3D Stage 1 baseline (Warrior, Ranger, Technician) to `hud-preview/backups/arcCharcombat3Dproto01/`.
- Step 0 baseline metrics (Edge, `127.0.0.1:5174`, 3x 3D heroes): Stage 1-1 Shadows ON avg 31.46 ms (31.8 FPS, p95/max 50.0 ms), Shadows OFF avg 30.71 ms (shadow cost ~1.82 ms/f); Boss 1-5 Shadows ON avg 26.59 ms (37.6 FPS), Shadows OFF avg 25.84 ms (shadow cost ~1.52 ms/f). Found dynamic `st.R.setSize()` switching (808x640 / 970x768 / 1051x832).
- Step 1 changes (`src/arcade-rig/stage.js` & `src/arcade-rig/stage-ui.js`): spread `PARTY` formation (Warrior `[0,0]`, Ranger `[-860,-260]`, Technician `[-520,320]`), wider `SUBS` spawns, hero-hero soft separation in `stride()` (360x220), crisp English enemy nameplates + HP bars via `foeHead(f)` / `foeLabels`, and lifted/staggered damage popups.
- Verification: Stage 1-1/1-5 `STAGE_ERRORS: NONE`; City `CITY_ERRORS: NONE`.
## 2026-12-25 - [PENDING DEPLOYMENT] First Skydock Market corner in Arctron City
- Armor Master now stands in a cargo-container shop with a loading deck and stairs behind it. Frame Bay (CHAR) is a container dock moved from x 4500 to 4180, next to a landing pad with a parked dropship. Mailbox is a real terminal with a lit screen. The dusk sky is warmer.
- Four Sketchfab models (CC BY 4.0, see `Arctron-assets/CREDITS.md`). 126 MB of originals shrink to 762 KB with `hud-preview/city/tools/make-city-kit.mjs`.
- `src/arcade-rig/city-kit.js` draws textured objects with normal maps in the existing city engine. If its files do not load, the old buildings stay.
- Tested on the laptop: routes to all 23 places work, 60 fps in the busiest view.
- Before deploying: the four authors must be named on a credits page inside the game.

## 2026-12-25 - [PENDING DEPLOYMENT] 3D fight poses cost about a third, and look exactly the same
- `hud-preview/motion-lab/combat-pose.js` only. One pose recalculated 16,000-27,000 matrices in a tree of about 800 objects; now a matrix is calculated again only when that bone or one above it moved. The collision arithmetic is the same, without thousands of small arrays; the shield no longer searches for a free place that is overwritten right after.
- Checked against the old file: 33 combinations of class, set (1 / 32 / 42 / 55), weapon and shield, every move plus standing, walking and running, about 38,000 poses, all bones, gear and weapons: difference 0.
- `apply()` mean per pose, before and after: Warrior axe 3.25 to 0.78 ms, Warrior sword + shield 3.61 to 0.87, Ranger rifle 4.98 to 1.21, Ranger launcher 5.99 to 1.58, Technician rifle 3.17 to 0.91.
- Stage 1-1 with three 3D heroes (headless Chrome on the laptop, two clean pairs of runs): poses 9.7 to 3.7 ms and 12.0 to 4.0 ms per frame, script time per frame 21.7 to 17.1 ms and 29.3 to 19.3 ms. Not measured on a phone.

## 2026-12-25 - [PENDING DEPLOYMENT] City no longer freezes when a shop NPC is prepared
- Walking up to a shop froze the picture for 199-289 ms; now the longest frame is 45-102 ms (same laptop, headless Chrome). First drawing of the NPC in the shop: 270-685 ms before, 27-40 ms now.
- `gear3d.js` / `npcs.js`: optional `pace.rest`, set only by the city, spreads image and body building over frames. Without it (workshop, combat, `?bake`) everything is built at once as before.
- `city-mecha.js`: textures and shaders go to the GPU one at a time before the shop opens; only the last two shop NPCs stay in memory.
- Citizen and NPC sheets checked by baking all 20 again: no visible difference from the files in use, so none were replaced. No citizen or NPC wears Set 42.

## 2026-12-25 - [DEPLOYED] Lighter first load for the city page
- Live since 2026-12-25, commit `8762170`. Live check at a simulated 10 Mbps: 5.75 MB, city after 7.3-7.7 s, all 12 NPCs after 10-13 s. Rollback copy on the server: `/root/focus-rpg-backup-20261225-0019-lite` (includes the old `dist`).
- First visit went from 16.5-16.9 MB to 5.75 MB. At a simulated 10 Mbps phone connection the city shows after about 7 s instead of 18 s (laptop test, not a real phone).
- `server.js` compresses JS, CSS, JSON and HTML (`compression` package, new dependency). `/api` is left out because of the live save stream. The main game gets this too.
- `mecha_city.glb` (606 KB instead of 3.5 MB: only Walking and Running clips, 1024 px WebP texture), WebP panel and logo. Made by `hud-preview/city/tools/make-city-lite.py`; original files unchanged.
- City loads only the footstep sound; the other 44 load when a fight opens. Stage 1 loads its sounds as before.
- Important files are preloaded, people sheets load four at a time, and a dropped people sheet download is retried up to three times.

## 2026-12-24 - [DEPLOYED] Arctron city demo page on the live site
- Address: `/arctron-city.html`. Sample player, no login. `vite.config.js` builds it as a second page, `server.js` serves it.
- It shares its address with the real game, so a guard script at the top of `arctron-city.html` gives it separate browser storage and answers `/api` with sample data. The real save and login token are never read or written.
- Shipped at the user's direct request, so it did not wait for a batch of five changes.

## 2026-12-24 - [DEPLOYED] Commit 92e5016 live on Contabo
- Live: craft and mining shop fixes, English game and server messages, unused old images removed, app address moved to Contabo. Everything below marked pending and living in `src/`, `public/` or `server.js` went out with this commit.
- In the repo but not reachable on the live site: the 3D city, NPC and mecha workshops in `hud-preview/`. The app build does not include them.
- Server folder is `/opt/focus-rpg`. `deploy.ps1` still points to `~/focus-rpg`, which does not exist there, so this deploy was done by hand: build beside the live site, then swap.
- Rollback copy (data, old build, commit id): `/root/focus-rpg-backup-20261224-1711` on Contabo. The server still has its own small uncommitted edit in `src/App.jsx` (landscape on the loading and login screens).

## 2026-12-24 - [PENDING DEPLOYMENT] NPC shop rooms in the local city
- 12 rooms made in Google Flow (project "Arctron", 0 credits), one per NPC, in `public/assets/arctron/mecha/rooms/` (24 webp, 2.7 MB; originals in `ref/Arctron/NPC Arctron Char/rooms/`), shown as the shop background.
- New shop panels for all 12 NPCs (`hud-preview/city/ShopPanel.jsx`, `shop.css`): Oxanium/Saira fonts, real item art, no emoji, replies spoken by the NPC instead of browser alerts. Prices and rules still come from `gameStore`. `NpcModal` and the live game are unchanged.
- The NPC inside the shop is the live 3D model from the NPC workshop (`NpcLive.jsx`, `City.host/drawHost` in `city-mecha.js`): shifts weight, looks around, gestures when it talks. The flat cutout is only a fallback.
- The 12 NPCs outside the shops now use their own bodies (`mecha/people/npc-*_stand.webp`, 1.9 MB, made with `arctron-city.html?bake`).
- Player walk: body drawn on twos (12 poses/s) while position and camera stay at 60 fps. Hero cost per frame fell from 6-8 ms to about 1 ms. Walk speed 1.45 to about 1.95 m/s, faster turning and response, pushing the joystick to the edge runs.
- Fixed in `gameStore` (used by the live game too): `craftShard`/`craftArcanite` took the materials and CRD, then crashed before giving the item; now cost and item are one update. `buyFromNpc` refused all Mining Supplier goods; it now sells the 5 items at the prices already shown.

## 2026-12-24 - [PENDING DEPLOYMENT] NPC Char tab: Armor Master, Potion Merchant and Mining Supplier, 12 of 12 done (local test)
- The last three NPCs were redesigned in Google Flow (project Arctron, 0 credits), approved, and built in 3D: Armor Master (anvil head with one amber slit, three stacked steel plates per shoulder), Potion Merchant (real glass flask with glowing fluid, steel cage, curved back shield, bottle stopper head) and Mining Supplier (open ore hopper full of rocks, no head, one caged headlamp). Sheets are in `ref/Arctron/NPC Arctron Char/`.
- New `npc-solids.js` holds the shapes a flat sheet cannot give: turned parts, glass, fluid, folded plates, dome shield, rocks. `make-npc-art.py` handles the Flow 2K sheets, a wider canvas for the hopper, and the Potion Merchant's legs, which the side view had drawn facing backwards.
- Checked in Stand, Guard, Walk and Run from several angles; no console errors; the other nine NPCs still load.
- Known limits: areas the arm hid in the side sheet are plain paint, and the fluid does not slosh.

## 2026-12-24 - [PENDING DEPLOYMENT] Android APK 1.0.2 rebuilt for Contabo
- `rising-fantasy-1.0.2.apk` (5.8 MB, versionCode 3, gitignored) opens https://focus.158.220.93.129.nip.io. The app is a thin wrapper, so server updates reach it without a new APK. Signed with this laptop's debug key (SHA-1 `1F:27:D7:CD:64:93:A7:7E:F1:67:21:EE:4B:D6:A1:28:E2:8B:30:C6`), which differs from the old APK: uninstall the old app first, and add this SHA-1 in Google Cloud for Google login. Not tested on a phone yet.

## 2026-12-24 - [PENDING DEPLOYMENT] Server address moved to Contabo
- App address is now https://focus.158.220.93.129.nip.io in `.env`, `capacitor.config.json` (and its Android copy), `deploy.ps1`, `CLAUDE.md` and `AGENTS.md`. The old address serves an unrelated site: APKs built before this must not be shared. Local files only, no server was touched.

## 2026-12-24 - [PENDING DEPLOYMENT] NPC Char tab: five more NPCs in 3D, 9 of 12 done (local test)
- Weapon Master (ammo turret on top, red slit eye), Enchantment Master (glowing coils over the shoulders, chest reactor), Warehouse Keeper (cargo container torso, sensor bar), Auction Manager (data tube head, bronze collar, chest screen) and Eminence QM (ivory and olive officer, square shoulders, long skirt plates). Sheets were made in Qwen and saved in `ref/Arctron/NPC Arctron Char/`.
- `make-npc-art.py` now handles the Qwen sheets (shared scale, clean foot mirrored over the watermark). `npcs.js` has a glowing ribbed hose. Checked in Stand, Guard, Walk and Run; no console errors; the first four NPCs are unchanged.
- Known limits: areas the arm hid in the side sheet are plain paint, and in Guard the Weapon Master's turret covers his eye. Armor Master, Potion Merchant and Mining Supplier have no sheet yet: Qwen's copyright filter rejected them.

## 2026-12-24 - [PENDING DEPLOYMENT] Repo cleanup rules (.gitignore)
- Heavy workshop files (Blender scenes, test renders, reference clips and backups, about 2.5 GB) and headless browser profiles are now ignored, so `git add .` in `deploy.ps1` no longer picks them up. New files to commit dropped from 2.6 GB to about 63 MB. Nothing was deleted from disk.

## 2026-12-24 - [PENDING DEPLOYMENT] NPC Char tab: Guild Manager, Premium Shop and Quest Manager in 3D (local test)
- Three more NPCs built from their approved sheets, so 4 of 12 now work in `hud-preview/mecha-lab/npc.html`: Guild Manager (tallest, horned shoulders, single red slit eye, long rigid skirt plates), Premium Shop (slim, white and magenta, chest crystal, four pairs of fins), Quest Manager (thin android, fin head, two amber lenses, data tube and antennas).
- New shared helpers: `npc-parts.js` (body pieces) and a flat plate piece in `npcs.js` for skirts, fins and shoulder covers. Checked in Stand, Guard, Walk and Run; no console errors, Mecha tab still fine.
- Fixed: the arm spread added up every frame, which slowly turned the arms behind the body while standing.
- Known limits: skirt plates are partly plain paint because the arm hid them in the sheet; feet of the Quest Manager are simpler than the clawed feet in the art. The other 8 NPCs wait for sheets; Flow still reports its usage limit.

## 2026-12-24 - [PENDING DEPLOYMENT] NPC Char tab in the Mecha Workshop: Craft Master in 3D (local test)
- New tab `hud-preview/mecha-lab/npc.html` (port 4177), same layout as the Mecha tab, listing all 12 city NPCs. Craft Master is the first one built in 3D (Stand, Guard, Walk, Run); the other 11 buttons stay disabled until their model exists. Not used in the city or the live app yet.
- Every NPC gets its own body and face, unlike the three classes, in the taste of the RF Online Accretia NPCs (working machines shaped by their job). The user approved the 12 designs made in Google Flow (0 credits).
- Approved front / side / back sheets are kept in `ref/Arctron/NPC Arctron Char/`: craft-master, guild-manager, premium-shop, quest-manager. The other 8 still need a sheet; Flow stopped at its usage limit.
- Same format for all: `make-npc-art.py` cuts a sheet into three textures (`public/assets/arctron/mecha/npc/`), `npc-<id>.js` holds one body, `npcs.js` is the list plus hoses, hand paint and arm clearance. `mecha.js` and `gear3d.js` are unchanged; `index.html` only got the tab link.
- Known limits: the torso side hidden behind the arm in the sheet is filled with plain paint, not original art; not tested on a phone.

## 2026-12-24 - [PENDING DEPLOYMENT] 3D characters in the Arctron city (local test)
- Every character in `hud-preview/city/` is now the 3D mecha from the workshop: the hero, 12 NPCs and 9 citizens. The old 2D puppets are no longer drawn or loaded there. Combat still uses the 2D rig and is unchanged; the 2D files stay on disk.
- `hud-preview/city/city-mecha.js`: the hero is rendered live (turns to any angle, Stand / Walk / Run, Shift runs), with all five gear slots and sets 1, 32, 42 and 55. New switch in the city for Warrior / Ranger / Technician.
- NPCs and citizens use pre-rendered sheets (`public/assets/arctron/mecha/people/`, 14 files, about 2.6 MB) so the city stays light. After changing a set in the workshop, open `arctron-city.html?bake` to render them again; saving the files is a manual step.
- `hud-preview/mecha-lab/mecha.js`: character engine split out of `lab.js` so workshop and city share the same one. New relaxed `Stand` clip.
- Walk and run speed matched to the feet: planted feet drift 0.2 cm per frame walking, 0.9-1.7 cm running.
- City characters no longer look dull: same lights as the workshop, no dark lamp tint, thinner outline when small; NPC and citizen sheets rendered again.
- Character light then dimmed about 10-15% after user feedback (main lamp and exposure lowered, colors kept): blown-out white areas on the measured sets fell from up to 9% to 2% or less. NPC and citizen sheets rendered again.
- Room for many players: 100 extra pre-rendered characters on screen cost about 2.5 ms per frame on the PC (7.3 ms in total); one live 3D character costs about 3 ms, so other players should use pre-rendered sheets.
- Live lighting: the hero is lit from the real side and color of nearby city lamps, stalls and spotlights. NPCs and citizens (pre-rendered) only take on color and brightness.
- `src/arcade-rig/city-life.js` (new): 4 floodlight towers with moving beams (2 at the HQ, 2 on the plaza, solid for path finding), 2 searchlights on the HQ roof, 2 patrol drones, welding sparks, steam bursts, amber and red warning lights. All from code, no new images.
- Known limits: no weapons in the city, Ranger and Technician sets are still the simple version, not tested on a phone.

## 2026-12-24 - [PENDING DEPLOYMENT] Mecha Workshop: 3D mannequin with Set 42 (local test)
- New local page `hud-preview/mecha-lab/` (port 4177, `/hud-preview/mecha-lab/charArctron-lab.html`): one rigged mecha with 35 motions, turnable, every gear slot on/off, current 2D look beside it. City, combat and the live app do not load it.
- Base: `public/assets/arctron/mecha/mecha_base.glb` (3.6 MB), a lighter copy of the user's own `Mecha_Warrior_FixHand.glb` made by `shrink-glb.py`; bones and motions unchanged, hips and shoulders set wider in code.
- Set 42 (`set42.js`, built by `gear3d.js`) is solid 3D pieces wrapped in the existing front and back art, each fixed to one bone, so nothing stretches. Skirt plates hinge at the belt. No new art, no Blender, no credits.
- Helmet rebuilt after user feedback: separate brow, snout, horns and spikes, with the original side-view helmet art on the cheeks. A real neck column and nape guard now join head and chest. Lower shoulder spikes follow the arm bone, hip plates sit further out, arms open slightly while walking and running.
- Broad armored silhouette: with armor on, the arm joints move outward, the chest is about 24% wider and the pauldrons 20% larger; without armor the bare width returns. New ring collar around the neck, low in front and high at the back.
- Hands: buttons Auto / Open / Relaxed / Fist drive the finger bones; walking now uses the relaxed hand.
- Legs rebuilt (the first ones looked like clown boots): hard-edged pieces instead of rounded ones (`hull()` in `gear3d.js`), with thigh plate, pointed kneecap, tapered shin guard, ankle cuff, calf fin and a slim plated boot.
- Arms: hands back to normal size (they were 45% oversized), and upper arms, elbows, gauntlets, cuffs and hand plates rebuilt in the same hard-edged style as the legs.
- Bracers: seven sharp spikes per arm, large at the elbow and smaller toward the hand. Hands enlarged x1.5 at the user's request with matching cuffs, seated deeper in the cuff; the workshop has a Hand size slider.
- Sword Lv.42 (`sword42.js`): solid 3D blade modelled on `defallfactionslv42sword.png`, held in the closed right fist, with a Weapon button. The blade direction is set for Stand, Walk and Run; attack clips keep their own wrist motion.
- Hip plates now follow the thigh in every direction; overlap with the thigh drops from up to 61% (high kick) to a constant 13%.
- Hands replaced (`hand3d.js`): the mannequin's own fingers were too small to hold a handle. New robot hand with a palm and five fingers of three segments; the finger bend is computed so every finger segment touches the sword handle. Used with and without gloves (gloves add the plates). Hands were later scaled to the original art (wrist to fingertips about 19 cm).
- Bare bodies (`bare.js`, `make-bare-art.py`): Warrior and Ranger with a Body switch. Bone lengths, shoulder and hip width follow each original picture; the front outline comes from the front art, depth from the Warrior side art. Any Set 42 slot turned off shows the bare Warrior part.
- Boots (bare and Set 42) shorter, slimmer and turned from 18 to 6 degrees outward.
- Back of the knee (`kneeLinks()` in `gear3d.js`; Warrior, Ranger and Set 42): the plain black box is now a hinge with seven rigid overlapping ribs that share the knee bend, like a lobster tail. Bare bodies also get dark brackets above and below. Checked numerically in all 35 clips, by eye in walk, run and high kick.
- Fingers (Hands: Auto) now follow the clip finger by finger, measured from the clip's own finger bones; before, all four copied one average, so the pointing index in Taunt was a closed fist. Full fists and the sword grip are unchanged. Walk and hit reactions keep the relaxed hand.
- Bare Technician added to the Body switch (`bare.js`, `make-technician-art.py`), built from its own concept art front and back: antennas, shoulder spikes, belt pouches, canisters, screen device, orange lights. The left-arm gun is a separate item with its own Arm gun button, off by default, not part of the body or gloves. The Meshy GLB is used only for bones and motions (user: too hyperrealistic). Limits: side textures borrowed from the shared Warrior side art, no Technician gear yet.
- Warrior sets 1, 32 and 55 (`sets.js`), built as solid pieces from the existing front and back art, no new images. New Set row (1 / 32 / 42 / 55); each gear button puts on or removes the piece of the chosen set, so slots can be mixed. A set is built the first time it is chosen. Arm width follows the worn armor. Ranger and Technician sets 1, 32, 42 and 55 (`sets-light.js`, art assembled by `make-set-art.py` into `mecha/sets/`): their art only has loose pieces and no full body or back view, so the bare body recolored per set is the base, with the original chest, shoulder, skirt, glove, boot and helmet art fitted on top. Their backs are therefore not original art. Every slot works separately on all three bodies. Warrior Set 55 was then reworked into a black and blood-red tyrant look: folded chest plates, raised crystal lamps and eyes as their own meshes, three-layer pauldrons, a standing collar, plated thighs and curved horns and claws. Its colors are changed when the art loads (`tone`), the art files are untouched, so it no longer matches the white and red picture used in the live app. Weapon library started (`weapons.js`): each weapon lists its classes and level, and the workshop has a Weapon row. First batch is four rifles (Lv.1/32/42/55, `guns.js`, about 1,700 to 2,300 triangles each) for Ranger and Technician, built from the existing 2D gun art straightened by `make-gun-art.py`. Both hands hold the rifle while standing, walking, running, guarding and shooting (`hold.js`); the Shoot motion is Mixamo Firing Rifle moved onto the mecha skeleton by `make-rifle-clip.mjs`. Three Arctron launchers (Lv.32/42/55, `launchers.js`, about 2,300 to 3,200 triangles each) follow for Ranger; Lv.42 is fired from the hip and its grip is our own addition because the art has none. Six more swords (Lv.1 A to D, 32, 55) and three axes (Lv.32/42/55) follow for Warrior: `make-blade-mesh.py` cuts the outline from the clean `forged/weapon` art and shapes the thickness, `blades.js` loads it (about 1,600 to 3,000 triangles each). Five shields (Lv.1/10/32/42/55, `make-shield-mesh.py` and `shields.js`, about 1,800 to 8,600 triangles) for Warrior, strapped to the left forearm and worn together with a sword or axe, and one deployable Arctron Tower for Technician (`tower.js`, 7,534 triangles, built from code after `arctron_tower.png`). Weapon code now lives in `hud-preview/mecha-lab/weapons/` (scripts in `tools/`) and its art in `public/assets/arctron/mecha/weapons/{sword,axe,rifle,launcher,shield,clips}/`; the workshop shows one row per category. Lava Blade (Diaochan's Meshy sword) retopologised from 347,525 to 4,999 triangles with its colours and carving baked to new textures (`tools/lava-read.mjs`, `tools/make-lava-blade.py`, `lava.js`), in two colours for Warrior: Sword Blood 55 (black and blood red, matches Set 55) and Sword Lava 55 (original orange); the original model is unchanged. Workshop only, the city and the live app do not use them yet. Warrior Set 42, approved by the user (old look: `?old42` in the address): the black and white blotches on the skirt and legs are softened when the art loads (`set42-look.js`), same brightness, slightly richer purple; helmet, chest, shoulders, arms and the art files are unchanged. A first, darker version of the whole set was rejected as too dull. Shields no longer cut through the bracers: the left bracer spikes (Sets 42 and 55) come off while a shield is held, the shield sits 6 to 11.5 cm further out depending on the bracer, and its grip pad stops behind the plate; 0 hits in 2,160 poses (4 sets, 5 shields, 36 motions). In the Mecha Workshop the shield also slides toward the hand when the shoulder armour would cross it: about 1,260 of 2,220 poses touched before, 86 after, mostly in boxing and combo moves with Sets 42 and 55. The Motion Workshop places the shield itself and does not use this slide. The workshop's right panel now shows the white-background Flow sheets as reference (`ref/arctron-facing/`, front / side / back, following the class and set worn; bare bodies too) in place of the old 2D screenshots `now-*.jpg`, which were deleted. Ranger and Technician sets show their gear pieces, since no full sheet exists.
- New dependency: `three` 0.188.0. Known limits: Ranger borrows the Warrior back and side art, Ranger and Technician have no weapon, not tested on a phone.

## 2026-12-23 - [PENDING DEPLOYMENT] Walkable Arctron city (local workshop)
- New local page `hud-preview/city/arctron-city.html` (launch entry `arctron-city`, http://localhost:4180/, which redirects to it): walk around the Arctron city by click/tap, joystick or WASD, with a following camera and hard map edges. The live app does not load it.
- 23 places open the real app screens in a framed window: 7 halls (T-MINE, GEARS, CHAR, BASE, ASCENSION, BATTLE, DEPLOY), 12 NPC stalls, 4 boards (MAILBOX, RANKS, EVENT, LIBRARY). Equipping gear in GEARS changes the walking hero at once.
- Engine: `src/arcade-rig/city.js` (extends Stage), `city-build.js` (3D buildings from code), `city-map.js` (layout), `world-nav.js` (collision and path finding). NPCs and citizens are baked sprite sheets of the rig, the light version planned for other players.
- Two cameras: a higher Ragnarok-like view (default) and the first, lower one; switch with the Kamera button or key C.
- The new-style Weapon Master, its live shop scene and its art were removed at the user's request (style did not match the other NPCs). The weapon seller now uses the same rig as the other city NPCs and opens the normal shop window; buying still works.
- Warrior in the city now matches the Weapon Master's realistic metal look: all 4 Warrior gear sets, body and 10 weapons repainted by `hud-preview/city/tools/` (same outlines, so the rig and moves are unchanged) into `public/assets/arctron/forged/`, switched on by `src/arcade-rig/gear-forged.js`, imported only by the city. `gear.js` got a small optional hook for it; `city.js` has softer body light and city lamp tint. Combat keeps the old art. Ranger and Technician not done yet.
- Repaint switched off the same day after the user rejected the look (characters went dark and muddy): the import is commented out in `hud-preview/city/rig.js` and the city light changes in `city.js` only run when it is on. The city shows the original Warrior art again; the repainted files are kept.
- No weapons in the city: `City.dress` takes weapon and shield off everyone (hero, NPCs, crowd); stats and equipment are untouched. The hero stands relaxed and swings the arms while walking.
- Pants rig (`engine.js`, shared with combat): the long front plate had no joint and hung still. It now has a hinge under the belt (`m.loin`): the forward thigh pushes it, the rear one pulls it a little. Lv.1, 32, 42 and 55 checked; 48 combat moves checked (no bad values, no GL errors).
- Pants plate follow-up: it leaned about 34 degrees in the wide fighting stance; the swing now uses both thighs, so it hangs straight in guard and still swings while walking. Thin leftover strips beside the plate removed for Lv.32, 42 and 55 (`lone()` in `gear.js`).
- City: the hero now faces the way he walks. W shows his back, S his front, A/D the side; diagonals keep the current view so it does not flicker (`heading()` in `city.js`, same for the joystick and tap-to-walk). All five gear slots still swap live in every view; art for a new piece is loaded before it is worn. No front/back art yet: mantle (not drawn there) and the Ranger/Technician Lv.32 sets (side view stays).
- Front and back views: `src/arcade-rig/facing.js` is a second 2D puppet with one skeleton for all sets; every slot swaps on its own. When armor and pants come from different sets, the bare waist is drawn underneath so no gap shows. Walking and running were rebuilt: legs are solved in 3D from hip to ankle, limbs are mapped on tubes so they bend and shade as volumes instead of flat cards, shoulders and hips counter-rotate, and the workshop has Stand / Walk / Run for the 3/4, front and back views. Unarmed hands are now closed fists in every view (the sword-grip hand without a sword looked like a crab claw). The Lv.1, 32 and 55 backs were redrawn in Flow (armored back plates with a light bar, belt, long rear loin plate) because the first ones looked like the bare robot. Art ready for Bare, Lv.1, 32, 42 and 55 (Flow turnaround, cut with `tools/facing-matte.py`, saved in `public/assets/arctron/facing/`). Workshop buttons: Side view, Front view, Back view, Walk.
- City camera zoom 100-300%: mouse wheel, pinch, + / - keys and on-screen buttons; the level is remembered. Characters are drawn sharper, and long NPC weapons are no longer cut off.
- City opens faster: the preview only re-reads changed files, and the player gets in before the NPCs are ready.
- The `?walker=warrior-42` trial now uses real video frames (9 Qwen clips, 270 credits): walk and run seen from the side, front and back, a full body turn, breathing idle, and a jab-cross-uppercut on J. Shift, a fully pushed joystick or a far tap runs. Frames follow the distance walked, so the feet do not slide. Code `src/arcade-rig/city-sprite.js`, art `public/assets/arctron/hero/` (5 MB), scripts `hud-preview/city/tools/clip-*.py`. Limit: the armor is part of the clip, so parts cannot be swapped; the default city hero keeps swappable gear.
- Next, in the workshop first and not in the city: a bare Arctron body mesh with PBR and normal map as the base, then armor pieces fitted on it. Front, side and back source pictures are in `ref/arctron-base/`; no mesh exists yet.
- City lamps and shop shelves (for example the Potion Merchant's green boxes) are shaded with gradients and edges instead of one flat color (`src/arcade-rig/city.js`).
- Runs on demo data with stubbed API answers and never contacts the real server. The Lumora Fields walking map is parked in `lumora-map.js`.
- City walk (2026-12-24): the hero now walks at a normal pace, copied from 5 bare-warrior reference clips onto the rig, so all five gear slots still swap. 12 drawings per cycle (on twos), left mirrors right, planted feet do not slide. Hold Shift to run; touch and tap-to-move only walk for now. Diagonal up shows the back, diagonal down the 3/4 front.
- Walking hands and body (`engine.js`, `gear.js`, only while walking or in the city): closed fists sized to the cuff, back of the hand with the thumb on the blade side when holding a sword, wrist stays attached; chest, hips and shoulder plates no longer sway. Lv.55 side view: pants plates narrowed to match the front, tail plate added behind.
- City hero height: the front and back views were 7-10% shorter than the side view (and than every other citizen, who is always drawn from the side). Both views are now scaled 1.1 from the feet, city only.
- City side view: the centre line of the chest and pants plates (groin plate included) now turns with the body instead of facing the camera; walking and city only.
- City set switcher: a "My gear / Bare / Set 1 / 32 / 42 / 55" row under the zoom. Preview only: it changes the look, not the equipped items.
- Gear plates are rigid in the city and while walking (`engine.js`, `facing.js`): each boot, arm, thigh, hip and chest plate only moves, turns and foreshortens; nothing bends except the ankle joint. Hip plates swing 40% less than the thighs. The bare body keeps its soft joints.
- City turning: the 60% squash is gone. Left and right swap through a short front-facing drawing, front and back through the side view.
- City run (Shift) is now a real run, not a faster walk (`engine.js`, `facing.js`, `city.js`): copied from the existing Lv.42 run clips (no new credits). Body leans forward, elbows bend about 90 degrees, heels kick up behind, both feet leave the ground; about 2.5 times the walking speed. Works with every set, side, front and back.
- Front and back shoulder plates are pinned to the body and no longer stretch or shrink with the arm swing (walk and run); boots, thighs and forearms are pinned at their joints, so pants and boots no longer separate.
- While running, chest, neck, head and shoulder plates move as one solid block in every set and view (the twisting chest stretched the art); only arms, legs and the up-down bounce move.
- Back view hands: the fists showed the back of the hand (front-view art) while the body faced away. Each set now has its own back-view fist (little-finger side and palm, fingers curled in), built from the original back art by `hud-preview/city/tools/back-fist.py` into `facing/<set>_back_hand.webp`; no credits used. The forward arm no longer flattens when walking away.
- Front and back view arms: the forearm and upper arm art was squashed and slanted to fake depth, so it looked like folded paper. Each arm bone now only rotates at its joint and keeps its shape, in every set, walking and running; walking arms bend slightly inward when they swing forward.
- Back view arm swing: both hands ended up on top of the hips. The hands now stay beside the hips, and the arm that swings forward is drawn behind the body, walking and running, in every set.
- Side view belt: the pants plate was a flat strip on one side of the hips, tilted and riding up over the belly. In the city and while walking, every set now wraps its front and back belt art around the waist at the same height as the front view. Thigh plates now follow the thigh bone (85% walking, 90% running, was 60%). Combat keeps its original pants.
- Combat unchanged by the walk work: 11 loadouts (sword, shield, axe, gun) in every move, 8 moments each, drawn at the same positions as before.
- Test: `node hud-preview/arcade-rig/city-map.test.mjs`. Not yet checked on a physical phone.

## 2026-12-23 - [PENDING DEPLOYMENT] App text in English
- All hardcoded Indonesian/Javanese text in the app is now English: screens, windows, alerts, battle log, item/job/Ascension descriptions, Auditor Room and server replies (`src/screens`, `src/components`, `src/store/gameStore.js`, `src/data`, `server.js`). Text only, no logic changed.
- The Indonesian choice in Settings still works for the texts in `src/lib/translationData.js`; everything else is English in both choices.
- Items already stored in player saves may keep their old Indonesian description.

## 2026-12-24 - [PENDING DEPLOYMENT] Motion Workshop: 3D Warrior performs the combat moves
- New separate page `hud-preview/motion-lab/motion-arctron.html` (workshop only). `charArctron-lab.html` and Stage 1 are unchanged; the 3D model, gear and weapons from `mecha-lab` are only imported.
- `combat-pose.js` turns each pose of the 2D fight rig into a pose of the 3D bones, so hit frames, damage and sounds keep their timing. It adds what only 3D needs: feet on the ground, both hands on the axe shaft, wrist limits, no half-turn flips of a joint, weapon tip and body above the floor.
- Warrior with Axe 42 and Sword 42: 10 moves each, play / slow / frame by frame, five views, the current 2D rig beside it, sets 1 / 32 / 42 / 55.
- Collisions: shaft, blade, hands, forearms and elbows stay outside chest, belly, hips, head, shoulder plates and thighs. The axe stance now carries the shaft in front of the chest. Measured on every second frame of nine moves with axe and sword (set 42) and axe (sets 1, 32, 55); what is left is contact of 3 cm or less for a few frames. Known: the left hand misses the shaft by up to 17 cm for one or two frames in some fast swings; the knockdown is not covered by the collision check.
- Class switch (Warrior / Ranger / Technician) with every weapon of the 3D library: 9 swords, 3 axes, 4 rifles, 3 launchers (Ranger only), 5 shields, and all sets. Only `hud-preview/motion-lab/` changed; `mecha-lab` is used as it is.
- Guns: the barrel leads the right hand, the stock rests on the right shoulder while aiming, the left hand carries the barrel from below, the biggest launcher is fired from the hip. Shield: on the left forearm, facing the enemy, kept out of shoulder, body, thigh and the own sword; with an axe it hangs on the back.
- Measured with swords and shields 1 / 32 / 42 / 55, axes 32 / 42 / 55, all rifles and launchers. Guns stay out of chest, head, hips and thighs. Known: in Dodge Roll and Bullet Flip the wrist over-bends and the left hand can leave big guns; sword and shield touch by up to 6 cm in the Rocket Thrust wind-up; shield 1 enters the shoulder plate for a moment in Sky Cleaver. Launchers have no 2D art, so the small 2D panel shows a rifle.
- 3D effects (`hud-preview/motion-lab/combat-fx.js`, all shader code, no image files), driven by the same move data as the 2D fight and placed on the real 3D blade and muzzle: slash trails of torn glowing air, ray-marched fire and blast volumes that cool to smoke, bullets and beams, sparks, shell casings, charge glow, floor cracks with flying rock, dust waves, guard film, a light that shines on the hero and the floor, darkening and camera shake. Colour follows the weapon. "Effects" button turns them on or off. Checked live with axe, rifle and launcher: every move, no errors, speed the same with effects on and off (headless PC, not tested on a phone). Not done yet: use in Stage 1, a sword for the 3D Technician, the Technician tower.

## 2026-12-23 - [PENDING DEPLOYMENT] Stage 1 Lumora Fields demo in the rig workshop
- New third tab in `hud-preview/warrior-rig-test.html` (`#stage1`): `src/arcade-rig/stage.js` (engine) + `stage-ui.js` (HUD). Workshop only, the game itself does not load it.
- Real perspective floor (shader), 3D rocks/crystals/thorns, painted trees and plants in depth (`public/assets/stage1/`, 4 Qwen images). Fighters stay 2.5D and scale with depth.
- Sub-stages 1-1 to 1-4 (Puffling, Moss Hopper, Twig Imp, Leaf Boar), each closed by its own Culprit with a signature attack, then 1-5 Lumora Behemoth.
- Moss Hopper reworked (`src/arcade-rig/hopper.js`, `public/assets/stage1/hopper.*`): six jointed legs with feet planted on the ground, tripod grasshopper walk, foreleg claw strikes, wing threat display, hind-leg kick leap, rage below 50% HP, loose falls and death.
- Removed the unused Diaochan HUD preview page; `rig-lab` root now opens Stage 1.
- AUTO by default, keyboard/joystick switches to manual. Culprit rule: fight / only if strong / avoid, or take over by hand.
- Heights: Warrior 220 cm, Ranger 205, Engineer 200; boss 4.5x the Arctron average.
- Puffling rework (`src/arcade-rig/puffling.js`): own bones for ears, crest, tail, rump, legs and jaw; opening mouth with fangs, eyelids, roar, pounce, charge, rolling slam x3 below half HP; soft tumble instead of the rigid flip when knocked down or killed.
- `engine.js`: optional mirror uniform, shadow hook in `layer`, resolution factor `q`, `LIE` export. Defaults leave the old behaviour unchanged.
- Moss Hopper polish (`hopper.js`): no more held poses. Threat display sways and fans the claws one after the other, normal attack coils and recoils, get-up flip turns at an even speed, and a standing hopper sways, cleans its claw or scrapes its hind legs.
- Moss Hopper leaps: ordinary hops cover up to 880 units, and its special is three long leaps over three marks in a row (a fourth, tracking leap when enraged).
- Leaf Boar rebuilt (`boar.js`, art `public/assets/stage1/boar.webp`): own bones for body, head, jaw, tail and four legs. Attacks: horn gore, charge lane (returns when enraged), rear-up ground slam (two extra marks when enraged). Tumbling fall, get-up and collapse.
- Sudden blur fixed (`stage-ui.js`): resolution drops only after sustained slow frames and climbs back once the frame rate is smooth.
- Lumora Behemoth rebuilt from the Qwen 3/4 master (`src/arcade-rig/behemoth.js`, `public/assets/stage1/behemoth.webp`): 11 cut parts, four IK legs that step one at a time, two free arms with foreshortening, body with depth. It walks forward and backward, and turns through a front view when the hero gets behind it.
- Behemoth attacks: two-handed ground shake (AOE, second wave from phase 2), low one-arm sweep (plus an overhead slam from phase 2), rage magic at 70% and 35% HP (roar, giant roots, crystal rain) and an ultimate below 35% (two chest-beam lanes, then a long exhausted opening). Own entrance and collapse. Boss arena widened to the right so the hero can get behind it.
- Behemoth beam impact: rounded flaring tip with light splashes, ground cracks that follow the beam (glow green, then cool to dark), flying soil chunks, sparks and dust.
- First sound pass for the arcade rig (`src/arcade-rig/sfx.js`, 45 WAV files in `public/assets/arcade-sfx/`, 2.7 MB): swings, hits, guns, steps, monster voices, Behemoth roar, quake, roots, crystals, beam. The player only listens to the rig state, so motion and damage are untouched. On/off button in Stage 1 and in the workshop tools.
- All sounds are mixed from audio already in `godot-diaochan` by `hud-preview/arcade-rig/sfx/build.py`; replace a sound by swapping the WAV with the same name. Stand-ins to replace later: real gun shots, animal and boss roars, footsteps on soil, crystal. Still missing: forest ambience, music, button sounds. Check the licence of the source MP3 files before release.
- Sound bass pass: gun shots rebuilt with a longer body, and a generated bass layer added to shots, hits, quakes, steps, roars and the beam; low shelf and limiter in the player.
- Stage 1 weapon switch: Pedang / Kapak / Bedhil buttons (keys 1, 2, 3) under the HP bar, usable mid-fight without restarting the stage. Sword and axe play as Warrior, the gun as Gunner.
- Sound pass 2: most stand-ins replaced with recordings from the user's `Animation-Soundtracks` project folder and the OneDrive `3Dlabs_workshop/SFX` folder (explosions, rock break, sword impacts, monster roar, dragon hurt, screech, beam). Gun shots are now built on real explosion recordings. Peaks are softened so nothing clips.
- Behemoth slams hit hard: a real screen quake (about 55 px at first, was about 9), a short freeze, cracked ground, flying boulders and dust under the hands and at the target; also for the hook, rage, sweep, entrance and death. Smaller quake for Culprit slams. Reduced-motion setting tones it down.
- Sound pass 3: gun shots sharpened (crack peaks at 3-4 ms instead of about 40 ms, shorter body, less masking bass); Behemoth slam, steps, roar, beam and death given longer and louder bass.
- Sound fix: the stage starts by itself but browsers keep audio off until the first click, so it now preloads the sounds and shows a yellow 'click for sound' button. Rapid shots are no longer dropped: when a sound is at its voice limit the oldest one is cut instead.
- Party of three in the stage, all AUTO: Warrior (axe), Ranger (gun), Technician (sword), each with own target, HP, hitstop and hit effects. They walk in formation, split targets and surround a shared one. Click a name (or keys 1/2/3) to lead that hero; Warrior can still switch axe/sword.
- Ranger and Technician wear their own Lv.32 armor sets (new rig tiers `rg32`, `tc32` in gear.js); Technician may now hold a sword in the rig. Workshop armor carries over to the hero of the same class.
- Player-style name tags with the app's Arctron logo (red glow) and HP bar above each hero; tags show the job name only (Warrior / Ranger / Technician); no character names while this is a prototype.
- Harder stage: 5 enemies per group plus one or two reinforcement groups, Culprits bring helpers, more simultaneous attackers, more HP and damage (HARD in stage.js). A fallen hero gets up after 10 s; if all three fall the sub-stage restarts.
- Rendering about twice as fast (mesh points computed once, shared buffers in engine.js) so three heroes stay smooth.
- Sudden blur fixed: automatic resolution could fall to 50%; it now never goes below the screen's own pixels (only dense phone screens may drop, to 76% at most).
- Heroes no longer look thin or paper-like, in the stage and in the workshop: any worn armor now thickens that part (chest x1.16, arms x1.24, legs x1.34; `fat` in engine.js) and Lv.32-55 pants plates keep 84-90% of their width instead of 64-74%. Bare robot unchanged. In the stage the torso turn is softly limited to 58 degrees (plates were seen edge-on).
- Ranger and Technician Lv.32 armor rebuilt as real 3D plates (`rg32`, `tc32` in plates.js: 19 and 24 plate shapes cut from their own art), like the Warrior sets; they were flat pictures before. Their Lv.1/42/55 sets are not in the rig yet, and the Technician still uses the Warrior sword moves.
- Real pause: a `Pause` / `Lanjut` button (key P) in the stage stops simulation, drawing and sound together. The stage also pauses itself when the page loses focus and when Stage 1 is finished, and the workshop no longer loops behind the stage tab, while paused or when left. Fixed: switching tabs quickly could start a second loop. The sound button now reads `Swara ON` / `Swara OFF`.
- Fixed: after a Behemoth ground slam, restarting or jumping to another stage could blank the whole scene. The old quake kept its time stamp while the stage clock went back to 0, so the shake grew without limit; it is now cleared on every start.
- (Balance line below is from the single-hero version.)
- Behemoth balance: AUTO sword, axe and gun all clear Stage 1 without a knock-out (lowest HP in the boss fight about 500 to 700 of 1000). Not yet checked on a phone.
- Battle bar after RF Online Next (`stage-ui.js`): round weapon button with AUTO, switch hero, switch weapon and dodge/guard around it; potion and five skill slots with their own icons at the bottom. The bar follows the led hero and weapon. Phone upright: controls sit below the picture.
- Skill slots cool down after a player press (4 / 4 / 6 / 10 / 15 s; AUTO keeps its own rhythm). Skills, dodge and potion work without leaving AUTO; attack or moving takes over. Holding attack keeps the combo going; a pressed skill survives a flinch. Keys: E/J attack, 1-5 skills, Space dodge/guard, Q AUTO, R weapon, C hero, H potion, P pause.
- All visible text of Stage 1, the enemies, the moves and the workshop page is English.

## 2026-12-23 - [PENDING DEPLOYMENT] Gunner moves for the Arctron arcade rig (workshop only)

- Eight gun moves in `src/arcade-rig/moves.js` (`GUN_MOVES`) after the Qwen 8-panel reference: quick shots, run and shoot, retreat and shoot, slide launcher, jump shot, charged cannon, backflip shots, dodge roll (replaces blocking).
- Shots follow the barrel: bullets and beams leave the muzzle along the drawn barrel angle, and the gunner tilts the gun towards the enemy before firing, also while the enemy is airborne (`aimTick`, `barrel`, `muzzle` in `engine.js`).
- Distance: the gunner stands at x -480 (sword and axe stay at -430), keeps at least about 745 units from the enemy while shooting, and hops back into place instead of snapping. Checked at view widths 1880 and 1600.
- Gunner camera zooms out with the distance to the enemy (down to about 0.7x) and back in on return; retreat, roll and backflip now dash further. The background scales at half the zoom rate and always covers the view (no gaps at four aspect ratios, 0.8 to 2.2).
- Back dash rebuilt from a new 8-panel Qwen sniper dodge sheet (`preview/gunner-dash-ref.png`): coil, push off, airborne lean back with the legs forward and two shots, tuck, long-leg landing, low skid with sparks, third shot from the skid. The hop back to place keeps a wide stance.
- Workshop page: Warrior / Gunner tabs above the stage (opens on Gunner), dodge-then-shoot button (G), 10-hit gun juggle, "NGINDAR!" text on a dodge.
- Live game unchanged: warriors still cannot use guns; Ranger and Technician bodies are not made yet. Sword, axe and shield regression unchanged (12 hits per loadout, no bad values, no GL errors).

## 2026-12-22 - [PENDING DEPLOYMENT] Arctron Warrior arcade rig installed in the real focus battle (local only)

- Rig code moved to one source for workshop and game: `src/arcade-rig/*.js` (lazy-loaded chunk), art in `public/assets/arctron/rig/`. The workshop page sets `window.ARCADE_BASE = '/public'`.
- New `src/components/ArcadeArena.jsx` + `.css`: shows the store's battle ticks as arcade moves (light chain, crit, skill, finisher on kill, hurt/guard/K.O.). Damage, HP and rewards still come only from the store.
- `gameStore.js` `_combatTick`: adds a cosmetic `battle.fx` record per tick (dmg, crit, skill, miss, kill, hurt, block, dead).
- `src/lib/arcadeGearMap.js`: equipped items -> rig gear per slot. Arctron launchers have no rig moves yet, so they keep the old sprite arena; also the fallback without WebGL2.
- `Main.jsx`: arcade layout for Arctron warriors only (landscape: arena left, timer/HP right; portrait stacked). Other races/jobs unchanged.
- Engine: free view/aspect, camera ground anchor, `dispose()`. Enemies: automatic soft-mesh rig for every single-image monster and boss, three more Lv.1 sword variants.
- Known: `resolveItemImage` gives Arctron the launcher picture for all Lv.32+ Greatswords and Oblivion Axe (inventory icon); the arena uses the item name instead. Not tested on a physical phone.

## 2026-12-22 - [PENDING DEPLOYMENT] Arctron Warrior arcade rig workshop (2.5D, local prototype)

- Rebuilt `hud-preview/warrior-rig-test.html` around a new engine in `hud-preview/arcade-rig/` (`gear.js`, `moves.js`, `engine.js`): body cut at joints in the browser, 2-bone leg IK, pseudo-3D torso/head yaw, cape chain. No Tripo/Blender.
- Gear for 8 slots is placed with the LOCK-GEARS-CALIBRATION warrior values and bound to bones per slot, so items swap independently, also mid-attack.
- Attacks: Sabet Kilat, Sabet Munggah, Bacokan Langit, Tusukan Roket, plus guard/hurt, with frame data, hitstop, smear, combo buffer and key-pose sketch view.
- Previous prototype kept as `hud-preview/warrior-rig-test.v2-backup.html`. `serve.mjs` takes an optional port; `rig-lab` added to `.claude/launch.json`. Live game and battle components unchanged.
- Gear proportions pass: per-tier `fit` overrides for armor/pants/side helmets (Lv.32/42/55 smaller), boots aligned to the shin bone by image landmarks, shields smaller and mounted on the forearm, weapon grips moved to the handle.
- Enemy rigs added (`hud-preview/arcade-rig/enemies.js`): Twig Imp (sector 1) cut into head/torso/pelvis/arms/legs with foot IK; five Dementors as soft single-mesh ghosts (head, arms, tail chain). Clips: idle, attack, hit, launch, death, spawn. Guard/hurt impact moved to frame 24 so the enemy wind-up is readable.
- Arctron faces the enemy: side-view heads for bare/Lv.1 (from `arctron_warrior_battle_gen.png`) and Lv.32 (recoloured technician Lv.1 `helmet-battle.png`, stand-in until dedicated art exists); guard stance yaw 32 to 46.
- Weapon rules per class in the workshop (`ArcadeGear.CLASSES`: Warrior sword/axe, Ranger and Technician gun, all may use shields; guns shown locked for Warrior). Weapon kind selects stance and moveset (`ArcadeMoves.SETS`): new heavy axe set (Ayunan Kapak, Cungkitan Gunung, Jugrug Langit, Prahara Kapak, Palang Kapak), two-handed grip by IK when no shield is equipped. Live game equip rules unchanged.
- Rig volume pass ("Kandel 3D" toggle): elbows/knees bend as a smooth curve instead of a hinge fold, per-part normal maps derived from alpha for screen-space lighting, contact shadows between parts, extruded edges on weapon and shield. Costs about 1 to 2.5 ms more per frame in headless desktop Chrome; not measured on phones.
- Bare body shoulders and belly: pauldrons split from the upper arm (follow it only partly, overlap the chest, painted joint underneath), torso and pelvis wrap around a per-height girth so the waist reads as round, chest casts a shadow on the belly. Armor sets hide the bare pauldrons.
- Bare body art replaced by a generated turnaround sheet (Google Flow, project "Arctron"; `hud-preview/arcade-rig/art/`): near arm, shins, feet and head from the side view, chest, belly, thighs and far arm from the 3/4 view, cut per bone in `BODY` (gear.js). Back and 3/4 back views are stored but not used yet. Armor sets still use front-view art.
- Sideways attacks: arms and weapon now swing in a tiltable plane (`pl` tilt, `rl` roll) with foreshortening and perspective, so slashes can cross in front of the camera. New moves for sword and axe: horizontal (I), backhand (O), diagonal (P); Space combo is now horizontal, backhand, diagonal, heavy. The bare body turns far enough to show the 3/4 back art; armor sets stay limited to 76 degrees until they have back art. Fixed the head sliding out of the collar in the joint test.
- Bare head and collar redrawn in 3/4 front view (Google Flow character made from the original `arctron_warrior.webp` face), replacing the round side-view head. Head and collar are separate parts with the same proportions as the webp; the visor glow is brightened locally.
- Tekken-style juggle: the upward slash (K) launches the enemy, each further hit keeps it floating with rising gravity and lower damage, and the 10th air hit or an air Bacokan Langit/Jugrug Langit spikes it down. Every fall ends in a ground slam (dust, rings, shake, small bounce), then the enemy lies down and gets up. New "Juggle Tekken" combo button (T).
- Knees on the bare body and every set no longer look detached: the hinge and kneecap are their own part that turns half of the bend, the lower thigh widens into the joint, and the kneecap sits closer to the leg.
- Natural falls and get-ups: enemies now crash on their back, bounce, flop flat on the floor, then roll up through sitting and crouching (dementors collapse like cloth and rise again). Limbs and tails lag behind the body with springs, and parts that would sink into the floor are flattened against it. The death animation uses the same fall.
- New hero knockdown "Kena Banting" (H) for sword and axe: knocked airborne, slam, bounce, lie, prop up on the weapon hand, kneel, stand.
- Armored shoulders no longer look like folded paper: chest and shoulder plates are cut along the real plate seams of each set (Lv.1/32/42/55) instead of a straight line, a round shoulder joint sits under the armor, and body parts showing between plates use dark metal instead of a flat tint.
- Rigid 3D armor pilot, Lv.1 only (`hud-preview/arcade-rig/plates.js`, toggle "Armor 3D (Lv.1)"): chest and shoulder plates are solid pieces with thickness, bevels, sides and back, textured from the original armor art, attached to bones without deformation and lit as the body turns. Side camera and gameplay unchanged; other sets still use flat art. Local desktop checks: all 11 moves, 12 hits, no GL errors, about 11.5 ms/frame vs 12.0 flat.
- Lv.1 3D chest rebuilt after review: plates bend around the rig's own chest curve instead of floating flat, the plain barrel shell is gone so body detail shows, side chest plates added, darker undersuit, and plates stop turning where the body art stops (about -18 degrees). 11 moves pass; 13.0-13.9 ms/frame on the dev PC.
- Head no longer slides back out of the 3D collar when the chest turns away: with 3D armor it is anchored to the collar centre.
- Lv.1 legs rebalanced: the oversized kneecap in the boot art is slimmed (76% width, 80% height above the joint, blending into the shin), pants 7% smaller, thigh plates follow the thigh more closely, darker leg underlayer. Other sets unchanged.
- Set 32 armor converted to rigid 3D plates (shoulder blades with a support strut, side feathers, V chest with the blue light, ribs, collar ring). Toggle renamed "Armor 3D (Set 1, 32)". 11 moves pass, 13.7-14.4 ms/frame vs 14.0 flat. Sets 42 and 55 still flat.
- Lv.1 boots no longer face the camera: the front-drawn shin and kneecap art is remapped so its centre line sits on the enemy side, and both legs use the more side-on right boot art.
- Lv.1 ankle rebuilt as a joint: the ankle cuff now belongs to the foot and partly follows the shin, and the shin ends rounded inside it, instead of a tilted cuff cutting over the foot.
- Twig Imp no longer looks sunk when lying down, "Lakon ceblok" test button added, and moves that need a standing enemy wait for its get-up.
- New combat stances on the bare body, from the Qwen reference sheets picked with the user: one shared wide leg base (`LEGS` in `moves.js`) with four upper bodies: sword only, sword + shield, two-handed axe, two-handed gun. With an axe or gun the shield is carried on the back. Attack steps widened to match, new shield block, far hand now grips the axe handle and gun barrel. "Tes pose bedhil" button shows the gun pose; guns stay locked for Warrior and have no attacks yet. Armor sets still need fitting to the new legs.
- Bare-body grip fixed to match the Qwen references: the sword hand is its own part with a wrist joint, fingers curl over the handle and line up with it; the far hand also grips the axe handle and gun barrel. Sword-only stance holds the arm straight back with the blade in line; sword + shield bends it. Glove sets still use their old hand art.
- Sword forearm and hand replaced with parts cut straight from the original Qwen stance sheets (panel 1 hand, T1 forearm; `art/arctron_body_armT|handA.png`), so the elbow faces the same way as the reference and the handle comes out of the fist in line with the arm. Bare body with swords only; axe and gun hands are still to be redone the same way. The user picked the panel 1 grip for every sword, with or without a shield; the new forearm stays rigid at the elbow.
- Left arm for axe and gun fixed: the elbow no longer sticks out forward; the arm hangs from the shoulder and the forearm foreshortens towards the camera, with the left hand cut from the original K1 and B1 sheets (`art/arctron_body_gripK|gripB.png`). Gun raised to waist height as in B1. 
- Sets 1, 32, 42 and 55 now use the same grips as the bare body: gauntlet plates are cut at the cuff and the Qwen hands are tinted per set. Swords 42 and 55 got a drawn wrapped handle because their art has none.
- Axe stance changed to K2 (user choice): axe raised at the shoulder, rear fist near the head, front hand at the handle end (`art/arctron_body_nearK|farK.png`); axe wind-ups and returns adjusted. The thin front arm was replaced for axes by the thick K2 arm (`art/arctron_body_armKU|armKF.png`). The same thick shoulder and upper arm now serve sword, shield, axe and gun; sword, shield and gun use the forearm and open hand from the sword sheet (`armPF|handPF.png`), so body proportions match in every stance. Leg gear of sets 32, 42 and 55 now follows the bare legs: boots reach over the knee (no gap) and the thigh plates hug the thigh axis (`hug` in `gear.js`, `TassetHug` in `engine.js`) instead of flaring out. Sets 42 and 55 chest and shoulders now use solid 3D plates (`plates.js`), like sets 1 and 32. Ankle cuts of sets 32/42/55 are rounded at the back and the heel hole in the Set 55 boot art is filled.

## 2026-10-23 - [PENDING DEPLOYMENT] Darker mecha warning voice audition v2

- User requested a scarier delivery. Added separate v2 audition: stronger opening emphasis, slower warning, lower main pitch (-9.5 semitones), low body layer, parallel grit and short chassis reflections. Preserved v1 and existing cinematic playback.
- Local Windows TTS/DSP, not OpenVoice inference. Reproducible script and provenance accompany the WAV. Valid nonempty 48 kHz mono PCM16 without clipping; subjective intimidation/intelligibility requires listening review.


## 2026-10-23 - [PENDING DEPLOYMENT] Mecha warning voice candidate and OpenVoice inputs

- Created original low, rough metallic robot-soldier warning candidate: "Hey you! This is a restricted area!" at assets/audio/intro_mecha/voice_candidates/mecha_warning_robot_preview.wav. Local Windows TTS + DSP; explicitly not OpenVoice-generated. Also retained dry source speech, dry deep reference, reproducible DSP script, settings/hashes, and a prepared OpenVoice V2 conversion script.
- OpenVoice generation blocked: newly cloned repository has no checkpoints; Python has no PyTorch and model-host DNS fails. No paid generation or actor voice reference used. Existing intro playback and dialogue timing unchanged pending listening review.
- PCM checks passed: three nonempty WAVs, robot preview 3.064 s at 48 kHz mono PCM16, peak 0.86, no clipped samples. Python sources parse. No subjective listening verification and OpenVoice conversion script has not been executed.


## 2026-10-23 - [PENDING DEPLOYMENT] Restore source mecha arrival machinery and rumble

- Intro-specific SFX now use fixed05 original stereo arrival transient at source 3.0-3.7 s, with a filtered low mechanical decay derived from that same transient. Lowered the previous voice-stripped noise bed to 22 percent; did not restore the later mixed dialogue section. Kept the separate Diaochan voice and accepted scene blocking/visuals.
- Removed the two simultaneous generic 3D landing booms from this intro. The replacement stereo stem starts with ARRIVE (intro 5 s), spanning the two actual contacts at approximately 5.22 s. Shared impact assets and combat audio are unchanged; skip stops the entire SFX stem.
- Original script and audio backed up in scratch/intro-mecha-sfx-20261023. Reproducible processing script and source-window provenance retained. Output peak 0.748 full scale; subjective listening remains for review. Full intro headless verification passed (completes and source city/combat unchanged); native NVIDIA render produced 192 frames / 8 seconds. Captured runtime PCM peak 0.741, zero clipped samples. Existing exit resource/ObjectDB leak warnings remain.


## 2026-10-23 - [PENDING DEPLOYMENT] Adapt MuseVer2 mecha arrival and warning shots

- Reference scope: Stage01-intro-MuseVer2.mp4 5-11 seconds. Preserved the accepted 0-4 s opening; the continuation has a one-second face hold, a cut to three standing guards and two flank landings, then the over-shoulder warning and a serious face reaction before the existing later grin.
- Five existing mecha instances remain cinematic actors with combat physics/attacks and health bars disabled. The leader steps 0.9 m and points with a rig-specific arm/finger modifier. Landing crouches preserve feet. Two flankers circle behind Diaochan during the warning so they appear behind her in the reverse shot. The cut reverses character/stage blocking into the existing ruined street; source architecture and shared combat controller/assets are unchanged.
- Frozen the neutral first pose of Idle_03 rather than playing its broad arm-stretching motion. Added instance-only dark steel material overrides and a mecha-only fill light; original texture/emission maps remain shared and intact. Diaochan's accepted skin/materials are unchanged.
- Replaced landing spheres with deterministic radial translucent dust puffs. Updated lenses/shot cuts and plain outlined subtitles to match the reference warning, including "Enek opo iki?" and "Hey you! This sector is restricted!". Camera stays steady.
- Extracted the original Muse mixed soundtrack from 6-11 s (landing, warning, ambience) with a 25 ms tail fade and source hash. It begins on the arrival cut at intro time 5 s; the accepted fixed05 opening soundtrack remains separate.
- Native NVIDIA OpenGL review passed formation, landing/shot timing, leader advance/pointing, subtitle, no-HUD/no-combat/no-camera-shake and skip-audio checks. Full intro/background regression passed through control with original geometry/collision and combat isolation. Godot Movie Maker exported the complete ten-second sequence; the separate six-second H.264/AAC continuation preview (intro 4-10 s) passed full video decode and non-silent arrival/dialogue audio checks.
- Local Godot files/journal only, under existing ignore rules; no deployment.

## 2026-10-23 - [PENDING DEPLOYMENT] Refine the opening hip pose, camera and facial acting

- Compared source frames at 1.2/1.8/2.4 seconds with actual Godot captures. Replaced the borrowed dressing arm clip with opening-specific IK: wrist targets the front/outer right hip, elbow opens laterally, wrist/finger orientation turns inward over the belt. A subtle hip shift/roll and counter-rotation of the chest replace the symmetrical upright hold.
- Reused the existing local dressing limb solver; added foot preservation for both legs while the pelvis shifts. Overrides fade in/out over the current animation, without editing rest poses, source meshes or animation clips. Render-time checks confirm wrist and foot contact errors below their 3.5 cm / 1.5 cm limits.
- Adjusted camera height, framing center and distance using the same 1.8-second reference. Retained the frontal lens, actual walk, stop timing, audio excerpt and accepted character materials.
- Added authored eyelid closure, brow tension, head tilt and rounded/widened lip beats for the sigh and spoken phrase. Jaw animation combines explicit speaking shapes with the existing original-audio envelope. These are hand-authored approximations using the existing facial rig, not automated motion capture or a claim of identical facial geometry.
- Native NVIDIA OpenGL review passes the opening framing/stance/contact/HUD/skip checks. Full intro/background regression still reaches control and preserves source geometry/collision and combat isolation. A new four-second Godot preview is rendered separately from the previous accepted preview. No deployment.

## 2026-10-23 - [PENDING DEPLOYMENT] Intro opening matched to fixed05-omniflash

- Scoped this pass to the first four seconds through "Ugh. What a city." A frontal thigh-up tracking shot replaces the rear view and face zoom. Diaochan walks for 1.2 seconds at 0.9 m/s, settles, looks aside and eases her right hand onto her hip using only the right-arm channels of the existing dressing pose. Legs retain the actual walk/idle animation.
- Moved the intro player blocking to the existing street center (z=-4, facing +Z), so the frontal shot includes the ruined city rather than the boundary barricades. Existing architecture, materials, collision and combat scenes are unchanged.
- Extracted original soundtrack 0.00-2.85 s from Stage01-intro-fixed05-omniflash.mp4 via Windows MediaTranscoder using streams, preserving the voice and ambience; the excerpt ends before the mecha arrival effects with a 25 ms tail fade. No synthetic voice or voice isolation. Added source hash/provenance and restrained amplitude-based jaw cues, not phoneme recognition. Opening keeps the same facial head throughout, with no cartoon bubble, letterbox or dressing HUD; HUD returns at player control.
- Runtime checks pass: original audio duration, frontal lens and face orientation, real walking displacement, stopped position during dialogue, hand-on-hip blend, uninterrupted expression head, hidden gameplay HUD, and skip stops soundtrack/input. Full intro still reaches control; city surfaces/collision/source assets and combat isolation checks pass. NVIDIA OpenGL captures reviewed. Godot Movie Maker exported 96 frames at 24 fps with non-silent mixed audio; Windows transcoded a four-second H.264/AAC MP4 preview (120 frames at 30 fps), verified by full decode. Remaining mecha/dialogue/grin beats retain their previous sequence and are outside this adaptation pass.
- Edited intro1_postwarcity.tscn and levels/intro1_postwarcity.gd; added levels/intro_opening_pose.gd, assets/audio/intro_opening/* and tools/review_intro_opening.gd. Local only under existing Godot ignore rules; no deployment.

## 2026-10-23 - [PENDING DEPLOYMENT] Restore intro skin from the active dressing room

- User rejected the previous complexion tint as too dark. Removed runtime references to the experimental face/body tint shaders; no additional skin color conversion or exposure multiplier remains.
- Entered the Dressing stage of `diaochan_2.5D_proto.scn` at runtime and extracted its actually visible facial material, body dressing shader/textures and five active lights. The facial material is used unchanged for both intro heads, including its original makeup map; separate lashes/brows and expression blendshapes remain intact. Body retains its live glove mask.
- Copied the dressing room key, two rims and attenuated directional lights into a character-only lighting rig. It follows the intro player with the dressing stage initial yaw accounted for. City lights exclude that character layer; ambient color/energy match the active dressing room. Existing city architecture and material treatment are retained.
- Retained nine local armor material overrides that soften normal/specular artifacts. This does not claim to remesh cracked geometry. The reference scene and shared source assets are unchanged.
- Validation: exact stored face material properties, two expression heads, five isolated lights, mascara/brows, body textures/hand mask and combat isolation pass. NVIDIA OpenGL capture completed; full intro/background regression also run. Local Godot files remain uncommitted under existing ignore rules; no deployment.

## 2026-10-23 - [PENDING DEPLOYMENT] Intro-only overcast background material pass

- Updated only `intro1_postwarcity.tscn` with a desaturated cloud panorama shader, balanced warm key/cool fill, explicit ambient illumination and light distance haze, using the two Stage01 MP4 references for visual direction.
- Added `levels/intro_city_look.gd` and `shaders/intro_city_weathering.gdshader`: instance-level weathered concrete/plaster, subdued brick/steel, charcoal asphalt with fine broken fissures and dusty edges. Eliminated facade-atlas repetition on architectural concrete/plaster. Original GLB, source images, transforms, city/cutscene scripts, animation and collision remain unchanged.
- Kept the existing intro architecture; the user-supplied `postwar_city_-_exterior_scene.glb` was inspected as a material reference only and was not imported or substituted. No source assets were edited.
- Verified three matching before/after NVIDIA OpenGL captures plus a face lighting check. Runtime regression (`tools/verify_intro_background.gd`) passed: 162 instance overrides, 47 meshes, 620 original rubble placements, street collision y=0.055, untouched imported materials, full intro reaches player control, and combat retains its previous environment.
- This is the background/illumination pass. Character face/skin materials, dialogue/audio adaptation and cinematic timing are still pending; the current geometry does not reproduce all architectural detail of the generated reference video. Godot sources remain local and uncommitted under the existing ignore rules; no deployment.

## 2026-10-23 - [PENDING DEPLOYMENT] Use the user-designated cracked battle GLB as the main arena

- Replaced the main deck mesh with `Meshy_AI_scifi_cracked_battle__1023043502_texture.glb`, retaining original UVs and embedded material. Preserved terrain proportions with uniform scale; maximum footprint is 32m, relief approximately 3m. Removed the WebP material override from the main arena by switching to the original GLB mesh/material.
- Hid the former solid support deck and miniature arena scatter copies; lowered the foundation to avoid obscuring cracks. Saved a recovery copy before changing the main floor and updated the assembly manifest.
- Removed selection and orbit-center changes from the replacement script after the user reported navigation disruption. Checked that Orbit Around Selection remains enabled. Asset edits must preserve viewport/navigation state.
- Saved locally, uncommitted and not deployed. Source/material assignment verified through Blender data; the replacement has not yet received a fresh visual review.

## 2026-10-23 - [PENDING DEPLOYMENT] Reference surface extracts and Blender editing controls

- Extracted visible floor color and the arena emblem from the Industrial-Rig concept WebP with recorded perspective transforms and provenance. Applied a clean mirrored floor inset and emblem to the main deck, reference color to service decks, and restrained procedural roughness/weathering to supplemental steel. The 1080x608 concept limits texture detail; no PBR maps or unseen surfaces were recovered.
- Saved a pre-texture recovery blend in the workshop backups. Imported prop materials and source GLBs were preserved. Material previews were inspected and obvious bright seam repetition was removed.
- Enabled orbit around selection, recentered the editing view on the central deck, and saved Blender preferences. Restored viewport overlays and selection outlines after the preview setup had hidden them.
- Local Blender work, uncommitted and not deployed.

## 2026-10-23 - [PENDING DEPLOYMENT] Industrial Rig Blender arena workshop

- Created the editable arena in `Environment-Terrains/Industrial-rigs-workshop/industrial-rig-arena.blend` from the 19 local Industrial-Rig GLBs. Kept source files unchanged and recorded source SHA-256 hashes and instance placement in `assembly-manifest.json`.
- Arranged a 32m square combat deck, perimeter smelters/cranes/towers, access ramps, mech wrecks, cargo, elevated service catwalks, foundations, slag channels, lighting and smoke. Objects remain organized into separate collections; textures and the concept reference are packed into the blend.
- Retained the initial asset inventory checkpoint in `screenshot-scratch/asset-inventory.blend`. Assembly scripts live in `scripts/`; presentation renders live in `renders/`.
- Inspected the initial assembly overview. Saved framing, smoke, spillway and compositor refinements before a subsequent render disconnected Blender; those final presentation refinements still need visual verification. Source hashes were rechecked unchanged.
- Local Blender work only, uncommitted and not deployed. Godot import, collision, navigation and animated environment effects are outside this assembly milestone.

## 2026-10-22 - [PENDING DEPLOYMENT] Reserve camera shake for Lightning Nova

- Removed postwar camera-shake triggers from regular attacks, finishers, kills, damage/knockdown, Shadow Slash, Lightning activation and Musou. Only the final Lightning Nova explosion triggers shake; hitstop and damage logic remain unchanged.
- Removed unused per-hit shake constants and named the retained intensity SHAKE_NOVA. Local Godot change, uncommitted and not deployed.

## 2026-10-22 - [PENDING DEPLOYMENT] Stable combat camera and middle-mouse controls

- Configured only the postwar combat camera for an initial 18-degree downward view, 5.4m spring arm, 1.1m target height and 58-degree vertical FOV. Standard framing is established at scene startup without manual zoom.
- Ordinary mouse motion and left/right attack clicks no longer capture or rotate this combat camera. Hold MMB to orbit, Ctrl+MMB drag to dolly, or scroll to zoom; release/focus loss/Escape ends orbit. Other scenes retain their existing camera controls.
- Combat movement/stance changes no longer override this view's FOV/target height. Existing dash cinematic restores the new standard FOV; permanent three-pin spark preview remains enabled.
- Runtime input/framing checks in tools/verify_combat_camera.gd passed under NVIDIA OpenGL; inspected the rendered standard combat framing. Lightning cinematic regression also passes with the new camera. Local Godot work, uncommitted and not deployed.

## 2026-10-22 - [PENDING DEPLOYMENT] Keep three pins and sparks on for local VFX inspection

- Enabled the scene-only `lightning_preview` Inspector toggle in `new-postwar-city-combat.tscn`: starts and holds Spirit at three pins, automatically arms Lightning and keeps existing sparks active, including after nova. No repeated melee charging required; Shift can test the cinematic repeatedly.
- Toggle defaults off in the controller; regular-gameplay regression explicitly disables the scene preview. Spark artwork and appearance are unchanged in this step.
- Local, uncommitted Godot changes; no deployment.

## 2026-10-22 - [PENDING DEPLOYMENT] Postwar Lightning icon and cinematic dash

- Added a cyan charge/halo shader to the existing Lightning medallion: dim below three Spirit pins, illuminated at three, faster electric pulse while armed; original artwork and HUD layout preserved.
- Shift now validates dash availability before reserving Lightning, holds a 0.42-second windup with camera zoom/letterbox and existing sparks, plays the existing sword dash at 0.28 world speed, and detonates the existing nova at the destination after dash completion.
- Retained normal dash behavior and three-Spirit activation cost. Restores movement, animation tree, camera and world speed after the sequence; scene exit also restores world speed.
- Added a scene-level runtime regression covering the three-pin threshold, activation cost, cooldown rejection without consuming charge, stationary zoom windup, slow-motion travel, destination nova, recovery and exit cleanup. Headless and NVIDIA OpenGL rendered runtime checks passed; inspected ready, charge, mid-dash and nova captures. Logs: tools/lightning_test.log and tools/lightning_render.log.
- Local Godot change only; no VPS deployment. Godot sources are currently excluded by the repository ignore rules, so these edits remain local and uncommitted.

## 2026-10-12 — [PENDING DEPLOYMENT] Implement approved GPT Studio HUD in Godot postwar scene

- Replaced only the HUD instance resource in `new-postwar-city.tscn` with a new native scene containing 79 independent, transparent PNG components. Preserved source studio, previous shared HUD/combat scenes, city geometry and 1.7m/2.2m character calibration.
- Kept player gold frames, separate masked HP/Spirit energy, Spirit pips, gradient combat ribbons, separated medallion frames/icons, lower-center three-weapon slots and top-center gunmetal/crimson boss with portrait. Uniform 16:9 fitting and alpha-aware per-component hover.
- Added animated masked energy, icon pulse/state variants, weapon selection, Spirit-gated/consuming Musou requests and existing-signal adapter. Preview arena remains a preview; no invented combat controllers or telemetry.
- Verified 79 components, boss width >2x player, empty/full Spirit and Musou, three weapons and live bitmap combo/rank updates. Captured actual Godot scene at 1080p, 720p and 16:10.

## 2026-10-12 — [PENDING DEPLOYMENT] Top-center demon boss HUD concept

- GPT HUD Studio only: top-center boss assembly with a forged gunmetal/crimson frame, 1040px wide versus the player's 485px HP frame. Separate editable face, portrait frame, name, LIFE label, energy and bar frame.
- Reused Takeda portrait with a presentation-only crop excluding its stray bottom text; original image and original studio remain unchanged. No Godot integration.
- One-time boss-only saved-layout migration preserves unrelated HUD calibration and subsequent boss edits. Verified three refreshes, visible portrait, 2.144x frame width and no browser script errors; captured preview.

## 2026-10-12 — [PENDING DEPLOYMENT] Contain HP/Spirit energy within original frame openings

- Measured original PNG aperture alpha and fitted percentage-based HP/Spirit track bounds with inner contour masks. Gold artwork, full frame extents and HUD transforms remain unchanged.
- Contained energy/laser/glow inside the aperture and hid zero-value fill/end-cap artifacts. No Godot scene or PNG editing.
- Added native browser/raster checks for empty, half and full bars against opaque frame pixels, plus actual inspector fill controls.

## 2026-10-12 — [PENDING DEPLOYMENT] Symmetric Combat medallions with approved ribbon anchors

- Equalized top/bottom medallion center distance around the shared left/right centerline; moved each associated ribbon/name/status/button by the same delta so approved local connections remain unchanged.
- Added one-time saved-layout normalization and More → Symmetrize medallions. Imported/restored combat layouts are normalized and saved; subsequent manual edits remain unconstrained.
- Preserved fractional saved coordinates to prevent rounding-induced imbalance after refresh. Added stale-layout, label-anchor and three-refresh symmetry tests plus native JSON standard export.

## 2026-10-12 — [PENDING DEPLOYMENT] Repair legacy saved Combat layout on refresh

- Added a one-time migration for known old GPT badge/label coordinates overriding the corrected defaults. Restores only medallion/ribbon/name/status/badge positions and badge orientation, preserving other HUD calibration.
- Added More → Restore Combat layout as a scoped recovery action without resetting all objects.
- Added regression coverage seeded with stale localStorage, preservation of unrelated HUD and subsequent edits, scoped recovery and three consecutive import-refresh cycles.

## 2026-10-12 — [PENDING DEPLOYMENT] Upright gamepad letters and stable combat calibration import

- Fixed default badge rotation capture so X/Y/B/A retain 45-degree diamond frames; inner glyph counter-rotation follows actual frame rotation. Repaired legacy zero-degree badges once without resetting position/scale.
- Aligned default combat medallion/ribbon/label/button coordinates to the user's 2026-10-12 calibration and removed forced label widths causing overlap. Y sits at left ribbon end; X/B/A at right.
- Import now persists coordinates before claiming success and refresh restores the imported layout. Original HTML, source JSON and Godot scenes remain unchanged.

## 2026-10-12 — [PENDING DEPLOYMENT] Curated GPT HUD Studio copy

- Simplified studio chrome into compact actions, collapsible Layers and Layout/Content/Effects inspector tabs with a proportional 16:9 canvas and clean preview mode.
- Curated combat HUD placement: compact three-weapon dock bottom-center, skill diamond bottom-right, unobstructed central play area. Oversized detail panel, duplicate weapon objects and stray-text enemy portrait are hidden, not deleted.
- Preserved rotation, scaling, XY, mouse multi-select/group drag, visibility/lock, save, import/export and undo/redo; fixed inherited relative frame positioning, active-label selection collision and reversed redo coordinates.
- Isolated GPT layout storage from original calibration. Original studio and Godot scenes are untouched; headless browser interaction tests and native image loading verified.

## 2026-10-11 — [PENDING DEPLOYMENT] Relocate weapon slot mockup into UI mockup folder

- Moved the HTML, preview test, documentation and three preview PNGs to godot-diaochan/ui/mockup/weapon hud slot01; corrected the relative weapon artwork path.
- Added .gdignore to keep this browser-only mockup out of Godot imports. No scene integration; temporary browser/package caches stay outside the Godot project.

## 2026-10-11 — [PENDING DEPLOYMENT] Standalone angular weapon HUD HTML mockup

- Added a local-only HTML/CSS/SVG frame-and-glow study with angular cyan rails and separate Blue Sword, Hammer and Lava Blade slots. Click/1–2–3 selection, individual hover/focus and responsive layout included.
- Read existing weapon artwork without editing Godot scenes/assets; contour clips exclude neighboring atlas weapons. No deployment or integration.
- Verified selection, keyboard shortcuts, JS error-free rendering and mobile overflow; captured desktop, hover and mobile previews with headless Edge.

This journal tracks all major development milestones, technical optimizations, bug fixes, security enhancements, and gameplay feature refactorings implemented for **Focus-RPG**.

## 2026-10-08 — [PENDING DEPLOYMENT] Close HP/Spirit spacing and soften profile caption edges

- Moved the Spirit assembly upward 9 logical pixels toward HP; its label/grades travel together and empty item slots follow at their existing gap.
- Replaced profile-only caption backdrops with black gradients fading on all four edges, removing hard rectangular starts behind DIAOCHAN and other profile labels. Fonts, gold artwork, component ownership and city environment remain unchanged.
- Added a tight positive HP/Spirit clearance assertion.

## 2026-10-08 — [PENDING DEPLOYMENT] Contour-based profile component separation

- Replaced the straight portrait crop and incomplete Spirit corner mask with complementary source-coordinate contour masks for portrait, HP and Spirit.
- Enlarged only the portrait's transparent sampling region to include its right rim, retaining source pixel scale and layout. Gold RGB, text and composition transforms are unchanged.
- Kept hover hit-testing consistent with the contour and added a bright-background isolated render with source-pixel ownership checks for the avatar edge and Spirit ghost.

## 2026-10-08 — [PENDING DEPLOYMENT] Tighten Combat Abilities diamond cluster

- Moved each of the four medallions 18 logical pixels inward; their corresponding captions/ribbons follow without resizing artwork. Weapon layout, panel anchors, hover and Spirit rules are unchanged.
- Added compact-position and label/frame non-overlap checks alongside existing independent hover tests.

## 2026-10-08 — [PENDING DEPLOYMENT] Remove accidental portrait fragment from Spirit frame

- Identified the apparent Spirit tail as a portrait-rim fragment inside the overlapping atlas crop. Masked only that fragment without changing gold RGB, bar shape, component transforms or labels.
- Updated alpha-aware hover to ignore the same masked pixels. No original PNG overwrite or unrelated HUD changes.

## 2026-10-08 — [PENDING DEPLOYMENT] Fully split HUD visuals and independent hover

- Extracted 84 visual/group components into packed scenes under ui/components, including every profile label/ribbon/slot, Combat Abilities icon/frame/glow/name/status and weapon artwork/label, and combo digits/HITS/rank/crown.
- Preserved all composition node paths and runtime APIs, original transforms, gold artwork and unfilled profile openings.
- Added per-component hover metadata and alpha-aware topmost-part highlighting without intercepting button input or enabling locked skills. Hollow frame centers pass hover to their icons.
- Verified 75 independently hoverable visual controls, title/status and PNG scene ownership, HP/Spirit alignment, empty openings, icon-through-hollow-frame selection, independent label movement, skill lock/unlock and dynamic combo/rank behavior in native Godot at 720p.

## 2026-10-08 — [PENDING DEPLOYMENT] Independent profile components and HP/P alignment

- Extracted portrait, HP bar and Spirit bar into three reusable packed scenes with independent transforms; each bar carries its own frame, caption and label, and Spirit also carries its hollow grades.
- Aligned the left edge of HP to the P in SPIRIT, retaining gold artwork, lettering size and empty bar/item openings. Added glyph-advance alignment and independent-movement checks.

## 2026-10-08 — [PENDING DEPLOYMENT] Restore original gold profile artwork and HP clearance

- Removed profile frame recoloring; portrait, HP and Spirit now use unmodified atlas regions from the original gold/silver PNG.
- Shifted HP text right beyond the avatar rim and separated the Spirit frame vertically to retain full-sized lettering without frame collisions. Spirit label/grades and empty item slots follow the lower frame.
- Added assertions for original untinted artwork and horizontal/vertical HP clearance; other HUD clusters and gameplay remain untouched.

## 2026-10-08 — [PENDING DEPLOYMENT] Brighter profile styling and fullscreen HUD balance

- Restored warm engraved frame highlights, strengthened the cyan Spirit accent, and corrected text shading to retain black outlines rather than tinting their edges.
- Added soft black-to-transparent ribbons behind profile labels, bold high-contrast names/headings and larger HP/Spirit lettering. All portrait, large bar and item-slot openings remain unfilled.
- Fitted uniform HUD composition to full-screen proportions: profile approximately 35.5% wide, combo 20%, Combat Abilities 31%, with aspect-preserving size limits and existing corner anchors. No character/camera or gameplay edits.

## 2026-10-08 — [PENDING DEPLOYMENT] Reference profile labels and empty item slots

- Added editor-visible HP/Spirit gradient labels directly beneath their separate bar frames, five hollow slanted cyan Spirit grades beside the Spirit label, and two empty item slots immediately below it.
- Kept portrait and both large bar openings empty; removed visible numerical Spirit readout and reset city preview Spirit to zero. Existing Spirit signal/API remains available without a visible placeholder fill.
- Applied steel HP/cyan Spirit accents to the existing frame artwork; preserved combat actors and all other HUD clusters.

## 2026-10-08 — [PENDING DEPLOYMENT] Combo hit bitmap glyphs and italic style ranks

- Added two reference-driven true-alpha 1536 × 1024 atlases: fire-metal digits 0–9 with separate HITS word; gold/blue C, A, B, S with a separate crown. Imported losslessly with mipmaps.
- Added reusable editor-visible `HudGlyphSet` resources and `BitmapGlyphLine` rendering, including consistent rightward rank shear and width-fitting for longer hit counts. C/B/A/S/SS/SSS are supported independently from gameplay grading rules.
- Instanced `combo_style_hud.tscn` in the composed player HUD above Combat Abilities. The standalone city art preview displays 198 HITS / SSS; setters and safe source rebinding accept existing `combo_changed(hits, result)` and optional `style_rank_changed(rank)` signals.
- Verified full digit availability, longer counters, reset/hide behavior, all six ranks, crown visibility and disconnected old combo sources in Godot; saved actual scene captures. Local asset/UI work only, no combat-scene migration or deployment.

## 2026-10-08 — [PENDING DEPLOYMENT] Open skill labels and reference HUD proportions

- Revised Combat Abilities against the user's full-screen mockup: reduced the cluster from 840 × 642 to 660 × 470, kept independent high-resolution metal frames/enamel/glows, and placed every skill title/status completely outside its frame bounds.
- Replaced opaque caption rectangles with soft directional fades and single thin separators; removed the enclosing title background and upper caption borders, and subdued weapon-plate fills/outlines. Names remain 24 logical pixels / 16 screen pixels at 720p.
- Added render verification for skill-label/frame non-overlap alongside existing hollow-frame, independent-glow and Spirit readiness checks. Local Godot HUD change only; no deployment or combat migration.

## 2026-10-08 — [PENDING DEPLOYMENT] Combat Abilities HUD fidelity and fullscreen legibility

- Replaced undersized noisy glyphs and flat procedural rims with a reference-derived, true-alpha metallic medallion atlas. Four frame centers are hollow; enamel faces, frame artwork and animated glow are independent Godot nodes/materials.
- Authored the composition directly in `ui/combat_arts_panel.tscn` for editor visibility, with a larger 840 × 642 layout, 28-pixel condensed ability names, 25-pixel statuses, contrast ribbons and unoccluded Phoenix text. Followed the user's red arrows: profile upper-left, abilities lower-right.
- Enabled lossless texture imports, generated mipmaps and explicit linear mipmap filtering. Replaced tiny checkerboard weapon thumbnails with high-resolution sword / hammer / lava blade artwork; native atlas clipping excludes neighboring-row pixels.
- Preserved per-character independent glow color/shape/style/pulse overrides, added separate icon/frame artwork overrides, and retained Spirit-gated Musou readiness. The city preview uses 5/5 and illustrative ability states; no combat migration or deployment performed.
- Validated all four frame holes, distinct glow materials, Spirit 4/5 lock versus 5/5 readiness and corner anchors in Godot GL Compatibility; saved actual scene renders for 720p/1080p review. Actor scale reports remain Diaochan 1.70 m / Mecha 2.20 m.

## 2026-10-08 — [PENDING DEPLOYMENT] Player profile physical HUD frame

- Generated a true-alpha ornate gunmetal/bronze PNG frame from the user's references: circular portrait opening and two empty bar tracks, no avatar, text or health/spirit fills.
- Added reusable `ui/player_profile_frame.tscn`, anchored top-right with aspect-preserving scaling and input pass-through. Instanced only in `new-postwar-city.tscn`; combat migration, original combat scene and actor scales untouched.
- Saved generation mode/design/prompt beside the PNG and added an alpha/input validation and optional city capture script. Local asset work only; no deploy.
- Verified in Godot GL Compatibility at 1280×720: all three openings have alpha zero, frame anchors top-right and ignores mouse input. Saved `tools/new_postwar_city_hud_frame.png`; actor heights remain 1.70 m / 2.20 m.
- Revised per the user's markup: portrait ring is detached from the HP/rage tracks; the two independently bordered tracks have a visible gap, and the portrait's diamond mount is hollow. Retained the same Godot top-right placement and asset bounds.
- Added the Combat Arts panel beneath the right profile frame as a reusable Godot scene. Created four separately sourced alpha ability emblems, local radial gradient glow shader, button/status states, weapon strip, and a five-step cyan Spirit meter in the profile frame. `PlayerCombatHUD.bind_spirit_source()` accepts the existing combat `rage_changed(current, maximum)` signal; Musou Art stays dim/locked below full Spirit and pulses/glows when full. The standalone art-preview scene shows 5/5 to demonstrate readiness; gameplay scene remains unmodified.
- Ran the standalone city scene at 1280×720 GL Compatibility on the GTX 1050 and visually checked the composed HUD. It loaded without script/runtime errors; the Spirit meter displays 5/5 and Musou enters its ready pulse in the preview.

## 2026-10-08 — [PENDING DEPLOYMENT] Blender postwar city revision (local asset work)

- Created `Environment-Terrains/post-war-city-realistic.blend` from a copy of the existing original volumetric city; original scenes preserved, including a timestamped backup of the live unsaved Blender scene.
- Reused original city atlas surface extracts, source wreck meshes/UVs, and cloud photography; added metric surface UVs and authored luminance-derived normal/roughness plus microbump. These authored maps are not original measured PBR maps.
- Replaced tiled road slabs with a continuous asphalt volume; authored deep door openings (3.5 m), thick jambs, thresholds and door leaves; chipped masonry and refined linked rubble meshes.
- Included separate Blender-only Diaochan (1.75 m) and Mecha (2.8 m) scale references. No gameplay scripts, combat logic, character scale, or Godot integration changed.
- Reviewed street/overview renders and corrected atlas crops, sky orientation, duplicate character variants and visible rig markers. Working art-review revision, not a final AAA or engine-ready asset: source wreck panels are not watertight; collision, LOD and export validation remain out of scope. No deploy or commit performed.

## 2026-10-08 — [PENDING DEPLOYMENT] Blender viewport recovery after optimization crashes

- Saved `Environment-Terrains/post-war-city-optimization-source-20261008-081943.blend` before attempted static mesh consolidation. Attempts did not produce a completed optimized mesh file.
- Windows event 2004 at 08:21 WIB confirmed virtual-memory exhaustion: Blender processes consumed approximately 13.4 GB and 5.9 GB, alongside ChatGPT at 1.2 GB on a 16 GB RAM system. A subsequent live consolidation also lost Blender connectivity and was reported as another crash; its precise cause remains unconfirmed.
- Recovered into `Environment-Terrains/post-war-city-viewport-light.blend`, using Solid studio viewport with shadows/cavity disabled and 947 environment bevels disabled for viewport evaluation only. Render bevel settings, scene placement, source geometry, materials and character references remain intact. Preview samples limited to 8 and viewport subdivision simplified.
- Current scene still has 2,165 objects. Mesh consolidation is not completed and improved interactive FPS has not been measured. No second Blender worker or render launched after recovery. Original realistic file and source snapshot retained.

## 2026-10-08 — [PENDING DEPLOYMENT] Standalone optimized Godot postwar city

- Created `godot-diaochan/new-postwar-city.tscn` as requested, separate from the combat scene and project main scene. Reference actors use the user's revised heights: Diaochan 1.7 m and Mecha 2.2 m; environment/door geometry keeps the approved Blender scale.
- Added a bounded-memory static exporter that reads evaluated arrays directly instead of invoking mesh join/undo operators. The export succeeded with approximately 773 MB private memory and a 2300 MB guard. Exported 39 static chunks and 8 rubble prototypes; 620 placements are grouped into spatial MultiMesh batches in Godot.
- Added portable albedo/normal textures (maximum 2K), source sky, simple street/boundary/large-prop collision, camera orbit/zoom and street/overview presets. Blender procedural wear is approximated with tiling images and vertex colors. Environment data contains 113,512 resident triangles and 223,672 triangles including rubble placements.
- Imported and ran the new scene on Godot 4.7.2 GL Compatibility / GTX 1050 at 1120×720. Actor bounds verified 1.70 m / 2.20 m and floor ray hit y=0.055 m. Standalone preview median 16.668 ms, p95 16.763 ms, 338 draw calls and about 305 MB video memory; no runtime/script errors in the new scene. Combat/VFX performance is not included in this measurement.
- Saved street/overview screenshots and runtime report under `godot-diaochan/tools/`. No deployment or commit performed.

---

## ⚙️ Deployment Guidelines & Rules

Starting July 7, 2026, the following rules are enforced for all development and deployment operations:
1. **Minimum Edit Threshold**: Any call to `deploy.ps1` must contain at least **5 separate modifications/edits** in the codebase.
2. **Modification Status Labeling**: All milestones and modifications recorded in this journal must explicitly state their deployment state using:
   - `[DEPLOYED]` — for edits completed locally but not yet deployed.
   - `[DEPLOYED]` — for edits successfully synced to the production VPS server.

---

## 📅 Session Chronological Logs

### ⚔️ Milestone 204: Diaochan M2M Hit Reaction, Sprint-Sword Default & Rage Fire Slash [PENDING DEPLOYMENT] (2026-10-06)
- **Mesh2Motion hit reaction (`godot-diaochan/scripts/m2m_motion_retarget.gd`, `diaochan_vs_mecha.gd`)**: Runtime retargeting onto Diaochan's `Mixamo_Rig/GeneralSkeleton` now uses `Hit_Knockback_RM`, preserving the same complete root/pelvis pose bake as `diaochan_main`'s motion browser. Horizontal root travel is extracted into collision-aware CharacterBody movement, rather than erased or applied twice.
- **Combat movement preset (`godot-diaochan/GameModules/Player/Player.gd`)**: The Diaochan-vs-Mecha scene now forces `weapon_1` sword and maps ordinary WASD movement to sword sprint by default while preserving the shared Player controller's other-scene behavior.
- **Rage burst (`godot-diaochan/diaochan_vs_mecha.gd`, `diaochan_vs_mecha.tscn`)**: Added a five-bar rage gauge that briefly holds at 5/5, then automatically plays the independently animated Fire Slash preset [7] composition from the VFX test room, synchronized to its calibrated sword animation and guarded combat action state during the payoff.
- **Directional impact palette (`godot-diaochan/enemies/mecha_enemy.gd`)**: Diaochan → Mecha impacts use amber/orange; Mecha → Diaochan impacts use cyan/blue; rage fire slash uses hot red-orange for a third readable tier.
- **GDScript parse hotfix (`godot-diaochan/diaochan_vs_mecha.gd`)**: Closed the delayed rage-burst callback correctly and normalized its indentation so the scene script loads past the five-bar auto-trigger implementation.
- **Initial grounded hit-motion hotfix, superseded for fifth-hit RM**: Removing Hips translation and ground-locking Diaochan stopped the earlier airborne error but also removed the authored fall/contact. The correction below restores pelvis translation and moves only horizontal RM through physics. Mecha floor snap and the short first-four-hit flinches remain.
- **Dash and five-hit combat timing (2026-10-06) [PENDING DEPLOYMENT]**: Added Shift + WASD grounded dash (0.18 s, 0.70 s cooldown, 0.14 s protection/input buffer) and HUD controls. Accepted enemy hits 1–4 produce 0.20 s stationary flinches; every fifth accepted hit uses a mecha High Kick, the complete 0.625 s RM fall/ground contact, 0.18 s ground hold and 1.50 s authored get-up, then resumes control. The fifth-hit counter resets on accepted contact. Hit protection outlasts recovery, enemy attacks use one token with a recovery gap, and stage opening has a 1.50 s attack grace period. Interrupted sword attacks cancel their timers/combo/VFX, held movement resumes after stun, and the Diaochan-specific controller now honors the default sword sprint setting.
- **Initial runtime verification**: Found Godot 4.7.2 under `D:/Game-Engine/Godot_v4.7.2`. The initial headless combat checks passed before the RM correction. The updated regression now checks the RM root curve, retained pelvis translation and full recovery instead of position-free tracks; five-hit counting, punch/kick selection, protected/missed hits, attack-token opening/recovery, dash movement/protection/cooldown, attack cancellation and buffered Shift recovery still pass (`COMBAT_TIMING: PASS`, exit 0). Headless shutdown reports two ObjectDB instances and one resource still in use; headless fire tests also report dummy-renderer null-material errors despite passing behavior checks.
- **Rage fire composition correction (2026-10-06) [PENDING DEPLOYMENT]**: Replaced the extra generic HeavySlash plus target-travelling fire/duplicate clash with one independently animated FireSlashVFX set matching test-room [7]'s calibrated static composition (crescent, spark, flare, star). Loads `fireslash.json`, plays its `sword_slice_5`, grows the arc to peak and applies local-range damage at its 0.34 s strike time, slows to 0.30x around impact, restores the previous time scale after impact and on scene exit, then finishes the animation with a hold. The four peak local transforms are checked against the test-room preview API.
- **Rage rendered verification**: `tools/verify_rage_fire.gd` completed with `RAGE_FIRE: PASS (0 failures)`, exit 0, on Godot's OpenGL compatibility renderer using NVIDIA GTX 1050. Captured and inspected `tools/rage_fire_peak.png` in the real city combat scene; verified the single fire crescent, star, spark and flare composition. Checks include full-rage gating, calibrated animation/strike, 0.30x slow-motion and restoration, one-shot damage, peak transform equality, effect cleanup and time-scale restoration on scene exit. Combat dash/five-hit regression also passed after the rage correction.
- **RM + hit-ground correction (2026-10-06) [PENDING DEPLOYMENT]**: Uses `diaochan_main`'s existing retargeting math as the baseline, with no changes to that working scene/browser. Fifth kicks play `Hit_Knockback_RM`, retain authored pelvis fall/bounce/ground pose, consume source horizontal root deltas via `move_and_slide`, emit one cyan floor-impact event only on floor contact, then play Mesh2Motion `LayToIdle` before restoring input/AnimationTree. Removed synthetic shove and added KNOCKBACK/HIT_GROUND/GET_UP action phases; knockdown/get-up cannot be interrupted by enemy hits, dash or rage. Lethal fifth kicks finish the fall and stay down rather than freezing manual animation playback.
- **RM rendered verification**: `tools/verify_knockdown_rm.gd` compares recombined root/pelvis samples and mapped rotations to the actual `diaochan_main` browser importer, checks right/left travel, floor-level pelvis, one impact per fall, blocked wall travel, get-up/input restoration and lethal-kick landing. Godot OpenGL compatibility GPU run returned `KNOCKDOWN_RM: PASS (0 failures)`, exit 0. Captured/inspected `tools/knockdown_recoil.png`, `knockdown_ground.png`, `knockdown_get_up.png`, `knockdown_recovered.png`; observed airborne recoil followed by a body lying on the city floor and standing recovery. Dash/combat and rage behavior regressions also returned PASS after the RM change.
- **Deployment state**: Local changes only; no `deploy.ps1` or VPS sync run.

### ⚔️ Milestone 205: Explicit Game-Over Recovery & Test-Room-Sized Rage Presentation [PENDING DEPLOYMENT] (2026-10-06)
- **Reported freeze diagnosis**: The user's screenshot shows `GAME OVER` and an empty HP bar. The combat script intentionally disabled player/enemy physics on death, but ordinary lethal hits 1–4 left Diaochan in an upright flinch and enemies in attack poses. Only lethal fifth kicks had been covered by the previous regression; this was not evidence of an engine hang.
- **Death/retry correction (`godot-diaochan/diaochan_vs_mecha.gd`)**: Every lethal hit now completes the RM fall and ground pose. Surviving mechas release their attack token and play idle rather than remain visually locked mid-attack. Added explicit HP numbers, a visible defeated/retry panel and terminal-state controls; button and actual Enter-key retries reload the stage with HP 100 and active player input. Engine/UI remain unpaused, and time-scale/camera ownership is restored on terminal/exit paths.
- **Animated fire-size correction (`godot-diaochan/vfx/slash_pack/fire_slash_vfx.gd`)**: The earlier combat helper matched only the static test-room pose, omitting its animated scale expansion. Combat now calls the original `set_timeline_progress` curve for size, star bloom, light and dissolve, with calibration's 0.20 expansion. Optional facing preserves test-room default behavior while aligning the combat effect to left/right; zero travel keeps the set independent beside Diaochan. Avoids the scrubber's static-pose frame-zero flash during live playback.
- **Rage framing (`godot-diaochan/diaochan_vs_mecha.gd`)**: The normal wide combat camera made the fire set read much smaller on screen. Rage now smoothly uses the test-room's 55-degree lens and a 4.6 m hero framing, then restores normal gameplay distance. Arcade-mode controls are temporarily hidden during the finisher so they do not cover the crescent/star; the combat HP/rage HUD remains visible. No arbitrary replacement mesh or inflated per-object scale was used.
- **Verification**: `tools/verify_game_over_retry.gd` exercised lethal hits 1–4, completed death pose, idle enemies, visible end UI, unpaused/time-scale checks, button reload and real Enter-key reload (`GAME_OVER_RETRY: PASS`, GPU exit 0). `tools/verify_fire_room_scale.gd` loads the actual `vfx_test_room.tscn` and compares all four mesh sizes at five timeline samples against combat (`FIRE_ROOM_SCALE: PASS`). Updated rage regression checks animated peak transforms/expansion, 55-degree lens, closer framing, camera restoration and previous slow-motion/damage/cleanup checks (`RAGE_FIRE: PASS`, GPU exit 0). Captured and visually inspected `tools/rage_fire_peak.png` and `tools/game_over_retry.png`. Native GPU verification is used because the optional game-dev capture CLI is unavailable. Headless runs retain the previously observed dummy-renderer material and shutdown-resource warnings; they are not claimed warning-free.
- **Deployment state**: Local changes only; no deploy, commit or VPS sync requested/performed.

### 📱 Milestone 203: Bionex Background Cache-Buster & APK Live Sync [DEPLOYED] (2026-07-21)
- **Bionex Background Cache-Buster (`src/screens/BionexPanel.jsx`)**: Appended `?v=10` cache-busting query parameter to `bionex_panel_bg.png` URL to force Android APK Web View and browser sessions to instantly fetch the new Sci-Fi Command Center background artwork.
- **Production VPS Pipeline Deployment (`https://103.189.234.206.nip.io/`)**: Successfully deployed live stream update.

### 📱 Milestone 202: High-Tech Bionex Command Center Background & VPS Deployment [DEPLOYED] (2026-07-21)
- **Bionex Mainframe Sci-Fi Artwork (`public/assets/bionex/bionex_panel_bg.png`)**: Replaced Bionex background with an ultra-detailed futuristic Human Command Center mainframe concept art featuring glowing blue and yellow control terminals, eliminating biohazard elements.
- **Production VPS Deployment (`https://103.189.234.206.nip.io/`)**: Successfully synced new Bionex background assets to production server.

### 📱 Milestone 201: Separated Faction Home Screens (`HQScreen.jsx`, `BionexPanel.jsx`, `Sanctuary.jsx`) [DEPLOYED] (2026-07-21)
- **Dedicated Faction Home Screen Modular Architecture (`src/screens/`)**: Separated home screen components into 3 independent, clean faction files: `HQScreen.jsx` for Arctron (Industrial Hangar), `BionexPanel.jsx` for Bionex (Cybernetic Mainframe), and `Sanctuary.jsx` for Celestra (Arc-Sanctuary). Removed top bezel image overlay from all 3 screens.
- **Dynamic Race Routing (`src/App.jsx`, `src/components/Navmenu.jsx`)**: Configured `App.jsx` to dynamically route home screen based on `player.race` (`arctron` ➔ `HQScreen`, `bionex` ➔ `BionexPanel`, `celestra` ➔ `Sanctuary`) and updated `Navmenu.jsx` to hide bottom nav bar on all 3 home screens.
- **Production VPS Deployment (`https://103.189.234.206.nip.io/`)**: Successfully deployed the clean separated 3-faction screen architecture to production VPS.

### 📱 Milestone 200: Dynamic Faction Background Integration & VPS Deployment [DEPLOYED] (2026-07-21)
- **Dynamic Faction Background Selector (`src/screens/HQScreen.jsx`)**: Updated `bgImage` variable logic to dynamically select Bionex Cybernetic Mainframe (`bionex_panel_bg.png`) and Celestra Arc-Sanctuary (`celestra_panel_bg.png`) while keeping Arctron Mecha Hangar (`hq_industrial_hangar_bg.png`), ensuring each race displays its authentic faction artwork.
- **Production VPS Pipeline Deployment (`https://103.189.234.206.nip.io/`)**: Successfully deployed dynamic backgrounds and complete asset fallback pipeline to production VPS.

### 📱 Milestone 199: Complete PNG/WebP Asset Restoration & Maestro Top Bezel HUD [DEPLOYED] (2026-07-21)
- **All Faction & Map Asset Restoration (`public/assets/`)**: Restored all 229 missing PNG/WebP sprites for Bionex, Celestra, World Map, Dungeons, and Weapons, providing 100% dual-format (`.png` & `.webp`) fallback availability for VPS & Android APK streaming.
- **HQ Screen Maestro Top Bezel HUD (`src/screens/HQScreen.jsx`)**: Integrated exact metallic top bezel frame overlay from `top-bezel-hq-arctron.png` with vector glowing orange `HEADQUARTER` title plate, mobile notch safety padding (`env(safe-area-inset-top)`), and 2-tap DEPLOY TO MISSION arming physics.

### 📱 Milestone 198: WebP Lossless Asset Optimization & 27.4 MB Release APK [DEPLOYED] (2026-07-21)
- **Dev Asset Cleanup & Parallel WebP Conversion (`public/assets/`)**: Moved 241 orphan verification files (83 MB) out of `public/assets/` to `ref/` and converted 383 active in-game PNG sprites/textures to WebP, reducing static assets from 221 MB to 21 MB (90.5% size reduction).
- **ZipAligned & Signed Release APK (`risingfantasy-v1.0-release.apk`)**: Built `assembleRelease` with ZipAlign 4-byte memory boundary and `apksigner v2+v3`, yielding a tiny 27.4 MB APK.

### 📱 Milestone 197: Hard CSS Landscape Auto-Rotation Guard [DEPLOYED] (2026-07-21)
- **Hard CSS Landscape Lock (`src/index.css`, `src/App.jsx`)**: Implemented `@media screen and (orientation: portrait)` CSS rule with `transform: translate(-50%, -50%) rotate(90deg)` on `.game-container`, guaranteeing the UI renders in full landscape orientation even if held vertically on physical phone hardware.

### 📱 Milestone 196: JS Screen Orientation Lock & Auto-Enforce Hook [DEPLOYED] (2026-07-21)
- **Automatic Web View Orientation Lock (`src/App.jsx`, `index.html`)**: Added `screen.orientation.lock('landscape')` hooks in `index.html` and `App.jsx` `useEffect` to automatically enforce landscape mode across browser and native Web View sessions without requiring APK re-installation.

### 🐛 Milestone 195: HQScreen NPC Roster ReferenceError Hotfix [DEPLOYED] (2026-07-21)
- **HQScreen NPC Grid Roster Slices (`src/screens/HQScreen.jsx`)**: Fixed `Uncaught ReferenceError: LEFT_NPC_ROSTER is not defined` crash by defining `LEFT_NPC_ROSTER = NPC_ROSTER.slice(0, 6)` and `RIGHT_NPC_ROSTER = NPC_ROSTER.slice(6)`.

### 📱 Milestone 194: Fullscreen Landscape Lock & Industrial Hangar Background Rollout [DEPLOYED] (2026-07-21)
- **Fullscreen Landscape CSS Lock (`src/index.css`)**: Defined `.game-container` and `.game-container.landscape` as full-viewport `width: 100vw; height: 100vh; border-radius: 0;` to prevent portrait card rendering on mobile viewports.
- **Android OS Native Landscape Guard (`android/app/src/main/AndroidManifest.xml`, `MainActivity.java`)**: Configured `android:screenOrientation="sensorLandscape"` and Java `setRequestedOrientation` to enforce landscape orientation at the native Android OS level.
- **Industrial Hangar Bay Background Integration (`src/screens/HQScreen.jsx`, `public/assets/hq_industrial_hangar_bg.png`)**: Deployed sci-fi industrial hangar background with giant battle mecha standing in shadow.

### ⚔️ Milestone 193: HQScreen & Landscape Lock Polish, 3-Part Arm Rigging, Mecha PNG Inpainting & Animation Lab Suite [DEPLOYED] (2026-07-21)
- **Landscape Lock & HQScreen Layout Polish (`src/screens/HQScreen.jsx`, `src/App.jsx`, `src/index.css`)**: Preserved landscape orientation lock and fixed layout boundaries across real device viewports.
- **3-Part Right Arm Cutout Rigging & Dual Elbow Joint (`public/animation-rig-lab.html`)**: Decomposed right arm into `upperRightArm`, `joinElbow`, and `lowerRightArm` with 2-joint arm flexing, elbow caps, and shoulder offset calibration.
- **Mecha Sprite PNG Inpainting (`public/assets/arctron/def_warrior_armor_set_lv1/Battle-Sprites-lv1-arctronwarrior/*.png`)**: Repaired 2,196 internal transparent highlight holes across all Arctron Warrior battle sprite PNGs using Python PIL/floodfill inpainting algorithm (0 internal holes remaining).
- **Animation Rig Lab Suite & Persistence (`public/animation-rig-lab.html`)**: Integrated `Save JSON`, `Import JSON`, 60 FPS `Record Video (.webm)`, and automatic LocalStorage persistence so calibration state is never lost on refresh.
- **Rig Lab Console Error & Backdrop Artifact Cleanup (`public/animation-rig-lab.html`)**: Removed stale `els.torsoBacking` style assignment causing `animation-rig-lab.html:608` console error, and removed rectangular backdrop box artifact.

### 🏗️ Milestone 192: HQ Screen Landscape Redesign, Cross-Faction Rollout, Auth Landscape Layout & Exit Portal [DEPLOYED] (2026-07-20)
- **New landscape HQ screen (`src/screens/HQScreen.jsx`, new file)**: replaces the portrait Main.jsx lobby for the "home" tab with a dedicated landscape layout — fixed-width nav sidebar (safe-area aware), header (CRD + race/job badge), a uniform-size NPC icon grid (68px circles, all 12 lobby NPCs, hover/press feedback driven by explicit React state rather than CSS `:hover` — proved unreliable/flickery on the real device this was tested against), a bottom deploy hatch (responsive-sized, two-tap-to-confirm on touch / hover-then-click on mouse — first tap only opens it and it stays open until either a second tap or mouse-leave, so a single tap can't accidentally deploy), and an ops-console FOCUS SESSION preview panel. NPC roster/positions ported from `public/ref/focus-rpg-design-aesthetic/project/HQ Screen - Arctron Directions.dc.html`, then re-laid-out into a responsive grid instead of the reference's fixed-scale scattered placement (which reintroduced the original landscape overlap bug on short real viewports — mitigated with a `max-height:480px` scale-down safety net, verified zero-overlap via live `getBoundingClientRect` checks, not just visual inspection).
- **Cross-faction rollout**: HQScreen generalized off `getFactionTheme(player.race)` (color) and `/assets/{race}/{race}_panel_bg.png` (background) instead of being hardcoded Arctron-only; `BottomNav.jsx` now routes all 3 races (not just Arctron) to `'hq'`, each keeping its own home label (HQ / MAINFRAME / SANCTUARY). Found and fixed a pre-existing color-source bug in `BottomNav.jsx` — it had its own out-of-sync `FACTION_PRIMARY` map (Bionex yellow, Celestra cyan) that disagreed with the canonical `factionThemes.js` (Bionex cyan, Celestra purple); now reads from the single canonical source.
- **Themed exit/logout portal**: sidebar button per-faction-labeled (Arctron "STAND DOWN", Bionex "DISCONNECT", Celestra "CLOSE THE WARD") that calls a full `useAuthStore.signOut()` (clears token + save, distinct from the hardware back button's plain `exitApp()`) then exits on native. Fixed a `Capacitor.isNativePlatform()` vs. truthy `window.Capacitor` check bug (the web shim object exists on web too, so the naive check always tried to call the native-only `exitApp()` on web and threw an uncaught `CapacitorException: Not implemented on web` — same bug fixed in both `HQScreen.jsx` and `App.jsx`'s hardware-backbutton handler). Sidebar restructured so the nav-item list scrolls in its own inner wrapper while the exit button stays in normal flow outside it — otherwise it could get pushed off-screen (needing a scroll to discover) once the sidebar had 7 items + the new exit button on short viewports.
- **Hardware back-button home-screen fix (`App.jsx`)**: the existing Capacitor `backButton` handler compared `state.screen !== 'main'` to decide "already home, ask to exit" — stale after HQScreen split home off into its own `'hq'` screen id, so pressing back from HQ used to detour through the old Main screen instead of going to the exit-confirm dialog. Now checks against `'hq'` (all races route there via BottomNav).
- **NpcModal back-navigation fix (`NpcModal.jsx`)**: new `hideLobby` prop — when opened from HQScreen's pillar icons (always straight into a specific NPC's view), the in-modal "back" arrow now closes the modal directly instead of surfacing the modal's own separate internal lobby list (a leftover from before HQScreen existed, now a confusing "why am I back at an old NPC list" duplicate of HQScreen's own pillar grid). The generic "VISIT NPC" entry point in `Main.jsx` is unaffected (still defaults `hideLobby=false`, in-modal lobby browsing preserved there).
- **Login screen landscape layout (`Auth.jsx`)**: was still rendering as a fixed 340px portrait card centered in the now-landscape `.game-container`, leaving ~225px of empty space on each side. Split into a two-column layout at `.game-container.landscape` (brand/logo column left, the actual login/register form column right, `.auth-card` widened to 720px) instead of just centering the narrow card.
- **Dead-code removal**: deleted an abandoned pre-flat-layer bone-rig prototype confirmed unused anywhere in the live app — `public/animation-lab-arctron.js` (orphaned loader, no HTML referenced it), `public/assets/arctron/{arctron_skeleton.json, arctron_texture.json, arctron_texture.png, test_bone_coords.cjs, test_bone_parser.cjs, test_bone_anims.cjs}`, and `src/components/{DragonBonesCharacter.jsx, DragonBonesPaperDoll.jsx}` (imported in `PilotSprites.jsx` but never actually rendered anywhere — dead import removed too). Deliberately kept `DragonBonesTest.jsx`, `pixi.js`, and `pixi-dragonbones-runtime` since `DragonBonesTest` is genuinely live-rendered in `SettingsModal.jsx` and reads a completely separate asset set (`/assets/dragonbones/mecha_1502b_*`), unaffected by the arctron-specific cleanup.
- **`.game-container` global border removal (`src/index.css`)**: removed the `2px solid #00e5ff` border + cyan glow `box-shadow` that wrapped every single screen/nav-tab (decorative "device bezel" look), per direct user feedback it was visually straining ("maraki ngelu").
- **Dev tooling**: `vite.config.js` given `host: true` so the local dev server is reachable over LAN (real-device testing without deploying); `.claude/launch.json` given a second `api` launch config (`npm start`, port 4001) alongside the existing `dev` config.
- **Hotfix (post-deploy, real-device report on the installed APK)**: the deploy hatch's fixed `340×90` sizing (matched 1:1 to the design reference's desktop mockup) looked oversized/heavy on an actual phone screen. Both dimensions switched to `clamp()` tied to viewport units (`width: clamp(190px, 34vw, 320px)`, `height: clamp(38px, 8vh, 66px)`, font/border-radius scaled proportionally too) instead of the fixed reference size, so it now shrinks gracefully on real device aspect ratios instead of staying pinned to the mockup's dimensions. Verified via live `getBoundingClientRect` at multiple viewports (832×430 → 283×38, 1024×600 → 320×48), no NPC-grid overlap regression.

### 🗡️ Milestone 191: Battle-Idle Rework — Per-Combo Files, Sword Orientation Fix, Asset Sync [DEPLOYED]
- **Naming convention correction**: replaced the generic dynamic `BattleIdleSprite.jsx` (auto-discovered assets by race/lineage/tier) with `src/components/lv1battlearctronwarrior.jsx` — sprite/gear components are strictly one dedicated file per faction-tier-job combo (`{tier}{purpose}{race}{lane}.jsx`), matching the existing `ArctronSprite`/`BionexSprite`/`CelestraSprite` split convention. `PilotSprites.jsx` routes to it with an explicit `race === 'arctron' && getJobLane(job) === 'warrior'` condition + a `fallback` prop (renders the existing static `GearOverlay`/`PaperDollStack` pose if this component's own assets 404). Each new combo needs its own new file + explicit import/branch, not a shared generic renderer.
- **Root-cause fix for "equipped weapon looks wrong" (`public/assets/weapons/defallfactionslv1sword{2,3,4}.png`)**: `resolveItemImage()` picks a pseudo-random variant among 4 tier-1 sword images; visual comparison showed `sword1.png` has hilt bottom-left/tip top-right while `sword2/3/4.png` were all authored 180° opposite. Any single calibration (in animation-lab.html or the pre-existing static `ArctronGearOverlay`, which almost certainly had this same latent bug already) could only be correct for one of the 4 possible appearances. Fixed at the asset level (rotated 3 files 180° via sharp) rather than in code — benefits every consumer of these images, not just the new battle sprite.
- **animation-lab.html**: added a "Project" name field used as the filename prefix for every export (Save/Export JSON/Spritesheet/Weapon-Shield), so exports are self-describing (`lv1-arctron-warrior-battle-base-back.png` etc.) instead of colliding generic names as more faction/tier/job combos get authored. `applyToAllFrames()` fixed to also clone the layer's image + an independently-copied mask (not just x/y/scale/rotation) — swapping a layer's source image or touching up its erase-transparency on one frame now actually propagates when applied to the rest, instead of only moving the old image's position.
- **Data/asset sync fix**: found `weapon_shield_layers.json` and `spritesheet_fixed.png` in `Battle-Sprites-lv1-arctronwarrior/` had drifted out of sync (JSON described a 4683×2652×5-frame sheet, actual PNG was 3666×695×6-frame) — almost certainly from parallel manual edits. Re-derived both fresh from the latest known-good animation-lab project state (`sprite_studio_project.json`, confirmed to have the grip-erase transparency work intact) via the same validated export pipeline, producing a consistent 2500×316×5-frame pair. Verified by direct dimension check (PNG width == JSON frameWidth × frameCount) before deploying.

### 🗡️ Milestone 190: Arctron Warrior Battle-Idle Animation (Tier 1) [DEPLOYED]
- **Authoring tool overhaul (`public/animation-lab.html`)**: matured into a real sprite-sheet factory over this session — layer roles (Base/Weapon/Shield) with a front/back "grip sandwich" so weapon/shield swap independently of the baked body art; auto-snap calibration (Copy From Previous Frame, Apply To All Frames, Keyframe + Interpolate for non-linear motion like a breathing loop); an Asset Library panel (folder drill-down + global search) backed by a new `GET /api/asset-library` route (`server.js`) so gear pieces load by click instead of the OS file picker; Undo/Ctrl+Z with a session-guarded snapshot stack; an Eraser Opacity slider (soft/partial erase, not just a hard cut); manual number-entry paired with every drag slider. Fixed several pre-existing bugs surfaced along the way: `downloadSpritesheet()`'s cell-centering math was clipping ~75% of every exported frame into one corner; the Eraser's click-to-mask-pixel math assumed a horizontal multi-frame strip layout that never matched what was actually drawn, so erasing silently hit the wrong pixels; the Live Preview recomputed canvas size per-frame independently instead of from a shared bounding box, causing visible bobbing during playback.
- **New runtime component (`src/components/ArctronBattleIdleSprite.jsx`)**: canvas-based 5-frame idle-breathing loop for Arctron Warrior tier 1, reading `public/assets/arctron/battle/warrior_lv1_idle/base_back.png` (flattened body spritesheet) + `weapon_shield_layers.json` (per-frame pixel x/y/scale/rotation). Composites the player's actually-equipped weapon/shield (resolved via `resolveItemImage`) on top each frame, normalized by image-width ratio against the calibration reference art so a differently-sized equipped item still lands at the right on-screen size.
- **Wiring (`src/components/PilotSprites.jsx`)**: `PilotSprite` now routes the logged-in Arctron player to `ArctronBattleIdleSprite` when `isBattle && getJobLane(job) === 'warrior'`; every other race/lane/tier is unchanged (falls through to the existing static `ArctronGearOverlay` pose) since only tier1 Warrior has an authored export so far.
- **Verified live** in the actual Deploy Unit → fight flow (`Main.jsx`): canvas renders, frames visibly cycle, and the equipped weapon (a Lv.1 Greatsword — a different image than the calibration reference sword) correctly swapped in at the calibrated position; no-shield-equipped case renders cleanly with nothing extra drawn (no crash).

### 🎯 Milestone 189: Generic Ore & Shard Overhaul — Element Removal [DEPLOYED]
- **Database Overhaul (`src/data/items.json`)**: Replaced 30 element-specific ores & shards (ignis/kryos/virel/zephra/umbrix × 6 grades) with **12 generic materials**: `ore_common` through `ore_mythic` + `shard_common` through `shard_mythic`. Image paths now point to `/assets/materials/{grade}_ore.png` and `{grade}_shard.png`.
- **Mining Rewards (`src/store/gameStore.js`)**: `claimMiningRewards` no longer rolls a random element — drops are now direct generic IDs (`ore_common`, `ore_rare`, `ore_epic`). Removed `oreTypes` array entirely.
- **Ore Processing (`src/store/gameStore.js`, `src/screens/Mine.jsx`)**: `processOreToShard` now builds IDs as `ore_{grade}` / `shard_{grade}` instead of `ore_{element}_{grade}`. Mine.jsx UI collapsed from 5 element cards per grade to **1 generic card per grade** (Common/Rare/Epic).
- **Shard Crafting (`src/store/gameStore.js`, `src/components/NpcModal.jsx`)**: `craftShard` targets `ore_{tier}` → `shard_{tier}`. NPC Master Artisan recipe list reduced from 15 element-tier combos to **3 generic tier recipes**.
- **Arcanite Synthesis (`src/store/gameStore.js`, `src/components/NpcModal.jsx`)**: All 8 Arcanite recipes now require `shard_epic` ×2 instead of element-specific epic shards.
- **Legendary Forge (`src/store/gameStore.js`, `src/components/NpcModal.jsx`)**: Legendary crafting now requires `shard_epic` × (shards×5) instead of each of 5 element shards separately.
- **Backend Cleanup (`server.js`)**: Removed `syncOreOrShardGroup` helper function and all 3 call sites (save_item_direct, publish_draft, import_excel) — no longer needed since elements don't exist.
- **Auditor Room Dedup (`src/screens/AuditorRoom.jsx`)**: Added name-based deduplication filter for ores/shards in Items tab display list.
- **Excel Export Dedup (`server.js`)**: Added name-based deduplication in `/api/audit/excel_template` export to prevent duplicate ore/shard rows.
- **Asset Preservation**: Element ore PNGs renamed to `raw_{element}_ore.png` (kept for future reference), not deleted.

### 🎯 Milestone 188: Material Ore & Shard Database Cleanup & Sync Security [DEPLOYED]
- **Database Sanitization (`src/data/items.json`)**: Removed 30 element-specific Ore & Shard items (grades Common, Rare, Epic) from the `"items"` array where they were incorrectly duplicated. The data now resides strictly inside the `"materials"` array, keeping they generic as intended by the game's core guidelines.
- **Direct Save Security (`server.js`)**: Updated `/api/audit/save_item_direct` and `/api/audit/publish_draft` logic to intelligently separate items into either `"items"` or `"materials"` depending on item type/prefix, preventing future database duplication/bleeding.
- **Excel Sync Alignment (`server.js`)**: Updated `/api/audit/excel_export` and `/api/audit/import_excel` routes to preserve the internal `"items"`/`"materials"` separation. Sheet ITEMS now correctly exports both arrays, and sheet import distributes data cleanly to their respective destinations.

### 🎯 Milestone 187: Gear Overlay CSS Transform Sync & Calibration Flip Fixes [DEPLOYED]
- **Bug Fix (`src/components/GearOverlay.jsx`)**: Fixed the CSS `transform` logic to match the Canvas rendering logic of the Dressing Room. Set `transformOrigin: '0 0'` and reordered the transform string (`rotate` -> `scale` -> `translate`) so that rotations and flips pivot around the anchor point correctly.
- **Dressing Room Flip Persistence**:
  - `public/arctron-warrior.html`, `public/arctron-technician.html`, `public/arctron-ranger.html`: Updated `applyPresetCoords` to correctly copy and restore `flipX` and `flipY` properties from presets, preventing them from being reset on reload.
- **Game Engine Preset Integration (`src/components/ArctronGearOverlay.jsx`)**: Updated the dynamic weapon overrides (Warrior vs Ranger) to copy `flipX` and `flipY` from the reference preset to the current gear point.
- **Ranger Weapon Flip Fix (`public/arctron-ranger.html`, `lv1-arcranger-armorset-calib.md`, `ArctronGearOverlay.jsx`)**: Added `flipY: true` to the Ranger weapon preset to ensure the rifle correctly faces right-side up after being rotated 180 degrees.

### 🛠️ Milestone 186: Arctron Armor Set Path Resolver Fix [DEPLOYED]
- **Bug Fix (`src/store/gameStore.js`)**: Updated `resolveArmorSetImage` to use folder-based paths `/assets/arctron/def_${lineage}_armor_set_lv${tier}/${slot}.png` for Arctron instead of the old flat path format, resolving broken gear images on UI and paper dolls.
- **Cache Bust (`src/store/gameStore.js`)**: Bumped cache version query parameter from `v=6` to `v=7` to force immediate reload of the new Arctron armor images.
- **GM Crafting Editor Fix (`src/screens/AuditorRoom.jsx`)**: Corrected path resolver inside GM Crafting Editor to map Arctron armors correctly to their new subdirectory layout.
- **Fallback Path Fix (`src/components/PilotSprites.jsx`)**: Updated local fallback path logic inside `getGearImg` to correctly target reorganized Arctron subdirectories.
- **Sandbox Alignment (`src/components/GearOverlay.jsx`)**: Aligned path translation regex inside `proxyUrl` helper to support the new folder structure.
- **Release Tracking (`package.json`)**: Bumped project version to `0.1.0`.

### 🕹️ Milestone 19: No-Code Master Console, Crafting Sync <=> Guides & Anti-Relogin [DEPLOYED]
- **No-Code Master Console & Asset Studio (`server.js`, `AuditorRoom.jsx`)**:
  - Added REST endpoints `POST /api/audit/upload_asset`, `POST /api/audit/save_monster`, `POST /api/audit/save_item_direct`, `POST /api/audit/save_recipe`, and draft publishing routes (`publish_draft` / `delete_draft`).
  - Created interactive **Upload Sprite Studio** modal in `/rahasia-auditor` to directly upload image files (`.png`, `.webp`, `.jpg`) into `public/assets/` and `dist/assets/` without file explorer access.
  - Created **+ Add Candidate Monster** UI form with map selection, mob/boss toggle, stats (`doubleHitChance` for Aggressive, `critChance`), and image preview.
  - Added **Review Drafts** tab to inspect and approve staged changes (`audit_drafts.json`) live into game data.
- **Two-Way Crafting Sync <=> Database & Guides (`LibraryModal.jsx`, `recipes.json`)**:
  - Created persistent `src/data/recipes.json` store.
  - Added new **Crafting** tab inside the player-facing `LibraryModal` that fetches live data (`/api/audit/all_data`) to display custom recipes created by GMs.
- **Anti-Relogin & Session Persistence (`AuditorRoom.jsx`)**:
  - Implemented `localStorage` persistence for Auditor Room login state (`audit_logged_in`, `audit_pin`), preventing forced relogins on hard refresh or browser reload.
  - Added a dedicated **🚪 Logout** button to clear stored credentials securely when exiting the admin console.

### 🚀 Milestone 1: Authentication Security & Integrity Guard [DEPLOYED]
- **Authentication Guards (`server.js`)**:
  - Implemented an user verification check inside `getSession()` to ensure the session's username actually exists in `users.json`. If a user is deleted or does not exist, their session is immediately rejected (preventing ghost/anonymous joins).
  - Integrated the same security verification into the Server-Sent Events (SSE) `/api/save/stream` endpoint to prevent unauthorized persistent save streams.
- **Removed Admin Overrides**:
  - Cleaned up manual overrides and restore overrides for the username `ironewan`, establishing strict login/database-driven game state loading.
- **Login State Safety (`App.jsx`)**:
  - Configured automatic cleanup of local storage state (`localStorage.removeItem('focus-rpg-save')`) during logout and account switching to avoid state-bleeding between users.

---

### ðŸŽ¨ Milestone 2: UI Visual Polish & Scanline/CRT Removal [DEPLOYED]
- **Global Scrollbar Invisibility (`src/index.css`)**:
  - Disabled browser and container scrollbars globally using CSS vendor prefixes to maintain a clean console look.
- **Scanline & Grid Overlay Cleanup**:
  - Disabled the `.game-container::before` CRT scanline overlay and the `.glass-panel` background grids. This completely eliminates MoirÃ© pattern rendering artifacts and visual aliasing on high-density mobile screens.
- **Space Parallax Lock**:
  - Disabled the moving space background parallax movement, locking the position static at `100%` to prevent panning-induced blurring on mobile viewports.
- **Disabled Glass Sweep Shimmers**:
  - Removed the `.glass-panel::after` shimmer sweep animation to reduce CPU load and eye strain.

---

### ðŸ‘¾ Milestone 3: Sprite Portrait Enhancement & Outline Erosion [DEPLOYED]
- **Contrast & Brightness Tuning**:
  - Adjusted the faction character portraits to be sharper and brighter.
  - Specially boosted the *Ranger* and *Technician* sprites' highlights so that they display as clearly and vividly as the *Warrior* portrait.
- **Alpha Outline Erosion (Specialist)**:
  - Applied a recursive 2px alpha-erosion filter to the *Specialist* sprite. This successfully shaves off the white/light JPEG compression halo outline, leaving a crisp, thin 2px black border around the mecha armor.

---

### ðŸ”¨ Milestone 4: Forge & Equipment Enhancement Realignment [DEPLOYED]
- **Success Probability Matrix**:
  - Re-mapped the upgrade success rate matrix: `+1 (100%)`, `+2 (90%)`, `+3 (70%)`, `+4 (50%)`, `+5 (35%)`, `+6 (20%)`, `+7 (10%)`, `+8 (5%)`.
- **Lucky Relic Calibration**:
  - Corrected the success rate boost of the Lucky Relic from `+20%` to **`+10%`** to match the official design rules. Updated translations and item guidelines.
- **Destruction Mechanics on Failures**:
  - **Levels +1 ~ +5**: Configured as *Safe Levels* where failures consume raw materials (Arcanite, Divine Crests, Lucky Relics) but the equipment item remains safe.
  - **Levels +6 ~ +8**: Configured as *Destruction Levels* where any failure completely **destroys** (deletes) the equipment item from the player's slot.
- **Warning Alert Banner**:
  - Implemented a clear red dashed warning banner in the Forge UI when trying to upgrade to target level +6, +7, or +8.
- **Notice Position Realignment**:
  - Relocated the forge result banner to display below the dropdown selection field, ensuring the text remains visible even after the slot is wiped.
- **Library Guide Sync**:
  - Updated the in-game library guidelines to accurately match the safe vs. destruction brackets.

---

### ðŸ—ºï¸� Milestone 5: Map & Dungeon Zone System [DEPLOYED]
- **Sector Replacement**:
  - Replaced the old flat 10-Sector structure with **5 Leveling Maps** and **3 Battle Dungeons** in `enemies.json` and `gameStore.js`.
  - **Leveling Maps**:
    1. *Map 1 - Lumora Fields (Lv. 1-12)*: Mobs: Puffling, Moss Hopper, Leaf Boar, Twig Imp. Boss: Lumora Behemoth.
    2. *Map 2 - Sylvaris Wilds (Lv. 13-25)*: Mobs: Fangclaw, Thornmaw, Sylvan Wolf, Vine Stalker. Boss: Sylvan Fanglord.
    3. *Map 3 - Ferrum Expanse (Lv. 26-38)*: Mobs: Steel Hound, Scrap Golem, Iron Wasp, Machawarden. Boss: Iron Juggernaut.
    4. *Map 4 - Pyraxis Crater (Lv. 39-52)*: Mobs: Infernox, Flame Fiend, Lava Beetle, Magma Hound. Boss: Pyraxis Overlord.
    5. *Map 5 - Trinity Nexus (Lv. 53-66)*: Mobs: Trinity Sentinel, Core Phantom, Nexus Harbinger, Flux Avatar. Boss: Trinity Overlord.
  - **Battle Dungeons**:
    6. *Dungeon 1 - Haram Stockade (Lv. 67-75)*: Mobs: Deserter Trooper, Tombstone Berserker, Vafer Shrine Officer. Boss: Haram Warden.
    7. *Dungeon 2 - Novasan Sandgrave (Lv. 76-85)*: Mobs: Sandworm Elite, Demolith Chieftain, Desert Hummer Alpha. Boss: Novasan Reaver.
    8. *Dungeon 3 - Cartella Laboratory (Lv. 86-100)*: Mobs: Mutant Walker, Lab Abomination, Android Devastator. Boss: Dr. Franken Elite.
- **Dynamic Level-gated Mapping**:
  - Configured `getSector` to calculate zones using level thresholds instead of division by 10.
  - Configured boss spawns to challenge the player exactly at the maximum level bracket of each map (12, 25, 38, etc.).
- **Dynamic HUD & Badges**:
  - The battle screen displays `MAP [X]` or `DUNGEON [X]` based on active index.
  - Stats pages and units badges output progression as `M-[X]` (Map) or `D-[X]` (Dungeon).
- **In-Game Zones Database**:
  - Integrated a dedicated `Zones` database tab to the `ðŸ“– Database & Guides` library modal containing levels, bosses, and early-stage drop lists.

---

### ðŸ“± Milestone 6: Android APK Compilation & Locking Fix [DEPLOYED]
- **Locked Assets Clearance**:
  - Created an attribute-clearing script to recursively strip Windows `read-only` handles on `android\app\src\main\assets\public` to resolve `EPERM` copy errors during Capacitor builds.
- **Capacitor Sync & Gradle Build**:
  - Synchronized updated Vite assets to Android (`npx cap sync android`).
  - Compiled the native Java wrapper packages using Gradle (`gradlew assembleDebug`).
  - Copied the compiled package to the root directory as `focus-rpg-debug.apk`.

---

### ðŸ�›ï¸� Milestone 7: NPC Base System & Database Documentation [DEPLOYED]

- **NPC Roster (8 NPCs di NPC Base)**:
  Semua NPC berlokasi di **NPC Base** â€” pusat layanan utama Headquarters. Berikut daftar resmi:
  1. âš”ï¸� **Arsenal Keeper** â€” Weapon NPC: Menjual Common Weapon, membeli semua Weapon.
  2. ðŸ›¡ï¸� **Armory Keeper** â€” Armor NPC: Menjual Common Armor & Shield, membeli semua Armor & Shield.
  3. âœ¨ **Forge Master** â€” Enhancement NPC: Enhancement Equipment +1~+8. Material: Arcanite x1 + Divine Crest (20â€“200) + Lucky Relic (opsional, +10% rate). Failure +1~+5 equipment aman; failure +6~+8 equipment hancur.
  4. ðŸ”¨ **Master Artisan** â€” Crafting NPC:
     - Craft **Cape** (semua bangsa).
     - Craft **ARES Components** â†’ âš ï¸� Khusus bangsa **Arctron** saja.
     - Craft **M.E.U. Components** â†’ âš ï¸� Khusus bangsa **Bionex** saja.
     - Craft **Ancient Spirit Components** â†’ âš ï¸� Khusus bangsa **Celestra** saja.
  5. ðŸ�° **Guild Steward** â€” Guild NPC: Membuat, bergabung, keluar, upgrade, dan mengelola Guild.
  6. ðŸ“¦ **Vault Keeper** â€” Warehouse NPC: Menyimpan dan mengambil item dari Personal Warehouse.
  7. ðŸ“œ **Grand Warden** â€” Quest NPC: Main Quest, Daily Quest, Weekly Quest, Achievement Reward.
  8. ðŸ’° **Trade Broker** â€” Auction NPC: Auction House, jual beli item antar pemain.

- **Aturan Faction Lock â€” Ascension Arms (Forge â†’ Ascension Lab)**:
  - Data sudah di-key berdasarkan race di `ascensionArms.json`. Forge tab otomatis hanya menampilkan Ascension Arms milik bangsa player saat itu.
  - **Arctron** â†’ ARES (ARES X, ARES Nemesis, ARES Dominator)
  - **Bionex** â†’ M.E.U. (M.E.U. Alpha, M.E.U. Omega, M.E.U. Titan)
  - **Celestra** â†’ Ancient Spirit (Ancient Spirit I, II, III)

- **Library Database Update**:
  - Ditambahkan tab **NPCs** di `LibraryModal.jsx` (ðŸ“– Database & Guides) berisi daftar lengkap 8 NPC beserta fungsinya.
  - Tab NPCs disisipkan di antara tab **Zones** dan **System**.
  - Master Artisan entry diperbarui dengan keterangan faction-exclusive craft.

## Milestone 8: NPC Shop, Drop Rate, & Respawn Database [DEPLOYED]
- **NPC Equipment Shop (Arsenal & Armory)**:
  - Mengimplementasikan `buyFromNpc` di `gameStore.js`.
  - Arsenal Keeper dan Armory Keeper sekarang fungsional menjual Common Equipment sesuai dengan level map/sektor player saat ini (Map 1 sampai Map 5).
  - Harga beli Common didasarkan pada base weapon price per Map tier (125K, 225K, 450K, 900K, 1.8M CRD) dikalikan dengan multiplier tipe equipment:
    - Weapon: 1.0x
    - Helmet: 0.5x
    - Armor: 1.0x
    - Pants: 0.8x
    - Gloves: 0.4x
    - Boots: 0.4x
    - Shield: 0.8x
- **Equipment Sell Prices**:
  - Mengubah logic `sellItem` di `gameStore.js` agar memberikan CRD (bukan Anium).
  - Harga jual disesuaikan sekitar 20-25% dari harga beli NPC berdasarkan rarity (Common, Uncommon, Rare, Epic).
  - Cape tidak dapat dijual ke NPC (muncul alert).
- **Dungeon Entry Limit**:
  - Menambahkan pembatasan masuk dungeon harian (Daily Dungeon Entry Limit):
    - Echo Burrow (Dungeon 1): Maks 3 kali/hari.
    - Infernal Forge (Dungeon 2): Maks 2 kali/hari.
    - Trinity Core Chamber (Dungeon 3): Maks 1 kali/hari.
  - Reset counter otomatis setiap jam 00:00 Server Time.
- **Library Modal Updates**:
  - Menambahkan tab **Drops** di `LibraryModal.jsx` yang memuat seluruh informasi:
    - Normal Monster Drop Rate (EXP, CRD, HP/FP Potion, Common Equip)
    - World Boss Drop Rate & Boss CRD reward (Lumora Behemoth, Sylvan Fanglord, Iron Juggernaut, Pyraxis Overlord, Trinity Overlord)
    - Dungeon Boss Drop Rate & Boss CRD reward (Echo Burrow, Infernal Forge, Trinity Core Chamber)
    - NPC Equipment Sell Prices per Rarity
    - Respawn Database (Normal: 5s, World Boss: 6h, Dungeon Boss: Dungeon Reset)
    - Dungeon Entry limits & Inventory/Warehouse slot details.

---

### ðŸŒ� Milestone 9: Google Sign-In Integration, Character Rename Fixes & Touch Scrolling [DEPLOYED]
- **Google Sign-In Implementation**:
  - Integrated Capacitor Social Login natively on Android and Web using `@capgo/capacitor-social-login`.
  - Solved native SocialLogin callback crash by removing custom scope arrays (forcing default email/profile scopes), resolving Java Activity modification errors on Android.
  - Crafted multi-colored official Google icon branding in Auth.jsx to match styling guidelines.
- **Character Name Restore Guard**:
  - Modified App.jsx save initialization to prevent registration names from overriding custom character names during save hydration.
- **NPC Promotion Path Horizontal Scroll**:
  - Added horizontal swipe layouts (`overflowX: 'auto'` and flex-shrink blocks) to the NPC specialist promotion selection tabs, resolving touch displacement limits for Cora and Bellato 4th paths on mobile screens.

---

### ðŸŽ¨ Milestone 10: Scanline Cleanup, Character Creation Flow & Name Symbols Support [DEPLOYED]
- **Scanline Layer Removal**:
  - Disabled the absolute holographic scanline layer overlay (`display: none` in `.cyberpunk-hud-bg::before`) from the NPC Base modal container, resolving sprite brightness loss, screen dimming, and moirÃ© blurring on high-density viewports.
- **Dedicated Character Creation Flow**:
  - Locked new accounts without selected races into a full-screen wizard component (`CharacterCreate.jsx`).
  - Implemented 6-step creation flow: Server Selection (Nova-Core, Desolation, Solitude), Race selection (Arctron, Bionex, Celestra), Class Path selection (Warrior, Ranger, Specialist, Mage/Summoner), Live Customization (Aura Glow Colors and Portrait/Full Sprite modes), Custom Name, and Final VPS Sync.
- **Character Naming Symbols Support**:
  - Extended character name character sanitization checks (`/[^a-zA-Z0-9_\-@#]/g`) to support dashes `-`, at-signs `@`, and hashes `#` to permit customized tag formatting.


---

### ðŸ–¼ï¸� Milestone 11: Character Creation Sprite Layout Fixes & Asset Trimming [DEPLOYED]
- **Sprite Padding Trimming**: 
  - Created a python script (	rim_sprites.py) to systematically trim asymmetrical transparent padding from all faction sprites (Arctron, Bionex, Celestra). This ensures CSS positioning calculates the true center of mass rather than the center of a padded PNG.
- **CSS Animation & Transform Resolution**: 
  - Discovered that the @keyframes heroFloat animation inherently contains 	ransform: translateX(-50%), which caused conflicts when attempting to center sprites using Flexbox in CharacterCreate.jsx.
  - Resolved by abandoning Flexbox centering for the sprite and explicitly adopting the Unit.jsx layout pattern: a position: absolute wrapper element with left: '50%' to correctly stack the inline positioning and the animation's internal transform, perfectly aligning the sprite within the Step 2 and 3 preview boxes as per the DC HTML mockups.

#### Sprite Layout Architecture Pattern (For Dynamic/Responsive Usage)
To prevent sprite misalignment and clipping inside frames (like the Character Info or Creation previews), the layout must follow this exact CSS pattern. Do not just copy-paste without understanding the interplay between layout, transforms, and animations:
```jsx
// 1. The Container (Preview Frame)
// Must be `relative` to contain the absolute sprite.
// `overflow: hidden` ensures the sprite does not break out of the frame bounds.
<div style={{ position: "relative", width: "100%", height: "240px", overflow: "hidden" }}>

  // 2. The Sprite Wrapper
  // Must be `absolute` to break out of flex flows that cause centering bugs.
  // Positioned at `bottom: 6px` so the feet align near the floor of the frame.
  // Centered using `left: 50%` + `transform: translateX(-50%)` (if no animation overrides it).
  // CRITICAL: If an animation like `heroFloat` is applied here, the animation keyframes MUST include `transform: translateX(-50%)` inside them, otherwise the animation will wipe out the centering.
  <div style={{
    position: "absolute",
    bottom: 6,
    left: "50%",
    transform: "translateX(-50%)", // Safety fallback
    animation: "heroFloat 6s ease-in-out infinite", // (heroFloat inherently translates -50%)
    zIndex: 2
  }}>

    // 3. The Image Element
    // Uses a fixed height based on the container (e.g. 230px for a 240px container).
    // `width: auto` ensures aspect ratio is maintained.
    // MUST use tightly-cropped PNGs (no asymmetrical transparent padding) for true center.
    <img src={...} style={{ height: "230px", width: "auto" }} />

  </div>
</div>
```

## Design Rule: Boss Sprite Scaling
- **Gameplay Visuals**: Boss sprites (World Map, Dungeons, Pit Bosses, etc.) must always be rendered at **1.5x to 2.0x** the size of the character sprites. Currently, character sprites are around 160px, so boss sprites are scaled to 240px-256px (1.5x - 1.6x).


---

### ðŸŽ’ Milestone 12: 25-Slot Inventory Bags & Dynamic Upgrades [DEPLOYED]
- **Inventory Bag capacity expansion**:
  - Refactored [Inventory.jsx](file:///c:/projects/focus-rpg/src/screens/Inventory.jsx) and [Cargo.jsx](file:///c:/projects/focus-rpg/src/screens/Cargo.jsx) to increase bag slot sizes from 10 slots to 25 slots (a clean 5x5 grid layout).
  - Configured dynamic bag generation using `Math.ceil(player.inventorySlots / 25)` with a minimum baseline of 5 bags. This expands bag buttons up to 12 bags (for 300 slots max capacity).
- **Responsive Bag Grid Wrap**:
  - Upgraded the bag button wrappers to CSS grid systems with 5 columns to prevent button squashing when players purchase higher capacity upgrades.
- **Upgraded Slot Unlock Bypass**:
  - Implemented automatic unlocking for bag numbers 6 and above to ensure purchased storage space is immediately accessible, while keeping core level gates on bags 3 to 5.

---

### ðŸ“¦ Milestone 13: Item Stacking Overhaul (/99) [DEPLOYED]
- **Stackable Items Guard (`isStackableItem`)**:
  - Created a store helper function in `gameStore.js` to define stackable items (ores, shards, potions, and materials/consumables) and distinguish them from unstackable equipment.
- **Stacking Accumulator (`addToInventory`)**:
  - Rewrote the inventory adder function to look up existing non-full stacks (`< 99`) of the same item ID and increment their quantities. It pushes a new slot entry only when required.
- **Stack-aware Material Check & Consumption**:
  - **Refine / Enhance / Craft**: Rewrote material counters (for Talics, Crests, Arcanite, Relics, and Ores) to sum stack quantities instead of returning array lengths. Updated consumption logic to subtract count/qty from stacks iteratively instead of splicing out the whole array item slot.
  - **Auto-Potions & Manual Use**: Configured auto-HP/FP combat consumption and manual item usage (`useItem` / `changeCharacterName`) to decrement stack quantities correctly and recalculate remaining items by summing stack counts.
- **Grind Drops & Mining Claim Flow**:
  - Refactored `pushOrMail` and `claimMining` to check stack availability first. Stackable drops fill available stack space up to 99 before checking inventory limit and spilling over to the player's Mailbox.
- **Vault/Warehouse Stacking & Display**:
  - Symmetrically updated `depositToWarehouse` and `withdrawFromWarehouse` to merge stackable items into existing warehouse stacks.
---

### ðŸŽ’ Milestone 14: Bag Level Gates Calibration [DEPLOYED]
- **Custom level bracket limits**:
  - Automatically unlocks 2 bags for free at levels 1 - 32.
  - Level 42: Unlocks bag 3 (making 3 bags / 75 slots).
  - Level 55: Unlocks bag 4 (making 4 bags / 100 slots).
  - Level 66: Unlocks bag 5 (making 5 bags / 125 slots / full base bags).
  - Configured in [Inventory.jsx](file:///c:/projects/focus-rpg/src/screens/Inventory.jsx) and synchronized with [Cargo.jsx](file:///c:/projects/focus-rpg/src/screens/Cargo.jsx).

---

### ðŸ›¡ï¸� Milestone 15: Arctron Mecha Shields Integration & Deployment Safety Gates [DEPLOYED]
- **Deployment Safety Guidelines Integration**:
  - Enforced a rule requiring a minimum of 5 modifications before compiling/deploying.
  - Created a new workspace agent skill `deployment_rules` in [.agents/skills/deployment_rules/SKILL.md](file:///c:/projects/focus-rpg/.agents/skills/deployment_rules/SKILL.md) and recorded constraints in the journal.
  - Added status tags `[DEPLOYED]` and `[DEPLOYED]` to all journal milestones.
- **Mecha Shield Assets Cropping & Background Removal**:
  - Created `process_shields.py` to crop the mecha shield vertical sprite sheet into three distinct items, convert black backgrounds to transparent (using color thresholding), and crop them to bounding boxes.
  - Saved outputs to both `src/assets` and `public/assets` as `arctron_shield_1_rembg.png` (Lv.1), `arctron_shield_2_rembg.png` (Lv.10-30), and `arctron_shield_3_rembg.png` (Lv.40+).
- **Items Database Image Association**:
  - Wrote and ran `patch_items_shields.py` to parse `items.json` and associate all 131 shield item records with the new cropped mecha shield assets according to their level tier.
- **Arctron Starting Gear Assignment**:
  - Edited [CharacterCreate.jsx](file:///c:/projects/focus-rpg/src/components/CharacterCreate.jsx#L175-L195) to automatically equip newly created level 1 Arctron cadets with a starter shield (`[D] Lv.1 Carbon Shield` using `arctron_shield_1_rembg.png`) in their shield slot by default.

---

### ðŸ›¡ï¸� Milestone 16: Starter Shields for All Factions [DEPLOYED]
- **Factions Starter Shield Sprite Sheets Cropping**:
  - Wrote and executed `process_starter_shields.py` to crop the second mecha shield vertical sprite sheet into three distinct items, remove black backgrounds, and crop bounding boxes.
  - Saved outputs to both `src/assets` and `public/assets` as:
    - `celestra_shield_1_rembg.png` (Shield 1)
    - `bionex_shield_1_rembg.png` (Shield 2)
    - `arctron_shield_starter_new_rembg.png` (Shield 3, replaces previous Arctron starter shield)
- **Faction-Specific Initial Gear Rollout**:
  - Updated [CharacterCreate.jsx](file:///c:/projects/focus-rpg/src/components/CharacterCreate.jsx#L172-L215) so that newly created Level 1 characters of all factions (Celestra, Bionex, Arctron) are equipped with their respective faction's beginner shield by default upon starting an expedition.

---

### ðŸ›¡ï¸� Milestone 17: Faction Tier Shields (Lv.32/42/55) Full Integration [DEPLOYED]
- **Structured Asset Folders**:
  - Created organised shield subfolders: `src/assets/{faction}/shields/` and `public/assets/{faction}/shields/` for arctron, bionex, celestra.
- **Celestra & Bionex Tier Shields**:
  - Ran `process_tier_shields.py` to crop 3 shield tiers (lv32, lv42, lv55) from uploaded mecha shield sprite sheet.
  - Bionex shields: blue energy pixels recolored to **champagne gold**.
  - Saved as: `lv32/42/55celesshielddef.png` and `lv32/42/55bionexshielddef.png`.
  - Also copied lv1 starter shields for all factions to the new organized folder paths.
- **Arctron Tier Shields**:
  - Ran `process_arctron_tier_shields.py` to crop 3 shield tiers from uploaded purple Arctron shield sprite sheet.
  - Purple AND blue energy pixels recolored to **red-orange** (Arctron faction color).
  - Saved as: `lv32/42/55arctronshielddef.png`.
- **Dynamic Image Resolution (`resolveItemImage`)**:
  - Added `export function resolveItemImage(item, playerRace)` to [gameStore.js](file:///c:/projects/focus-rpg/src/store/gameStore.js) â€” maps any `arm_All_*` shield to faction+level-appropriate sprite at render time.
  - Updated Arctron tiers in `resolveItemImage` to include lv32/42/55 new sprites.
- **UI Integration**:
  - [Inventory.jsx](file:///c:/projects/focus-rpg/src/screens/Inventory.jsx): Equipment slots + inventory grid now use `resolveItemImage`.
  - [Cargo.jsx](file:///c:/projects/focus-rpg/src/screens/Cargo.jsx): Cargo slot, item list, and detail modal now use `resolveItemImage`.
  - [NpcModal.jsx](file:///c:/projects/focus-rpg/src/components/NpcModal.jsx): Enchantment Master slot + Archon Shop list now use `resolveItemImage`.
- **`verifyStarterShield` path update**:
  - Updated starter shield image paths in `verifyStarterShield` to use new organized folder paths.

---

### ðŸ›¡ï¸� Milestone 18: Faction Sword Sprites (Lv.1/32/42/55) & Inventory UI Polish [DEPLOYED]
- **Inventory UX Polish**:
  - stretched width (removed `maxWidth: 320` from equipment slots, bag tabs, and bag drawer) for a responsive layout in [Inventory.jsx](file:///c:/projects/focus-rpg/src/screens/Inventory.jsx).
  - Unlocked bags (Level 66 has all 5 bags unlocked) now properly display the faction-specific bag icons rather than just numbers.
  - Implemented **Smart Equip Slot Picker** inside [Inventory.jsx](file:///c:/projects/focus-rpg/src/screens/Inventory.jsx): clicking an empty equipment slot displays a grid of compatible weapons/gears from the inventory below the slots for immediate equipping.
- **Default Swords Crop & Clean**:
  - Created [process_default_swords.py](file:///c:/projects/focus-rpg/scratch/process_default_swords.py) to crop the 4 Level 1 starter swords, utilizing a flood-fill BFS to isolate each sword and strip stray pixels.
  - Created [process_tier_swords.py](file:///c:/projects/focus-rpg/scratch/process_tier_swords.py) to crop the Level 32, 42, and 55 swords, programmatically blanking out the magnifier zoom icon and isolating the largest contiguous component.
  - Saved outputs to `src/assets/weapons/` and `public/assets/weapons/`.
- **Dynamic Weapon Resolution**:
  - Added weapon item handler inside `resolveItemImage` in [gameStore.js](file:///c:/projects/focus-rpg/src/store/gameStore.js) to dynamically map all level 1/32/42/55 weapons to their corresponding newly cropped sprites.

---

### ðŸ”§ Minor Patch (Auth UI) [DEPLOYED]
- Added a "show password" toggle (eye icon ðŸ‘�ï¸� / ðŸ‘�ï¸�â€�ðŸ—¨ï¸�) to the manual login/register form in [Auth.jsx](file:///c:/projects/focus-rpg/src/screens/Auth.jsx) to improve user experience during registration.

---

### ðŸ§‘â€�ðŸš€ Milestone 19: Job-Tier Character Sprite Fix [DEPLOYED]
- **Bug**: Promoting a job (e.g. Destroyer â†’ Vanguard â†’ Juggernaut) did not change the character sprite shown on the CHARACTER navtab â€” `getJobLane()` in [PilotSprites.jsx](file:///c:/projects/focus-rpg/src/components/PilotSprites.jsx) only grouped jobs into 4 broad lanes (warrior/ranger/mystic/specialist) with one static image per lane, so all tiers within a lane displayed the same tier-1 art.
- **Fix**: Confirmed the correct lane sprite already resolves properly per selected class/job (no per-tier art assets exist yet â€” those are being made separately by the user as proper armor/weapon assets). Removed a temporary CSS-only gold-glow/frame placeholder effect that had been added as a stand-in for missing tier art, since it wasn't wanted and real tier art is coming.
- Verified in-browser: promoting Arctron Destroyer (tier1) â†’ Vanguard (tier2) â†’ Juggernaut (tier3) correctly displays the matching lane sprite with no extraneous border/glow decoration.

---

### âš”ï¸� Milestone 20: Def Weapon Assets â€” Axe Tiers & Bionex/Celestra Staffs [DEPLOYED]
- **All-Faction Axe (Lv.32/42/55)**:
  - Processed a 3-panel reference sheet (green/blue/orange axe) with a tight near-black threshold + border-connected component labeling (to avoid eating the weapon's own dark recessed shading) + soft-alpha transition + color decontamination.
  - Saved as `defallfactionslv32axe.png` / `defallfactionslv42axe.png` / `defallfactionslv55axe.png` in `src/assets/weapons/` and `public/assets/weapons/`, resized to ~480px max dimension to match existing tier-shield asset sizes.
- **Bionex/Celestra-only Staff (Lv.1)**:
  - Processed a 2-panel reference sheet (blue crystal staff, gold/winged staff) the same way, split into 2 files.
  - Saved as `defbioncelestralv1staff1.png` (blue) / `defbioncelestralv1staff2.png` (gold) â€” **Arctron cannot use this weapon type**, intended for Bionex & Celestra Lv.1 mage/psion/summoner classes only.
- **Bionex/Celestra-only Staff Tiers (Lv.32/42/55)**:
  - Processed a second 3-panel reference sheet (gold Lv.32, crimson-red Lv.42, green Lv.55) with the same tight near-black threshold technique.
  - Saved as `defbioncelestralv32staff.png` / `defbioncelestralv42staff.png` / `defbioncelestralv55staff.png` in `src/assets/weapons/` and `public/assets/weapons/`, resized to ~480px max dimension.
- **Not yet wired up**: `resolveItemImage` in [gameStore.js](file:///c:/projects/focus-rpg/src/store/gameStore.js) still only distinguishes weapon sprites by level, not by weapon type (sword vs axe vs staff) â€” this logic still needs to be added before these assets actually appear in-game. Held per the 5-modification deploy threshold; more def-weapon assets are expected before the next deploy batch.

---

### ðŸ”’ Milestone 21: Multi-Race/Job Equip Restriction Support [DEPLOYED]
- **Rule**: Staff-type weapons (free or paid) are restricted to Celestra (Mage: arcanist/rune_caster/mystic/archmage, Summoner: oracle/celestial_oracle/conjurer/divine_summoner) and Bionex (Psion: psion/esper/ascendant/transcendent) classes only. Arctron cannot equip staffs on any class/job.
- **`equipItem` (`gameStore.js`)**: Generalized the existing single-value `item.race` and `item.job` equip-lock checks to also accept **arrays** (`Array.isArray` check, backward-compatible with all existing single-string entries) â€” e.g. `"race": ["bionex","celestra"]` and `"job": ["psion","esper","arcanist",...]` now both work, so one weapon item can be restricted to multiple races and multiple specific job lineages simultaneously instead of just one of each.
- Verified `npm run build` passes. Actual staff item entries (rarity/pricing) in `items.json` are still separate follow-up work (deferred â€” default/free gear takes priority).

---

### ðŸª„ Milestone 22: Default Weapon Sprite Now Sword/Axe/Staff-Aware [DEPLOYED]
- **Fix**: `resolveItemImage` in [gameStore.js](file:///c:/projects/focus-rpg/src/store/gameStore.js) now takes a third `playerJob` argument and branches on a `STAFF_JOBS` lineage list (Celestra Mage + Summoner, Bionex Psion) â€” caster jobs get the Bionex/Celestra staff sprite at their level (Lv.1 picks 1 of 2 variants, Lv.32/42/55 use the exact tier); every other job (including all of Arctron, which has no caster lineage) gets the Lv.1 sword (1 of 4 variants) or the Lv.32/42/55 axe. Previously every weapon-type item showed the sword sprite regardless of job.
- Updated all 9 call sites (`Cargo.jsx` Ã—3, `Inventory.jsx` Ã—3, `NpcModal.jsx` Ã—1 pair) to pass `player.job` alongside `player.race`.
- Verified with a direct logic replication of the shipped branch (all 7 test cases â€” caster Lv.1/32/55 â†’ staff, non-caster Lv.1/42 â†’ sword/axe, summoner â†’ staff) resolved to the correct existing asset files in `public/assets/weapons/`. `npm run build` passes.

---

### ðŸ�¹ Milestone 23: All-Faction Ranger Bow (Lv.1/32/42/55) [DEPLOYED]
- **Assets**: Processed a 4-panel reference sheet (light-blue Lv.55, dark-blue Lv.42, red Lv.32, green/gold Lv.1 â€” bottom-to-top increasing level, opposite ordering from the axe/staff sheets) with the same background-removal technique. Saved as `defallfactionslv1bow.png` / `defallfactionslv32bow.png` / `defallfactionslv42bow.png` / `defallfactionslv55bow.png` in `src/assets/weapons/` and `public/assets/weapons/`, ~480px max dimension.
- **Eligibility**: Usable by the Ranger/agility-ranged-attacker lineage across **all 3 factions** â€” added a `BOW_JOBS` list to `resolveItemImage` in [gameStore.js](file:///c:/projects/focus-rpg/src/store/gameStore.js) (Arctron: gunner/marksman/railgunner/annihilator, Bionex: marksman/revenant/deadeye/predator, Celestra: pathfinder/windrunner/shadow_hunter/stargazer). Ranger-lineage jobs now get the bow sprite at their level instead of sword/axe; caster lineage still takes priority for staff (the two lists are disjoint, no overlap).
- Verified via the same direct logic-replication method (gunner/marksman/railgunner/pathfinder/shadow_hunter â†’ bow at correct tier; casters still â†’ staff; warriors still â†’ sword/axe) and confirmed all 4 bow asset files exist. `npm run build` passes.

---

### ðŸ”« Milestone 24: Sci-Fi Gun for Arctron/Bionex Rangers (Lv.1/32/42/55) [DEPLOYED]
- **Assets**: Processed a 4-panel sci-fi rifle/pistol reference sheet (white/yellow assault rifle Lv.55, blue/white sniper rifle Lv.42, blue plasma rifle Lv.32, gold/blue pistol Lv.1 â€” bottom-to-top increasing level). Needed a stronger hole-fill pass this time (`min_hole_size` threshold on enclosed same-color components, not just border-connected ones) to correctly punch through trigger-guard gaps that the standard border-connected removal missed â€” first attempt at a low size threshold over-corrected and ate legitimate panel-line shading, tuned up to 200px minimum to fix.
- Saved as `defallfactionslv1gun.png` / `defallfactionslv32gun.png` / `defallfactionslv42gun.png` / `defallfactionslv55gun.png` in `src/assets/weapons/` and `public/assets/weapons/`, ~480px max dimension.
- **Eligibility split by race, not just job**: Same `BOW_JOBS` ranger-lineage list as Milestone 23, but `resolveItemImage` now also branches on `playerRace` â€” **Celestra** rangers (fantasy elf archers) keep the **bow**, **Arctron/Bionex** rangers (sci-fi factions) get the **gun** instead, at the same level tier. User's explicit choice via AskUserQuestion ("Beda per faction") over alternatives (replace bow entirely, or random variety).
- Verified via direct logic-replication (arctron/bionex ranger jobs â†’ gun at all 4 tiers, celestra ranger jobs â†’ bow at all 4 tiers) and confirmed all 4 gun asset files exist. `npm run build` passes.

---

### ðŸ”´ Milestone 25: Arctron-Exclusive Special Gun (Lv.32/42/55) [DEPLOYED]
- **Assets**: Processed a 3-panel sci-fi cannon/rifle reference sheet (red Lv.32, gold Lv.42, blue Lv.55 â€” top-to-bottom increasing level, same convention as axe/staff). Gold-tier design has an intentional open cage/lattice barrel â€” background shows through by design, not a rembg defect. Saved as `defarctronlv32special.png` / `defarctronlv42special.png` / `defarctronlv55special.png` in `src/assets/weapons/` and `public/assets/weapons/`, ~480px max dimension.
- **Eligibility**: Arctron-only, and unlike the Bionex/Celestra staff or the ranger bow/gun, this covers Arctron's *remaining* lineages â€” warrior (vanguard/juggernaut/dreadnought) and technician (architect/core_engineer/cybermancer). Arctron has no caster class, and its ranger (gunner/marksman/railgunner/annihilator) already gets the Milestone 24 gun, so this slots in as the Arctron-specific replacement for the generic all-faction axe at Lv.32/42/55 â€” Bionex/Celestra warrior/specialist classes are unaffected and still get the axe. No Lv.1 variant provided; Lv.1 Arctron still falls through to the generic sword.
- **`resolveItemImage`**: Added a `playerRace === 'arctron'` check ahead of the axe fallback (after the caster/ranger checks, so it never overrides staff or gun).
- Verified via direct logic-replication (arctron warrior/technician jobs at Lv.32/42/55 â†’ arctron special; arctron gunner still â†’ gun; arctron Lv.1 â†’ sword; bionex/celestra warrior still â†’ axe) and confirmed all 3 asset files exist. `npm run build` passes.

---

### ðŸ›¡ï¸� Milestone 26: Arctron Warrior Default Armor Set (Lv.1/32/42/55) [DEPLOYED]
- **Assets**: Processed 4 reference sheets (Lv.1 silver/gold, Lv.32 silver/blue, Lv.42 dark purple, Lv.55 red/gold), each a 5-panel composite (gloves, chest/shoulder "armor", helmet, boots, hip "pants" â€” no cape/mantle piece). 20 files total saved to `src/assets/armor/` and `public/assets/armor/` as `defarctronwarriorlv{1,32,42,55}{armor,helmet,gloves,boots,pants}.png`, ~480px max dimension.
- **Slot mapping** confirmed against the actual equipment slot ids in `gameStore.js`/`Inventory.jsx` (`armor`/`helmet`/`gloves`/`boots`/`pants` â€” `mantle` is a separate cape slot, not covered by this set).
- **Tooling improvement**: wrote a reusable `scratch/process_armor_set.py` pipeline (divider detection via row mean+std rather than row-min, so faint/low-contrast divider lines between panels are found reliably; background removal keeps enclosed same-color holes above a size threshold so real gaps like trigger guards/eye sockets punch through, while stripping only truly tiny stray-pixel noise so paired items like gloves/boots keep both pieces). Caught and fixed a divider-detection miss on the Lv.1 sheet (armorâ†”helmet boundary was extremely faint, ~20/255) that had blunted the helmet's fin tips by ~4px; the 3 later tiers (32/42/55) processed cleanly on the first pass with the improved pipeline.
- Not yet wired into `equipItem`/starter-gear/`resolveItemImage` â€” this milestone is asset-processing only, per explicit user instruction to hold off on the code integration until the assets are confirmed.

---

### ðŸ�—ï¸� Milestone 27: Armor-Set Infrastructure (Race/Job-Aware, Multi-Slot) [DEPLOYED]
- **Generic resolver**: Added `WARRIOR_JOBS`/`TECHNICIAN_JOBS` lineage lists, an `ARMOR_SET_LINEAGES` availability map (currently just `{ arctron: ['warrior'] }`), and `resolveArmorSetImage(slot, race, job, level)` in [gameStore.js](file:///c:/projects/focus-rpg/src/store/gameStore.js) â€” resolves the correct armor/helmet/gloves/boots/pants sprite by race+job-lineage+level tier, returning `null` (â†’ falls back to `item.image`) for any race/lineage combo without bespoke art yet. Designed so adding Bionex/Celestra warrior sets, or an Arctron technician set, later is just: add the asset files + add one entry to `ARMOR_SET_LINEAGES`.
- **Scoped via a new id namespace** (`*_armorset_*`, e.g. `helmet_armorset_arctron_lv32`) so the pre-existing 130 `arm_arctron_*` chest-armor items (all races, all levels, no job lock, static `item.image` URLs) are completely untouched â€” `resolveItemImage` only intercepts items whose id contains `_armorset_`.
- **`items.json`**: Added 20 new purchasable items (5 slots Ã— 4 tiers: Lv.1/32/42/55), rarity `C`, `race: "arctron"`, `job: [destroyer, vanguard, juggernaut, dreadnought]` (array â€” reuses the Milestone 21 multi-value equip-lock support). This fills a real content gap: helmet/gloves/boots/pants previously had **zero** generic/common items in the whole game (only named unique sets like Archon/Council/Legendary existed for those slots). Bonus stats are placeholder values scaled off the existing `arm_arctron_*_C` def-per-level curve (~9.6Ã—level) split across pieces â€” **not balance-reviewed, flagged for the user to tune**.
- **Bug fix in `buyFromNpc`**: the shop's random-item-pool filter only ever checked `item.job` for `type === 'weapon'` â€” armor/helmet/gloves/boots/pants items could never be job-restricted at the shop even though `equipItem` already enforced it after purchase. Generalized the filter to check race+job (both array-or-string) for every equipment type, so the Armor Master NPC now correctly only offers these Warrior-locked pieces to Warrior-lineage Arctron characters.
- **Verified end-to-end in-browser** (not just logic replication this time): logged in as an Arctron Vanguard (tier2 warrior), bought a helmet from the Armor Master NPC â€” correctly received `helmet_armorset_arctron_lv32`, confirmed the bag-slot thumbnail and the equip-detail popup both show the bespoke sprite (`/assets/armor/defarctronwarriorlv32helmet.png`), equipped it, and confirmed `player.equipment.helmet` updated correctly and the sprite renders in the actual equipment slot grid.
- `npm run build` passes. Starter-gear auto-equip at character creation (mirroring the shield pattern) was intentionally left out of this milestone's scope â€” not requested.

---

### ðŸ�¹ Milestone 28: Arctron Ranger Armor Set + Starter-Gear Auto-Equip [DEPLOYED]
- **Assets**: Processed 4 more reference sheets (Lv.1 white/purple, Lv.32 blue/silver/gold, Lv.42 white/orange, Lv.55 red/teal), same 5-piece structure as the Warrior set. Saved as `defarctronrangerlv{1,32,42,55}{armor,helmet,gloves,boots,pants}.png` (20 files) in `src/assets/armor/` and `public/assets/armor/`. All 4 sheets processed cleanly on the first pass with the `process_armor_set.py` pipeline from Milestone 26 â€” no divider-detection or truncation issues this round.
- **Wired the same way as the Warrior set**: added `'ranger'` to `ARMOR_SET_LINEAGES.arctron` (now `['warrior', 'ranger']`), extended `resolveArmorSetImage`'s lineage detection to check `BOW_JOBS` (already existed for weapon resolution) â†’ `'ranger'`. Added 20 matching `items.json` entries (`*_armorset_arctron_ranger_lv*`), `race: "arctron"`, `job: [gunner, marksman, railgunner, annihilator]`, same placeholder stat scaling as the Warrior set â€” **not balance-reviewed**.
- **Found and fixed a real UX gap** (user caught this after seeing a freshly-created character had zero gear equipped, "polos"): starter gear was previously only ever added to *inventory* (`verifyStarterShield`), never auto-*equipped*, and the new Milestone 26/27 armor sets had no starter-gear path at all â€” a brand new Arctron Warrior or Ranger looked completely bare in the Gears tab. Added `verifyStarterArmorSet(player)` in [gameStore.js](file:///c:/projects/focus-rpg/src/store/gameStore.js) (mirrors `verifyStarterShield`'s race/level gating, but directly populates `player.equipment` for all 5 slots instead of just adding to inventory) and call it from [CharacterCreate.jsx](file:///c:/projects/focus-rpg/src/components/CharacterCreate.jsx)'s confirm handler alongside the existing shield grant. Falls through safely (no-op) for any race/lineage without a bespoke set yet.
- Verified end-to-end in-browser: registered a fresh Arctron Ranger (Gunner) character, confirmed all 5 slots (`armor`/`helmet`/`gloves`/`boots`/`pants`) auto-populated in `player.equipment` with the correct Lv.1 ranger items immediately on creation, and confirmed the Gears tab visually shows the character fully geared instead of empty. `npm run build` passes.

---

### ðŸŽ¨ Milestone 29: Arctron Ranger Lv.1 Armor Set Recolor â€” Plain Steel [DEPLOYED]
- **Problem**: Lv.1 Ranger armor (white/silver with purple glowing orbs, gold accents, blue jets) looked too premium/mewah for a starter set â€” visually comparable to the Lv.32 set. The purple accent was also barely visible which made it look unintentional rather than designed.
- **Solution**: Rewrote all 5 Lv.1 ranger pieces (`armor`, `helmet`, `gloves`, `boots`, `pants`) using a numpy-vectorized HSV recolor script (`scratch/recolor_ranger_lv1.py`):
  - Purple/violet (hue 250â€“310Â°) â†’ near-gray cold steel (hue 210, saturation Ã—0.10)
  - Gold/yellow (hue 35â€“70Â°) â†’ dull steel gray (saturation Ã—0.08, brightness Ã—0.75)
  - Blue/cyan glow (hue 180â€“250Â°, includes jets and orbs) â†’ dim gray-blue (saturation Ã—0.18, brightness Ã—0.72)
  - All other colored pixels (sat >0.12): saturation Ã—0.28
- **Result**: Full set is now dark gunmetal steel with virtually no color accent â€” clearly "starter" tier. Tier progression contrast is now obvious: Lv.1 plain dark â†’ Lv.32 white+blue gem+gold trim â†’ Lv.42 orange/white â†’ Lv.55 red/teal.
- Updated in both `public/assets/armor/` and `src/assets/armor/` (10 files overwritten, 5 pieces Ã— 2 locations).

---

### ðŸ”‘ Milestone 30: Redesign Login Page (Auth.jsx) [DEPLOYED]
- **Visuals & Layout**: Redesigned `Auth.jsx` with a premium mecha cockpit-style interface, applying transparent glassmorphism (`backdrop-filter`) and slanted cutout corners (`clip-path`).
- **Effects**: Added radial gradient space-themed background and animated background drifting embers/particles.
- **Typography & Colors**: Used high contrast neon/accent colors to ensure readability. Ensured all font sizes are >= 13px.
- **Inputs**: Updated username/password inputs with custom glowing focus borders and a sleek password visibility eye toggle button.
- **Animations**: Injected keyframe animations into the component style, including the button energy sweep animation (`energySweep`) on hover/load.
- **Verification**: Local build passes successfully (`npm run build`).

---

### ðŸŽ¨ Milestone 31: Restore Arctron Ranger Lv.1 Armor Set to Silver [DEPLOYED]
- **Assets**: Executed `scratch/restore_ranger_lv1_silver.py` to restore the bright silver/white look of the Arctron Ranger Lv.1 armor set (`armor`, `helmet`, `gloves`, `boots`, `pants`), fixing the over-darkening issue from Milestone 29 while keeping the purple/gold accents desaturated.
- **Verification**: Verified that all 10 assets (5 items Ã— 2 directories) are updated and that `npm run build` succeeds locally.

---

### ðŸ¤– Milestone 32: Bionex M.E.U. Sprites Integration [DEPLOYED]
- **Assets**: Processed the user-uploaded mecha images (img-1, img-2, img-3) using `rembg` background removal and saved them as `meu_atlas.png`, `meu_goliath.png`, and `meu_colossus.png` in `src/assets/` and `public/assets/`.
- **Logic**: Updated `resolveItemImage` in `src/store/gameStore.js` to return the processed mecha sprite URLs for the Bionex M.E.U. Atlas (Lv.32), Goliath (Lv.42), and Colossus (Lv.55) items.
- **Verification**: Verified that the sprites compile correctly and that `npm run build` succeeds locally.

---

### ðŸ”§ Milestone 33: Arctron Technician Armor Sets Integration [DEPLOYED]
- **Assets**: Processed the user-uploaded composite images for Arctron Technician (lv1, lv32, lv42, lv55 sheets), cropping each into 5 separate components (armor, helmet, gloves, boots, pants) with background removal, saving 20 files total to `src/assets/armor/` and `public/assets/armor/` as `defarctrontechnicianlv{1,32,42,55}{armor,helmet,gloves,boots,pants}.png`.
- **Items**: Added 20 new purchasable items to `src/data/items.json` for the Technician set (`*_armorset_arctron_technician_lv*`), restricted to the Arctron Specialist/Technician job lineage (`["engineer", "architect", "core_engineer", "cybermancer"]`).
- **Logic**: Registered `'technician'` in `ARMOR_SET_LINEAGES.arctron` within `src/store/gameStore.js` to enable automatic mecha technician sprite resolution.
- **Verification**: Verified that the files build correctly and that `npm run build` succeeds locally.

---

### ðŸ›¡ï¸� Milestone 34: Matching Faction Equipment Level Tiers & Starter Weapon [DEPLOYED]
- **Database**: Migrated weapon and shield level requirement tiers in `src/data/items.json` to match the exact armor level tiers:
  - Level 30 -> Level 32 (ID modified from `_30_` to `_32_`, name updated to `Lv.32`)
  - Level 40 -> Level 42 (ID modified from `_40_` to `_42_`, name updated to `Lv.42`)
  - Level 50 -> Level 55 (ID modified from `_50_` to `_55_`, name updated to `Lv.55`)
  - Duplicate item templates resulting from the migration were resolved and cleaned.
- **Logic**: Updated `resolveItemImage` in `src/store/gameStore.js` to change the lvl check thresholds from `30` to `32` for weapon and shield assets.
- **Starter Gear**: Added a new `verifyStarterWeapon` function that equips new level 1 players with their faction-specific starter weapon (`Force Wand` for Celestra, `Beam Bow` for Bionex, `Flame Thrower`/`Greatsword` for Arctron depending on job) in their inventory bag, integrated into the character creation pipeline.
- **Verification**: Verified that the code and database changes compile correctly and that `npm run build` succeeds.

---

### âš¡ Milestone 35: Fix Hard Refresh Screen Flashing [DEPLOYED]
- **Bug**: Fixed a race condition where hard-refreshing the browser briefly flashed the Character Creator (with its default Arctron background and logo theme) for split seconds before the user's actual save data loaded from the cloud.
- **Logic**: Added a new `loadingSave` local state to `App.jsx` that remains `true` while the save file is loading. The root component renders the loading overlay until the save fetch finishes, blocking premature mounts of `CharacterCreate`.
- **Verification**: Verified that the project builds correctly and passes the local production build check.

---

### ðŸ›¡ï¸� Milestone 36: Bionex & Celestra Armor Sets Integration [DEPLOYED]
- **Assets**: Extracted 150 transparent `.png` icons for Bellato (Bionex) and Cora (Celestra) Warrior, Ranger, and Mage (Force) classes at levels `1`, `32`, `42`, `55`, and `66` (extracted from levels 13, 31, 41, 45, and 50 on `rflib.ru` respectively). Placed them in `src/assets/armor_bionex/`, `src/assets/armor_celestra/` and copied to matching public folders.
- **Stats**: Armor piece DEF values scraped from rflib.ru database and proportionally scaled (RFLIB ratios normalized to match Arctron baseline per tier). Each piece has per-class-per-tier stats rather than generic placeholder values.
- **Database**: Registered 150 new `_armorset_` items in `src/data/items.json` for Bionex and Celestra armor sets, matching the proper stats, emojis, class names, job arrays, level requirements, and asset image paths.
- **Logic**: Updated `resolveArmorSetImage` in `src/store/gameStore.js` to map Mage/Force (`STAFF_JOBS`) class lineage, updated Bionex/Celestra asset folder paths, and enabled level 66 tiering. Also updated `verifyStarterArmorSet` to auto-equip starting Mage armor pieces for Bionex and Celestra characters.
- **Verification**: Build passed. Deployed to VPS via `deploy.ps1`.

---

### âš”ï¸� Milestone 37: Race Unique Stat Advantages [DEPLOYED]
- **Dodge Rate**: Added race-specific dodge bonus in `gameStore.js` â€” Arctron: `5%`, Bionex: `+2% (7%)`, Celestra: `+5% (10%)`. Matches the ADR% advantage from original RF Online armor data.
- **CharacterCreate UI**: Expanded faction trait bars from 3 to 5 stats for all races, adding EVASION and FORCE bars. Arctron shows max ATK/DEF/HP but low Evasion and zero Force. Bionex shows balanced stats with mid Evasion and Force. Celestra shows high ATK/Evasion/Force but lower DEF/HP â€” accurately matching actual gameplay mechanics.
- **races.json**: Added `dodgeBonus` field to each race's bonuses block, updated `strengths` text to advertise the `+2%` / `+5%` Base Evasion (ADR) advantages for Bionex and Celestra respectively.
- **Verification**: Build passed. Deployed to VPS via `deploy.ps1`.


---

### ðŸ–¼ï¸� Milestone 38: Bionex & Celestra Armor Sprites Upscale + Background Removal [DEPLOYED]
- **Problem**: The 150 Bionex & Celestra armor sprites in `src/assets/armor_bionex/` and `src/assets/armor_celestra/` were raw scrape exports at 32Ã—32 pixels with solid backgrounds â€” unusable at game display sizes.
- **Pipeline** (`scratch/upscale_rembg_armor.py`): For each of 150 files:
  1. **BFS background removal at 32Ã—32** â€” flood fill from all 4 corners + edge midpoints (tolerance 35), seeds gather background color palette before filling. Pixel-art solid backgrounds removed cleanly.
  2. **Scale2x (EPX) Ã—2**: 32â†’64â†’128px â€” pixel-art-aware edge smoothing that preserves clean hard edges instead of blurring them.
  3. **PIL LANCZOS 128â†’320px** â€” smooth final upscale to match Arctron armor display size (~300â€“400px).
- **Output**: 75 Celestra + 75 Bionex files overwritten in-place (both `public/` and `src/` copies). Transparent PNGs, 320Ã—320.

---

### ðŸŽ¨ Milestone 39: AI Regeneration of Armor Sprites to Anime Realistic Art [DEPLOYED]
- **Issue**: The upscaled pixel art for Bionex and Celestra armor sets still looked too blocky and digital compared to the high-end painted style of Arctron gears.
- **Solution**: Initiated a phased approach to regenerate the armor sets using AI generation (Gemini) strictly adhering to an "Anime Realistic Art" style while maintaining the core shapes, color palettes, and identity of the original RF Online armor pieces.
- **Implementation**: 
  - Completed **Bionex Warrior Level 1 Set** (Helmet/Bandana, Chest Armor, Pants, Gloves, Boots).
  - Completed **Celestra Warrior Level 1 Set** (Helmet/Circlet, Chest Armor, Pants, Gloves, Boots).
  - Completed **Celestra Mage (Spiritualist) Level 1 Set** (Helmet/Circlet, Upper Robe, Lower Robe/Pants, Gloves, Boots).
### âš”ï¸� Milestone 40: Combat Math Overhaul (PvE, PvP, & Chip War) [DEPLOYED]
- **Issue**: The combat mechanics completely ignored weapon stats (`meleeAtk`, `rangedAtk`, `forceAtk`) and race bonuses like `Evasion` (Dodge Rate) and `Crit`. PvE Offline progression only used base `atk` upgrades, and PvP/Chip War used raw stats blindly, making all equipment and job choices meaningless in battle. Furthermore, `api/chip-war/attack` blindly trusted client's `attackPower` input.
- **Solution**: 
  - **PvE (`gameStore.js`)**: Updated `computeRewards` to call `get().getStats()` and calculate DPS using active weapon type attacks (`meleeAtk`/`rangedAtk`/`forceAtk`), Evasion, and Critical Rate.
  - **PvP (`server.js`)**: Updated `/api/pvp/battle` to calculate actual Evasion (Miss Chance) and Critical hits based on RNG, making PvP dynamic. 
  - **Chip War (`server.js`)**: Secured `/api/chip-war/attack` to calculate DPS on the server-side from `loadSave(s.username).stats`, preventing one-shot client injection exploits. Updated power rating math in `/api/pvp/war` to include evasion and crit scores.
- **Status**: Deployed to VPS alongside new AI Armor assets (Bionex Warrior Lv1, Celestra Warrior Lv1, Celestra Mage Lv1) overriding the 5-mod rule by explicit user request.

---

### ðŸŽ¨ Milestone 39b: Arctron Ranger Lv.1 Armor Set Restored to Silver [DEPLOYED]
- **Problem**: Previous recolor pass (Milestone 29) made the Lv.1 Ranger set too dark â€” full dark gunmetal, losing the white/silver base. User requested silver base with purple accent removed.
- **Fix** (`scratch/restore_ranger_lv1_silver.py`): Working from the dark files, HSV-targeted restore:
  - Blue-range pixels (hue 150â€“250Â°, the silver armor's cool-tone base): val Ã· 0.72 (reverse the prior darkening), saturation Ã—(0.08/0.18) â€” brings bright silver back
  - Near-achromatic dark pixels (sat < 0.08, val < 0.7): val Ã· 0.82 â€” restores shadow details
  - Purple-hued pixels (hue 250â€“310Â°): keep as light gray (val Ã—1.15 capped at 0.75, sat Ã—0.05) â€” stays desaturated/no-purple
  - Gold-hued pixels (hue 35â€“70Â°): keep as gray (val Ã—1.1 capped at 0.70, sat Ã—0.05)
- **Result**: White/silver mech base restored; purple orbs and gold accents remain suppressed as neutral gray. Set looks clearly Lv.1 "starter" without being dull. 5 files updated in `public/assets/armor/` and `src/assets/armor/`.

---

### ðŸ–¼ï¸� Milestone 40b: Bionex & Celestra Armor Sprites â€” waifu2x Upscale (Placeholder) [DEPLOYED]
- **Problem**: Previous Scale2x upscale pipeline (Milestone 38) produced visibly jagged/pixelated edges on the 32x32 source sprites. Classic AI upscalers (EDSR) produced worse results (blur artifacts, wrong for pixel art).
- **Solution**: Switched to **waifu2x-ncnn-vulkan** (nihui, v20220728) â€” a GPU-accelerated upscaler specifically designed for anime/game pixel art. Ran on Intel UHD GPU via Vulkan.
- **Pipeline** (`scratch/upscale_waifu2x.py`): Restore originals from git HEAD~1 â†’ BFS background removal at 32Ã—32 â†’ waifu2x 4x (32â†’128, denoise=0) â†’ LANCZOS 128â†’320. Both factions processed in ~7s each.
- **Status**: Kept as **placeholder** â€” user plans to regenerate sprites via a dedicated AI image generator ("Nano Banana Pro") for higher quality results matching Arctron's smooth render style. These waifu2x versions are an improvement over raw Scale2x in the meantime.
- **Files updated**: 150 files across `public/assets/armor_bionex/` and `public/assets/armor_celestra/` (src copies too).

---

### ðŸ”§ Milestone 41: verifyStarterArmorSet â€” Remove Level Guard + waifu2x Sprites Deploy [DEPLOYED]
- **Bug**: `verifyStarterArmorSet` had `player.level > 1` guard that prevented existing characters (created before Milestone 28) from receiving their faction starter armor set. Only brand-new level-1 characters got the set.
- **Fix**: Removed the `player.level > 1` check from `verifyStarterArmorSet` in `gameStore.js`. The `alreadyHasSet` guard (checks if any of the 5 armor slots already has an item) still prevents overwriting existing gear. Since `loadPlayer` already calls `verifyStarterArmorSet` on every save load, all existing bare characters will auto-receive their faction Lv.1 armor set on next login.
- **Also included**: waifu2x upscaled sprites for all 150 Bionex & Celestra armor pieces (Milestone 40b) â€” deployed together in this batch.

---

### ðŸ–¼ï¸� Milestone 42: Armor Slot Rendering Fix â€” Checkerboard Background Eliminated [DEPLOYED]
- **Bug**: Bionex & Celestra armor set items (IDs containing `_armorset_`) were rendered with `imageRendering: 'pixelated'` (CSS nearest-neighbor). These items are now 320Ã—320 waifu2x-upscaled PNGs (not pixel art), so nearest-neighbor downscaling from 320â†’~80px in the gear/inventory slots caused visible checkerboard/grid artifacts at transparent-to-opaque edges ("kotak2" as reported by user).
- **Fix 1**: Removed conditional `imageRendering: pixelated` for `_armorset_` items across `Inventory.jsx` (3 occurrences) and `Cargo.jsx` (2 occurrences) â€” all set to `'auto'` (bilinear smoothing).
- **Fix 2**: Ran `scratch/fill_armor_holes.py` â€” BFS flood from border to detect transparent pixels enclosed inside armor shapes (false holes from aggressive 32Ã—32 BFS background removal). Filled 10 files: `defcelestramagelv1armor/boots/gloves/helmet/pants`, `defcelestramagelv42helmet`, `defcelestrawarriorlv1gloves/helmet`, `defbionexrangerlv42boots`, `defbionexwarriorlv55boots` (19,726 hole pixels total restored).

---

### ðŸ“� Milestone 43: Mage Armor Files â€” Three-Way Slot Rename (All Tiers, Both Factions) [DEPLOYED]
- **Bug**: All celestra and bionex mage armor source files had their gloves/boots/pants PNG names swapped in a cycle: file named `gloves` contained boots art, file named `boots` contained pants art, file named `pants` contained gloves art. This made all three slots display wrong items in the gear tab.
- **Scope**: All 5 tiers (lv1/32/42/55/66) Ã— 2 factions (celestra + bionex) Ã— 2 directories (public/ + src/) = 20 tier-sets renamed.
- **Fix**: `scratch/fix_mage_naming.py` â€” three-way swap via temp file: `glovesâ†’temp, pantsâ†’gloves, bootsâ†’pants, tempâ†’boots`. The cycle `(gloves content=boots) â†’ (boots content=pants) â†’ (pants content=gloves)` is now corrected.
- **Note**: An earlier `fix_checker_bg.py` attempt accidentally damaged non-warrior-lv1 files by treating armor-colored border pixels as achromatic background. All damaged files were restored from git HEAD via `scratch/restore_armor_from_git.py`, which also re-applies the mage rename and re-fills interior holes.

---

### ðŸ–¼ï¸� Milestone 44: Bionex Warrior Lv.1 â€” Checker Background Removal [DEPLOYED]
- **Bug**: Bionex warrior Lv.1 armor set (5 pieces: armor/helmet/gloves/boots/pants) had a photoshop-style gray checkerboard pattern baked in as actual opaque pixels (not transparency). The original source art was saved from a render app with the checker pattern as a background placeholder. The waifu2x BFS at 32Ã—32 only caught one shade of gray (lighter squares, within tolerance 35) and left the darker checker squares as opaque, resulting in a visible "kotak2" background in the game.
- **Fix**: `scratch/fix_checker_bg.py` â€” dual-seed BFS: collects all achromatic (Râ‰ˆGâ‰ˆB within 20) border pixel colors, then floods inward removing any border-connected pixel matching any seed color. Removed 590kâ€“841k pixels per piece (5 large high-res render files, not the 32Ã—32 pixel-art pipeline). All 5 files are now fully transparent outside the armor shape.

---

### ðŸ”— Milestone 45: Armor Image URL Cache-Busting (`?v=2`) [DEPLOYED]
- **Root cause**: Milestone 43 renamed the CONTENT of armor PNG files (gloves.png now truly has gloves art, boots.png truly has boots art, etc.) but kept the same URLs. Browsers and PWA service workers had cached the old content under those URLs, so the rename was invisible until the user cleared cache.
- **Fix**: Added `?v=2` query parameter to all `resolveArmorSetImage` return values in `src/store/gameStore.js`. This changes the URL for every armor-set image, forcing all browsers/PWAs to fetch fresh content regardless of their cached version of the previous URL.
- **Applies to**: All bionex + celestra armor set pieces (`armor_bionex/`, `armor_celestra/`, and `armor/` fallback).

---

### ðŸŽ¨ Milestone 46: Celestra Ranger Lv.1 â€” High-Res Armor Set Replacement [DEPLOYED]
- **Source**: User supplied a high-quality reference sheet (`public/ref/Celestra/armor_celestra/ranger-lv1-armor.png`, 1080Ã—607) containing all 5 armor pieces composited on a black background â€” a major quality upgrade over the previous waifu2x-upscaled 32Ã—32-sourced placeholder art.
- **Pipeline**: Auto-detected the 5 piece bounding boxes via connected-component labeling (`scipy.ndimage.label`, brightness threshold), merged split sub-blobs (helmet and gloves each render as 2 disconnected pieces in the source sheet), then per-piece: BFS flood-fill background removal from image border (tolerance 45, 8-directional) to cleanly eliminate the black background and JPEG-compression speckle noise, square-padded, and LANCZOS-resized to the standard 320Ã—320.
- **Files replaced** (same filenames, both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`): `defcelestrarangerlv1armor.png`, `defcelestrarangerlv1gloves.png`, `defcelestrarangerlv1boots.png`, `defcelestrarangerlv1pants.png`.
- **Piece identification** (chest torso = armor, leg guards = pants, mechanical hand+gauntlet = gloves, leather combat boots = boots) â€” confirmed against the source composite layout.
- **Correction**: The "horned hood-shape" middle piece in the composite sheet was initially assumed to be the helmet, but the user provided a dedicated helmet reference (`public/ref/Celestra/armor_celestra/helmet-celes-ranger-lv1.png` â€” a crab-like techno helmet with a glowing blue crystal). `defcelestrarangerlv1helmet.png` was cropped/cleaned from that separate source instead, using the same BFS background-removal pipeline (tolerance 45, 8-directional flood from border), tight-cropped to content bounds, square-padded, and resized to 320Ã—320.

---

### âš”ï¸� Milestone 47: All-Faction Lv.1 Sword Sprites â€” Removed Dead Padding [DEPLOYED]
- **Bug**: `defallfactionslv1sword{1,2,3}.png` (the generic Lv.1 warrior-lineage weapon, used by all 3 factions incl. Bionex) had a stray 2px-wide vertical line artifact spanning the full image height at the extreme left edge (x=0), with the actual sword artwork crammed into the remaining ~35% of canvas width on the right. Since equipment slots render with `objectFit: contain`, the empty dead space scaled down the visible sword to a fraction of the slot size â€” reported by user as "gambar pedang cuilik" (tiny sword image).
- **Fix**: Connected-component analysis (`scipy.ndimage.label`) isolated the stray left-edge line (thin blob touching x=0, width â‰¤3px, height â‰¥70% of canvas) from the real sword-shape blobs, zeroed its alpha, then tight-cropped to the bounding box of the remaining content with 4px padding.
- **Result**: `sword1` 310Ã—58â†’125Ã—56, `sword2` 312Ã—71â†’133Ã—68, `sword3` 318Ã—55â†’129Ã—55 (roughly 2.5x more of the canvas is now sword instead of empty space). `sword4` was already tightly cropped (no change needed). Checked Lv.32/42/55 axe sprites for the same issue â€” all had healthy 87â€“91% fill ratios, no fix needed there.
- **Follow-up (same milestone)**: Even after the crop, the swords still rendered small in the square gear slot because `objectFit: contain` fits to the *limiting* dimension â€” a long shallow-diagonal blade (e.g. 125Ã—56, ~2.2:1 aspect) gets scaled down to fit slot width, leaving large empty top/bottom margins. Searched rotation angles 0â€“90Â° per sword to maximize bounding-box squareness (`min(w,h)/max(w,h)`), landing on 60â€“68Â° for all 4 variants (squareness 0.97â€“0.99, up from ~0.45â€“0.5 unrotated). Rotated each sword to a steeper near-vertical diagonal (blade tip up, hilt down) and re-cropped tightly: `sword1` â†’98Ã—101, `sword2`â†’109Ã—106, `sword3`â†’101Ã—102, `sword4`â†’104Ã—104. All 4 now nearly fill a square slot.

---

### ðŸ�¹ Milestone 48: Celestra Ranger Lv.1 â€” Empty Weapon Slot Fix [DEPLOYED]
- **Bug**: `verifyStarterWeapon` (`gameStore.js`) only ever pushed the granted starter weapon into `player.inventory` â€” it never wrote to `player.equipment.weapon`. Every race/job got a weapon added to their bag, but nobody's Gears tab weapon slot was auto-populated, unlike `verifyStarterArmorSet` (Milestone 41) which equips directly. Reported by user as "celestra ranger lv1 weapon kosong" (empty weapon slot) â€” same class of bug as M41, just never caught for weapons since most players equip manually from the bag without noticing.
- **Fix**: Rewrote `verifyStarterWeapon` to equip directly into `player.equipment.weapon` (mirroring the M41 armor-set pattern), and removed the same stale `player.level > 1` guard so existing characters get fixed retroactively on next load. If an old-style grant had already left an unequipped weapon sitting in the bag, that existing item is equipped instead of minting a duplicate.
- **Related data bug found + fixed**: While tracing this, found `wep_job_mystic_archer_D` (the celestra ranger starter weapon, through all 10 rarity tiers `_D` to `_UR`) was job-locked to `"mystic_archer"` â€” a job id that doesn't exist anywhere in `jobs.json`. The actual celestra ranger lineage ids are `pathfinder`/`windrunner`/`shadow_hunter`/`stargazer` (tier1â€“4). This wouldn't have blocked the initial auto-equip (which bypasses `equipItem`'s validation), but would have permanently blocked *re-equipping* the weapon after any unequip, since `equipItem` checks `item.job` against `player.job` and rejects mismatches. Updated all 10 `wep_job_mystic_archer_*` items' `job` field from the string `"mystic_archer"` to the array `["pathfinder", "windrunner", "shadow_hunter", "stargazer"]` in `items.json`, using a targeted line-replace (not a full JSON re-serialize, which would've reformatted the entire 24k-line file and escaped-unicode emoji back to literal characters).
- **Scoped out**: Discovered the broader `wep_job_*` item family (~280 items across all 3 factions) largely uses an entirely different, older job-naming scheme (`cadet`, `iron_trooper`, `bionex_warrior`, `acolyte`, etc.) unrelated to `jobs.json`'s current ids â€” this looks like a legacy/vestigial itemization system. Flagged separately as a background task rather than fixed inline, since auditing and remapping ~280 items across 3 factions is a much larger, separate effort from this specific bug report.

---

### ðŸ–¼ï¸� Milestone 49: Weapon & Shield Sprite Normalization + Cache-Bust [DEPLOYED]
- **Bug 1 (stale cache)**: User hard-refreshed and still saw the old, dead-space-heavy Bionex Lv.1 sword after M47's rotation/crop fix deployed â€” because M47 kept the same filenames, browsers/PWAs kept serving the cached pre-fix bytes (identical root cause to M45's armor cache issue, just not yet applied to weapon/shield URLs).
- **Fix 1**: Added `?v=2` cache-busting query param to every weapon and shield URL returned by `resolveItemImage` in `gameStore.js` (all sword/axe/bow/gun/staff/special tiers, and all bionex/arctron/celestra shield tiers).
- **Bug 2 (inconsistent framing)**: User also flagged that weapon/shield icons look visually smaller/inconsistent next to the armor-set icons â€” auditing actual canvas sizes confirmed wild inconsistency: weapons ranged from tiny 98Ã—101 (our just-fixed swords) up to 480Ã—466 (staffs), and shields ranged from a barely-there 56Ã—85 (`lv42bionexshielddef.png`, `lv42celesshielddef.png`) up to 682Ã—333 (`lv42arctronshielddef.png`) â€” meaning fill-ratio and aspect ratio varied wildly across items even though all render through the same `objectFit: contain` square slots.
- **Fix 2**: Normalized all 40 weapon + shield source files (`public/assets/weapons/`, `public/assets/{bionex,arctron,celestra}/shields/`, and their `src/assets/` mirrors) with one pipeline: tight-crop to the non-transparent content bounding box, pad to a square canvas (6% margin), LANCZOS-resize to a standard 320Ã—320 â€” matching the armor-set convention established in Milestones 40/46. All weapon and shield icons now occupy a consistent proportion of their gear slot.

---

### ðŸ�¹ Milestone 50: Bow/Gun Rotation Fix + Celestra Ranger Helmet Rescale [DEPLOYED]
- **Bug 1**: After M49's normalization, the bow/gun weapon sprites (`defallfactionslv{1,32,42,55}bow.png`, `defallfactionslv{1,32,42,55}gun.png`) still rendered tiny in the gear slot â€” M49's tight-crop-and-square-pad preserved each sprite's *original* aspect ratio, and bows/guns are drawn as long shallow diagonals (squareness 0.32â€“0.55, i.e. width 2â€“3Ã— the height), so padding to a square canvas left huge empty top/bottom margins, same root cause M47 already fixed for swords.
- **Fix 1**: Applied the same rotation-search technique from M47 to all 8 bow/gun tiers â€” searched rotation angles (both directions, 0â€“90Â°) to maximize bounding-box squareness, landing on 42â€“66Â° per variant (squareness now 0.98â€“1.0, up from 0.32â€“0.55). Re-cropped and resized to 320Ã—320 after rotating.
- **Bug 2**: User flagged the new Celestra Ranger Lv.1 helmet (Milestone 46) looked oversized/zoomed-in compared to its 4 sibling pieces (armor/gloves/boots/pants) in the gear grid. Measured fill ratios confirmed it: helmet was 0.88 (bounding-box area Ã· canvas area) vs. 0.62â€“0.75 for the other 4 pieces â€” it had noticeably less padding around the content than its siblings.
- **Fix 2**: Re-cropped `defcelestrarangerlv1helmet.png` from the same source reference with a larger 9% margin (up from ~3%), bringing its fill ratio down to ~0.67 â€” now visually consistent with its sibling pieces.

---

### ðŸŽ¨ Milestone 51: Bionex Warrior Lv.32 Armor Set Regeneration [DEPLOYED]
- **Assets**: Regenerated all 5 pieces of the Bionex Warrior Lv.32 armor set (`armor`, `helmet`, `gloves`, `pants`, `boots`) using image generation with a badass mecha aesthetic and champagne-gold glowing energy lines to match the style of the Bionex Warrior Lv.1 set.
- **Post-processing**: Created and ran `scratch/process_generated_set.py` to automatically flood-fill the white background (vectorized component labeling), crop tightly, pad to square, and scale to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` compiles successfully.

---

### ðŸŽ¨ Milestone 52: Bionex Warrior Lv.42 Armor Set Regeneration [DEPLOYED]
- **Assets**: Regenerated all 5 pieces of the Bionex Warrior Lv.42 armor set (`armor`, `helmet`, `gloves`, `pants`, `boots`) using image generation inspired by the premium Final Fantasy VII Remake sci-fi mecha style (brushed steel, heavy plating, carbon fiber textures, and glowing champagne-gold energy lines).
- **Post-processing**: Ran the optimized vectorized background-removal and cropping pipeline in `scratch/process_generated_set.py` to produce transparent, square-padded 320x320 PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that the client production build succeeds.

---

### ðŸŽ¨ Milestone 53: Bionex Warrior Lv.55 Armor Set Regeneration [DEPLOYED]
- **Assets**: Regenerated all 5 pieces of the Bionex Warrior Lv.55 armor set (`armor`, `helmet`, `gloves`, `pants`, `boots`) using image generation with a hyperrealistic anime mecha style, including heavy metallic panels, defined outlines to pop out, and glowing champagne-gold pathways.
- **Post-processing**: Ran the vectorized background-removal script in `scratch/process_generated_set.py` to produce transparent 320x320 PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` compiles successfully.

---

### ðŸŽ¨ Milestone 54: Bionex Warrior Lv.66 Armor Set Regeneration (Partial) [DEPLOYED]
- **Assets**: Successfully regenerated 2 of the 5 pieces of the ultimate endgame Bionex Warrior Lv.66 set (`armor`, `helmet`) with a majestic, heavy mecha look (including thruster highlights and glowing champagne-gold lines) before image generation API quota limits were reached. The remaining 3 pieces (`gloves`, `pants`, `boots`) are pending reset.
- **Post-processing**: Ran the vectorized background-removal script to output these 2 pieces as clean, transparent 320x320 PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Cache-Busting**: Updated the cache version parameter inside `resolveArmorSetImage` in `src/store/gameStore.js` from `?v=4` to `?v=5` to force client browsers to refresh and load the new assets.
- **Verification**: Verified that the client production build succeeds.

---

### ðŸ› ï¸� Milestone 55: Array-Aware Gear Requirement Validation in Cargo and Inventory [DEPLOYED]
- **Bugs**: 
  1. In `Inventory.jsx`, `getCompatibleItems` did string comparison `item.job === player.job` and `item.race === player.race`, filtering out all mecha armor sets and weapons where jobs/races are defined as arrays (such as all high-tier Bionex and Celestra sets in `items.json`), making them invisible in the Smart Equip Picker.
  2. In `Cargo.jsx`, clicking a mecha set item that has job or race as arrays caused a Javascript runtime crash when rendering `.toUpperCase()` on an array. The requirement checking code also performed direct string comparison, which incorrectly disabled equipping/using those items.
  3. In `gameStore.js`, the combat loot generator `pickItem` did string checks for race and job requirements, preventing job-restricted weapons from dropping in combat.
- **Fixes**: 
  1. Updated `getCompatibleItems` in [Inventory.jsx](file:///c:/projects/focus-rpg/src/screens/Inventory.jsx#L69-L80) to be array-aware using `.includes` for both race and job validations.
  2. Refactored the selected item modal in [Cargo.jsx](file:///c:/projects/focus-rpg/src/screens/Cargo.jsx#L464-L565) to compute array-safe validations, display multiple jobs/races formatted as slash-separated strings, and prevent crashes.
  3. Rewrote `pickItem` in [gameStore.js](file:///c:/projects/focus-rpg/src/store/gameStore.js#L2285-L2298) to support array-aware validations.
- **Verification**: Verified that the production client builds successfully with zero errors.

---

### ðŸ› ï¸� Milestone 56: Bionex Specialist & Starter Job Armor-Set Alignment [DEPLOYED]
- **Bugs**:
  1. **Bionex Specialist Empty Armor**: Bionex Specialist (Technician lineage: `engineer`/`mechanist`/`techmaster`/`overseer`) had no bespoke mecha armor set files. Character creation auto-equip checks failed for them, starting Bionex Specialists with completely bare gear slots.
  2. **Starter Job Weapon Lock**: Arctron Ranger and Bionex Specialist/Caster starter weapons in `items.json` (`wep_job_gunner_*`, `wep_job_bionex_specialist_*`, `wep_job_bionex_spiritualist_*`) were locked to legacy job string IDs that don't match active IDs in `jobs.json` or were restricted only to the level 1 job name, preventing players from equipping them at higher tiers or after unequipping.
- **Fixes**:
  1. **Ranger Set Redirection**: Updated `resolveArmorSetImage` and `verifyStarterArmorSet` in `src/store/gameStore.js` to redirect Bionex `technician` lineage to Bionex `ranger` assets/items. Bionex Specialists now wear and render the sleek Bionex Ranger mecha set.
  2. **Database Alignment**: Ran `scratch/patch_bionex_specialist.py` to update `src/data/items.json`:
     - Updated all 25 Bionex Ranger mecha armor set pieces to include Bionex Specialist jobs (`"engineer"`, `"mechanist"`, `"techmaster"`, `"overseer"`) in their allowed jobs array.
     - Remapped all 10 tiers of `wep_job_bionex_specialist_*` to Specialist job lineage array.
     - Remapped all 10 tiers of `wep_job_bionex_spiritualist_*` to Caster job lineage array.
     - Remapped all 10 tiers of `wep_job_gunner_*` to Arctron Ranger job lineage array.
- **Verification**: Verified that the client production build compiles successfully.

---

### ðŸ› ï¸� Milestone 153: Bionex Ranger to Bionex Marksman Rename & Asset Alignment [DEPLOYED]
- **Requirement**: The user noted that Bionex's ranged/agility class is named `Marksman` (matching `marksman` starting job in `jobs.json`) rather than `Ranger` (which is Celestra's and Arctron's ranged class name).
- **Asset Renames**:
  - Renamed 50 mecha armor set `.png` files (25 in `public/assets/armor_bionex/` and 25 in `src/assets/armor_bionex/`) from `defbionexrangerlv*.png` to `defbionexmarksmanlv*.png`.
  - Renamed Bionex pilot character sprites `bionex_ranger_female.png` and `bionex_ranger_male.png` to `bionex_marksman_female.png` and `bionex_marksman_male.png`.
- **Database & Code Updates**:
  - Ran `scratch/rename_bionex_ranger.py` to automate remapping IDs from `bionex_ranger`/`ranger` to `bionex_marksman`/`marksman` in `items.json`, `jobWeapons.json`, `PilotSprites.jsx`, `TransparentSprite.jsx`, `Unit.jsx`, `Main.jsx`, and backup files.
  - Updated `ARMOR_SET_LINEAGES` in `src/store/gameStore.js` to refer to `marksman` instead of `ranger` for the Bionex race.
  - Refactored `resolveArmorSetImage` and `verifyStarterArmorSet` in `src/store/gameStore.js` to map Bionex Specialist/Marksman to `marksman` mecha set assets and item IDs.
- **Verification**: Verified that the production client builds successfully with zero errors.

---

### ðŸ”� Milestone 154: Bionex Rangerâ†’Marksman Rename Verification Pass [DEPLOYED]
- **Context**: User asked to double-check that Milestone 153's rename was complete across the entire platform, including scripts and asset filenames â€” not just the main code paths.
- **Audit**: Searched all of `src/`, `public/`, and `server.js` for any remaining `bionex_ranger`/`bionex-ranger`/`bionexranger` text or filenames.
- **Found 2 residual items** M57 missed:
  1. `src/components/TransparentSprite.jsx` â€” an internal variable was still named `isBionexRanger` even though its check already correctly read `src.includes('bionex_marksman')`. Cosmetic only (didn't affect behavior), renamed to `isBionexMarksman` for consistency.
  2. `src/assets/bionex_ranger.png` â€” an orphaned, unreferenced duplicate portrait file (superseded by the `bionex_ranger_female.png`/`bionex_ranger_male.png` â†’ `bionex_marksman_*` split done in M57). Confirmed zero references anywhere in `src/`, then deleted via `git rm`.
- **Verification**: Confirmed zero remaining `bionex_ranger`/`bionex-ranger` matches anywhere in `src/`, `public/`, or `server.js` (excluding stale Android Gradle build-output artifacts under `android/app/build/` and `android/app/src/main/assets/`, which regenerate on next native build sync and aren't hand-maintained source). `npm run build` passes.

---

### ðŸ›¡ï¸� Milestone 155: Shield Sprites â€” Ruler-Line Removal + Fit-to-Frame Fix (All 3 Factions) [DEPLOYED]
- **Bug**: User reported shields across all factions still rendered tiny in the Cargo/Inventory gear slots even after M49's 320Ã—320 normalization pass. Root cause: several shield source images (`lv1/lv32/lv55` Bionex & Celestra, `lv10` Arctron) contained a leftover 1â€“4px-thick, near-full-canvas-width straight line artifact â€” almost certainly a stray reference/ruler guide left over from the original asset-extraction tool â€” that got included in the tight-crop bounding box, making the actual shield content occupy only 15â€“19% of the padded square (squareness as low as 0.18). One file (`lv42arctronshielddef.png`) had the line *fused directly onto* the shield's main silhouette (touching pixels, same connected component), so it couldn't be isolated by simple connected-component removal.
- **Fix**: Rebuilt the shield pipeline from the clean git HEAD (post-M49) source for all 14 shield files (3 factions Ã— ~4â€“5 tiers): applied morphological opening (5Ã—5 structuring element â€” erode then dilate) to strip any line/stroke thinner than 5px while preserving solid shield silhouettes, even when fused to the main shape; dropped any surviving fragment under 15% of the largest remaining blob's size (stray watermark/badge specks); then ran the same rotation-search-to-maximize-squareness technique from M47/M50, tight-crop, 10% pad, LANCZOS resize to 320Ã—320.
- **Result**: Squareness now 0.94â€“1.0 across all 14 files (up from as low as 0.18). All shields now occupy a consistent, prominent proportion of their gear slot, matching armor/weapon icon scale.
- **Trade-off noted**: The 5px opening kernel that reliably strips the ruler-line also nibbles at a few very fine (<5px) decorative highlight strokes on some ornate shield designs, leaving faint speckle/pepper-noise texture on 2â€“3 files (e.g. `lv1bionexshielddefault.png`, `lv42celesshielddef.png`). Still clearly readable; considered an acceptable trade-off versus the much larger "shield looks tiny" complaint. Flagged here in case a future higher-fidelity re-pass is wanted.

---

### ðŸŽ¨ Milestone 60: Bionex Marksman Tier Assets Regeneration (Lv.55 Set & Lv.42 Pants) [DEPLOYED]
- **Assets**: Regenerated 5 pieces of Bionex Marksman mecha armor set: Level 55 helmet, armor, boots, and gloves, alongside the Level 42 pants. Hand-detailed to match the premium 2.5D anime style of the Bionex Warrior Level 1 set with smooth, clean outlines, carbon-fiber armor paneling, and neon cyan/blue glowing lines.
- **Post-processing**: Created and ran `scratch/process_marksman_gears.py` utilizing `rembg` background removal, tight cropping to bounding box, padding to a square canvas with a 10% safety margin to ensure no clipping, and LANCZOS-resizing to exactly 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified the processed images are transparent, centered, and correctly sized, and that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 61: Bionex Mage Tier Assets Regeneration (Lv.55 Set) [DEPLOYED]
- **Assets**: Regenerated all 5 pieces of the Bionex Mage mecha armor set (Level 55 helmet, armor, pants, boots, and gloves) using the `/regenerate-2.5D-anime-realistic` custom skill. The gear set is customized for a caster/psion archetype with gold/bronze mecha casing, dark grey plating, and glowing energy channels, matching the premium 2.5D anime style.
- **Post-processing**: Ran the script `process_gears.py` located inside the skill's `scripts/` directory, which strips backgrounds using `rembg`, crops to content boundaries, centers and pads to square canvas (10% padding), and resizes to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified the processed images are transparent, centered, and correctly sized, and that `npm run build` succeeds locally.

---

### ðŸ› ï¸� Milestone 62: Bionex Mage to Bionex Psion Rename and Alignment [DEPLOYED]
- **Requirement**: Rename all occurrences of "Bionex Mage" or "bionex_mage" to "Bionex Psion" or "bionex_psion" to align with the official starting job name `psion` in `jobs.json`.
- **Asset Renames**: Renamed 50 mecha armor set `.png` files (25 in `public/assets/armor_bionex/` and 25 in `src/assets/armor_bionex/`) from `defbionexmagelv*.png` to `defbionexpsionlv*.png`.
- **Database & Code Updates**:
  - Ran `scratch/rename_bionex_mage.py` to automate remapping IDs and names from `bionex_mage` to `bionex_psion` and asset paths from `defbionexmagelv` to `defbionexpsionlv` inside `items.json`.
  - Updated `ARMOR_SET_LINEAGES` and `resolveArmorSetImage` in `src/store/gameStore.js` to map Bionex Mage to the `psion` lineage group.
  - Refactored `CLASS_NAMES` in `src/screens/Unit.jsx`, `src/screens/Unit_orig.jsx`, and `src/screens/Main.jsx` to output `Psion` instead of `Mage` for the Bionex race.
  - Updated the newly created skill description (`SKILL.md`) and the generated artifact walkthrough (`walkthrough.md`) to use Bionex Psion nomenclature.
- **Verification**: Verified that the production client builds successfully with zero errors.

---

### ðŸŽ¨ Milestone 63: Bionex Marksman Tier Assets Regeneration (Lv.66 Set & Lv.55 Pants) [DEPLOYED]
- **Assets**: Regenerated 6 pieces of Bionex Marksman mecha armor set: Level 66 set (helmet, armor, boots, gloves, pants) and Level 55 pants. Hand-detailed to match the ultimate endgame mecha aesthetic with sleek carbon fiber panels, detailed energy tubes, and neon cyan/blue glowing lines.
- **Post-processing**: Ran the script `process_gears.py` located inside the skill's `scripts/` directory, which strips backgrounds using `rembg`, crops to content boundaries, centers and pads to square canvas (10% padding), and resizes to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified the processed images are transparent, centered, and correctly sized, and that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 64: Bionex Marksman Tier Assets Regeneration (Lv.42 Partial Set) [DEPLOYED]
- **Assets**: Regenerated 2 of the 5 pieces of the Bionex Marksman Level 42 mecha armor set (`helmet`, `armor`) using the `/regenerate-2.5D-anime-realistic` custom skill to match the style of the Bionex Warrior Level 1 set with smooth edges, carbon fiber casing, and glowing neon blue/cyan lines. The remaining 2 pieces (`boots`, `gloves`) are pending reset of the image generation API quota. Note that the `pants` piece was already regenerated in Milestone 60.
- **Post-processing**: Ran the script `process_gears.py` located inside the skill's `scripts/` directory, which strips backgrounds using `rembg`, crops to content boundaries, centers and pads to square canvas (10% padding), and resizes to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified the processed images are transparent, centered, and correctly sized, and that `npm run build` succeeds locally.

---

### ðŸ› ï¸� Milestone 65: Bionex & Arctron Level 1 Job / Path Alignment [DEPLOYED]
- **Requirement**: Align Level 1 job IDs and display names with their respective job paths across Arctron and Bionex.
- **Bionex Alignments**:
  - Aligned display names for Bionex Warrior path to "Guardian" (using existing ID `guardian`) and Bionex Specialist path to "Engineer" (using existing ID `engineer`).
  - Renamed 50 mecha gear PNG assets from `defbionexwarriorlv*` to `defbionexguardianlv*` and pilot sprites from `bionex_warrior_*` to `bionex_guardian_*`.
  - Updated all JSON databases (`items.json` and `jobWeapons.json`) to refer to `bionex_guardian` and `bionex_engineer` instead of `bionex_warrior` and `bionex_specialist`.
  - Refactored `gameStore.js`, `TransparentSprite.jsx`, `PilotSprites.jsx`, `Unit.jsx`, `Main.jsx`, and `CharacterCreate.jsx` to map Bionex jobs and display names to Guardian and Engineer.
- **Arctron Renames**:
  - Renamed Level 1 job IDs in `jobs.json` to match path names: `destroyer` âž” `warrior` (Warrior), `gunner` âž” `ranger` (Ranger), and `engineer` âž” `technician` (Technician).
  - Modified `items.json` and `jobWeapons.json` to update job restrictions for Arctron items from old IDs to new ones, correctly distinguishing Arctron's `engineer` âž” `technician` while keeping Bionex's `engineer` intact.
  - Refactored all source code files to query new Arctron Level 1 IDs and updated UI display labels (Specialist âž” Technician).
- **Verification**: Verified that the production client builds successfully with zero errors.

---

### ðŸŽ¨ Milestone 66: Bionex Psion Tier Assets Regeneration (Lv.1 Set) [DEPLOYED]
- **Assets**: Regenerated the full 5 pieces of the Bionex Psion Level 1 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill to match the golden/bronze cybernetic mecha theme with glowing neon-blue psionic energy lines.
- **Post-processing**: Ran the script `process_gears.py` to remove background via `rembg`, crop, center/pad to square, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 67: Bionex Psion Tier Assets Regeneration (Lv.32 & Lv.42 Sets) [DEPLOYED]
- **Assets**: Regenerated 10 mecha armor pieces (Bionex Psion Level 32 and Level 42 sets: `helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill to fit the golden/bronze cybernetic mecha theme with glowing neon-blue psionic energy lines.
- **Post-processing**: Ran the script `process_gears.py` to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 68: Bionex Marksman Tier Assets Regeneration (Lv.42 Remaining Pieces) [DEPLOYED]
- **Assets**: Regenerated 2 remaining pieces of Bionex Marksman Level 42 set (`boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill to match the mecha ranger style with dark steel plating and blue/cyan glowing panels. (Psion Level 66 set remains queued due to image generator quota limits).
- **Post-processing**: Ran the script `process_gears.py` to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 69: Bionex Psion Tier Assets Regeneration (Lv.66 Set) [DEPLOYED]
- **Assets**: Regenerated the full 5 pieces of the Bionex Psion Level 66 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill to fit the golden/bronze cybernetic mecha theme with glowing neon-blue psionic energy lines.
- **Post-processing**: Ran the script `process_gears.py` to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 70: Bionex Marksman & Guardian Tier Assets Regeneration [DEPLOYED]
- **Assets**: Regenerated 7 mecha armor pieces using the `/regenerate-2.5D-anime-realistic` custom skill:
  - Bionex Guardian Level 66 set (`boots`, `gloves`, `helmet`, `pants`) - 4 pieces matching the heavy carbon fiber and neon-cyan themed mecha design.
  - Bionex Marksman Level 1 set (`armor`, `boots`, `gloves`) - 3 pieces matching the mecha ranger style.
- **Post-processing**: Ran the script `process_gears.py` to strip backgrounds, crop, center, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 71: Bionex Guardian Tier Assets Regeneration (Lv.55 Armor) [DEPLOYED]
- **Assets**: Regenerated Bionex Guardian Level 55 Chest Armor (`armor`) using the `/regenerate-2.5D-anime-realistic` custom skill to fit the heavy carbon fiber and neon-cyan themed mecha design.
- **Post-processing**: Ran the script `process_gears.py` to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 72: Celestra Mage & Ranger Tier Assets Regeneration (Lv.32 Sets) [DEPLOYED]
- **Assets**: Regenerated 10 mecha armor pieces using the `/regenerate-2.5D-anime-realistic` custom skill:
  - Celestra Mage Level 32 set (`helmet`, `armor`, `pants`, `boots`, `gloves`) - 5 pieces matching the white/gold elven wizard robe design with glowing purple runes.
  - Celestra Ranger Level 32 set (`helmet`, `armor`, `pants`, `boots`, `gloves`) - 5 pieces matching the green/emerald organic mecha design with gold leaf trims and wind-cyan lines. (Gloves generated via OpenRouter fallback due to rate limits).
- **Post-processing**: Ran the script `process_gears.py` to remove backgrounds, crop, center, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 73: Celestra Ranger Tier Assets Regeneration (Lv.42 Set) [DEPLOYED]
- **Assets**: Regenerated the full 5 pieces of the Celestra Ranger Level 42 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill. All pieces match the ivory white and blue organic plating design with gold leaf trims and glowing wind-cyan/blue energy lines. (Generated via OpenRouter fallback).
- **Post-processing**: Ran the script `process_gears.py` followed by low-alpha cleaning (setting Alpha < 15 to 0) to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 74: Celestra Warrior Tier Assets Regeneration (Lv.1 Set) [DEPLOYED]
- **Assets**: Regenerated the full 5 pieces of the Celestra Warrior Level 1 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill:
  - Helmet: Redesigned as a Rust Cordovan Circlet (elegant silver/gold headband with glowing cyan/blue energy feather-wings on the sides).
  - Armor, Pants, Boots, Gloves: Designed as starter-tier gear featuring simple white and brown modern leather panels, with a clean and plain futuristic design (no complex mecha or gold plating).
  - (Generated via OpenRouter fallback).
- **Post-processing**: Ran the script `process_gears.py` followed by low-alpha cleaning (setting Alpha < 15 to 0) to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸ’� Milestone 75: Arctron Ring Database Entries (Lore/Guide Only, No Loot Wiring Yet) [DEPLOYED]
- **Source**: User supplied a 5-ring reference sheet (`public/ref/Arctron/arctron-rings.png`, 1024Ã—1536) inspired by rflib.ru's Accretia accessory database. Real rflib data for "Ring" is mostly elemental Bracelet items plus one 3-job-variant "Daidalos Ring" set (Launcher/Ranger/Warrior, ~25% ATK/DEF/Dodge) â€” no 5-tier ring set exists in the source data, so stats were improvised per explicit user direction, loosely inspired by Daidalos Ring's ATK%/DEF%/Dodge bonus shape.
- **Scope explicitly limited by user**: drop source (which enemy/quest grants these) is undecided â€” these are database/lore entries only for now, NOT wired into `pickItem`'s combat loot table and NOT added to `items.json` as equippable items. Purely for the in-game "ðŸ“– Database & Guides" library screen.
- **Image pipeline**: Reference sheet had a baked-in flat gray checkerboard (not real transparency, same failure mode as M44/M59's shield/armor issues) â€” used `rembg` (AI segmentation, confirmed installed this session) instead of manual BFS/threshold removal, which cleanly separated all 5 rings in one pass. Rings touched/overlapped vertically with no true empty-row gap, so used a smoothed per-row alpha-density profile (`scipy.signal.argrelextrema`) to locate the 4 local-minimum boundary rows (y=328, 638, 932, 1210) and split there. Each ring then tight-cropped, square-padded (8% margin), and LANCZOS-resized to 320Ã—320 â€” matching the armor/weapon/shield convention established in M40/46/49/59.
- **Files**: 5 new PNGs at `public/assets/arctron/rings/rng_arc_{0-4}.png` (+ `src/assets/` mirror): `rng_arc_0` (Common, red ruby), `rng_arc_1` (Uncommon, blue tech triangle), `rng_arc_2` (Rare, teal/cyan organic-tech), `rng_arc_3` (Epic, dark red rectangular gem), `rng_arc_4` (Legendary, gold horned dual-gem).
- **Data**: Added a `rings` array to `src/data/gears/arctron.json` (5 entries: id/name/grade/image/stat fields â€” Ember Core Ring +8 ATK, Voidsteel Ring +12 ATK/+6 DEF, Cryo Matrix Ring +15 ATK/+8 Dodge, Bloodforge Ring +20 ATK/+10 DEF, Draconis Talon Ring +28 ATK/+15 DEF/+12 Dodge), matching the flat-integer-stat convention already used by this file's `warrior`/`ranger`/`technician` weapon arrays (not the `item.bonus` object shape used in `items.json`, since this file is display-only, disconnected from equippable items).
- **UI**: Added a new "ðŸ’� Rings" card to `LibraryModal.jsx`'s Arctron equipment tab, rendering each ring's thumbnail image + grade/name + stat line, with a "[Drop source: belum ditentukan]" placeholder note per the scoped-out drop wiring.
- **Verification**: `npm run build` passes. (Also reinstalled `node_modules`, deleted earlier this session during a disk-cleanup pass, before building.)

---

### ðŸ’� Milestone 76: Celestra & Bionex Ring Database Entries (Lore/Guide Only) [DEPLOYED]
- **Source**: User supplied two more 5-ring reference sheets (`public/ref/Celestra/celestra-rings.png`, `public/ref/Bionex/bionex-rings.png`, both 1024Ã—1536), plus rflib.ru's general (all-race) Ring database for flavor inspiration â€” named rings there (Baal Ring, Beast of Life Ring, Black Mist Ring, Christmas Defense/Dodge Ring, etc.) confirmed the ATK%/DEF%/Dodge/elemental bonus shape pattern already used for the M75 Arctron rings; no exact matching 5-tier set exists in the source data for either faction, so stats were improvised again per the same explicit user direction.
- **Same scope limits as M75**: database/lore entries only, no `items.json` equippable entries, no `pickItem` loot-table wiring â€” drop source still undecided.
- **Image pipeline**: Both reference sheets had the same baked-in flat black background (opaque, not real alpha). Used `rembg` to clean both in one pass each. Rings touched vertically with no true empty-row gap in either sheet, so reused the M75 smoothed-row-density-profile technique (`scipy.signal.argrelextrema`) to find 4 boundary rows per sheet: Celestra at y=318/627/920/1226, Bionex at y=321/638/939/1231. Tight-cropped, square-padded (8%), LANCZOS-resized to 320Ã—320 each.
- **Files**: 10 new PNGs â€” `public/assets/celestra/rings/rng_cor_{0-4}.png` and `public/assets/bionex/rings/rng_bio_{0-4}.png` (+ `src/assets/` mirrors).
- **Data**: Added `rings` arrays to `src/data/gears/celestra.json` and `src/data/gears/bionex.json`, matching the M75 Arctron schema (id/name/grade/image/atk/def/dodge). Faction flavor differentiated per the existing lore stat leanings from Milestone 37 (Race Unique Stat Advantages): Celestra rings lean ATK+Dodge (Bloodthorn Cuff, Ruby Ember Ring, Sapphire Ward Ring, Solaris Crest Ring, Amber Talon Cuff â€” up to +26 ATK/+12 DEF/+16 Dodge at Legendary), Bionex rings lean balanced ATK+DEF (Pulse Band Ring, Crimson Core Ring, Vortex Claw Ring, Bloodline Circuit Ring, Golden Cipher Ring â€” up to +26 ATK/+18 DEF/+6 Dodge at Legendary).
- **UI**: Added matching "ðŸ’� Rings" cards to `LibraryModal.jsx`'s Celestra and Bionex equipment tabs (same thumbnail + grade/name + stat line + "[Drop source: belum ditentukan]" pattern as M75's Arctron card). All 3 factions now have a Rings section in the Database & Guides library.
- **Verification**: `npm run build` passes.

---

### ðŸ’� Milestone 77: Universal (All-Faction) Ring Database Entries â€” Replaces Old Placeholder Rings [DEPLOYED]
- **Source**: User supplied a 5th reference sheet (`public/ref/cincin-all-factions.png`, 1024Ã—1536, "cincin" = ring) explicitly for a **universal/race-agnostic** ring set, plus the same rflib.ru general Ring database link, with instruction to treat it identically to the M75/M76 faction rings.
- **Found existing generic placeholder**: `src/data/gears/accessories.json`'s `rings` array already held 4 flavor-only entries (Ember/Storm/Obsidian/Chronos Ring, Commonâ†’Epic, `atk`+`critical%` stat shape, no images) rendered under `LibraryModal.jsx`'s "Global (Acc)" tab â€” this is the natural home for a universal ring set, so replaced these 4 placeholders outright with the 5 new image-backed entries rather than running two parallel universal-ring lists.
- **Same scope limits as M75/M76**: database/lore entries only, no `items.json`/loot-table wiring.
- **Image pipeline**: Same baked-in flat black background (opaque). `rembg` cleanup, then the row-density-profile technique found 4 boundary rows at y=339/631/890/1197. Tight-cropped, square-padded (8%), resized to 320Ã—320.
- **Files**: 5 new PNGs at `public/assets/accessories/rings/rng_all_{0-4}.png` (+ `src/assets/` mirror).
- **Data**: Rewrote `accessories.json`'s `rings` array to the same schema as M75/M76 (id/name/grade/image/atk/def/dodge, 5-tier Commonâ†’Legendary): Garnet Signet Ring (+8 ATK), Dragonfang Ring (+12 ATK/+6 Dodge), Emerald Lock Ring (+14 ATK/+10 DEF), Sapphire Shard Ring (+20 ATK/+10 DEF/+8 Dodge), Golden Vault Ring (+28 ATK/+16 DEF/+14 Dodge).
- **UI**: Rewrote the "Global (Acc)" rings card in `LibraryModal.jsx` from the old `atk`/`critical%` two-column layout to the same image-thumbnail + grade/name + atk/def/dodge stat-line layout used by the 3 faction ring cards, for visual consistency across all 4 ring sections in the library. Renamed the card title to "ðŸ’� Rings (Universal â€” All Factions)".
- **Verification**: `npm run build` passes.

---

### ðŸ“¿ Milestone 78: Amulet Database Entries â€” All 3 Factions + Universal (Lore/Guide Only) [DEPLOYED]
- **Source**: User supplied 4 amulet reference sheets (`public/ref/Arctron-amulets.png`, `bionex-amulet.png`, `Celestra-amulets.png`, `all-factions-amulets.png`) plus rflib.ru's Amulet database for stat-shape inspiration (Beast Amulet ATK%, Beginner's Amulet all-elements, Brother's Tears Amulet ATK%+DEF%+all-elements, Christmas Defense/Dodge/Warding variants, Dagon's Leash, Elemental Appendix). Same explicit instruction as M75-77: treat identically, improvise stats.
- **Item count varied per sheet** â€” verified by pixel-counting, not assumption, after an initial miscount: Arctron/Bionex/all-factions each have **5** amulets, but **Celestra only has 3** (confirmed by direct re-inspection of the reference image after the row-density algorithm initially found an ambiguous boundary count).
- **Image pipeline**: All 4 sheets had the same baked-in flat black background. `rembg` cleanup per sheet, then row-density-profile boundary detection (as in M75-77) â€” but this batch surfaced two new failure modes needing extra handling:
  1. **Shallow/near-zero valleys**: some sheets (Celestra, part of all-factions) have items touching with very little density drop at the seam, requiring targeted min-search within a visually-estimated zone rather than a single global threshold.
  2. **Stray fragment pulling the crop bounding box off-center**: `bionex` amulet #5 initially cropped with the real content pushed to one side because a ~12px disconnected speck from the neighboring item survived the naive `alpha>10` bounding-box scan. Fixed by adding connected-component blob filtering (keep only blobs â‰¥10% of the largest blob's pixel count) to every crop in this batch before computing the bounding box â€” not just the one file that visibly broke.
- **Known minor imperfection**: 2 of the 3 Celestra amulets have a small visible sliver of the touching neighbor bleeding into frame (the two pendants are fused with zero true gap, unlike a separable connected component) â€” same category of acceptable trade-off as M59's shield speckle-noise, flagged here rather than fixed further given lore/guide-only scope.
- **Files**: 18 new PNGs â€” `public/assets/arctron/amulets/amu_arc_{0-4}.png`, `public/assets/bionex/amulets/amu_bio_{0-4}.png`, `public/assets/celestra/amulets/amu_cor_{0-2}.png`, `public/assets/accessories/amulets/amu_all_{0-4}.png` (+ all `src/assets/` mirrors).
- **Data**: Added `amulets` arrays to `arctron.json`/`bionex.json`/`celestra.json` (id/name/grade/image/hp/def, matching the existing "Amulets Database (HP & DEF)" stat shape already used by `accessories.json`, distinct from the ATK/DEF/Dodge shape used for rings) â€” Arctron/Bionex both Commonâ†’Legendary 5-tier (400-4500 HP, 20-180 DEF), Celestra 3-tier Common/Rare/Legendary (600-4200 HP, 30-170 DEF). Replaced `accessories.json`'s old 4-entry image-less amulet placeholder (Lumen/Aether/Astralis/Aurora Charm) with 5 new image-backed entries (Ember Heart, Verdant Compass, Duality, Void Crystal, Solstice Amulet), same pattern as M77's ring replacement.
- **UI**: Added new "ðŸ“¿ Amulets" cards (image thumbnail + grade/name + HP/DEF stat line) to `LibraryModal.jsx`'s Arctron, Bionex, and Celestra equipment tabs (positioned above each faction's existing Rings card), and upgraded the "Global (Acc)" tab's amulet card to the same image-backed layout. All 3 factions + universal now have both Amulets and Rings sections in the Database & Guides library.
- **Verification**: `npm run build` passes.

---

### ðŸ�·ï¸� Milestone 79: Ring & Amulet Renaming Pass â€” Real rflib.ru Naming Conventions [DEPLOYED]
- **Ask**: User wanted the M75-78 ring/amulet names (which were generic invented fantasy names like "Ember Core Ring", "Solar Halo Pendant") replaced with names drawing more directly from rflib.ru's actual dramatic/mythological naming style (proper nouns, possessives â€” Baal, Dagon, Beast of Life, Dead Officer's, Brother's Tears, Daidalos) rather than generic gemstone/element naming.
- **Scope**: Renamed all 38 ring/amulet `name` fields across all 4 gear JSON files â€” `arctron.json` (5 amulets + 5 rings), `bionex.json` (5 amulets + 5 rings), `celestra.json` (3 amulets + 5 rings), `accessories.json` (5 amulets + 5 rings). No id/image/stat changes â€” pure naming pass.
- **Verification**: `npm run build` passes.

---

### ðŸŽ¨ Milestone 80: Bionex Marksman Tier Assets Regeneration (Lv.55 Set) [DEPLOYED]
- **Assets**: Regenerated all 5 pieces of the Bionex Marksman Level 55 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill. The set is based on the Bellato Ranger level 41-50 "Ell Set" references from rflib.ru:
  - Helmet: Tactical copper-brown headset/visor with tactical goggles.
  - Armor, Pants, Boots, Gloves: High-quality polished white and red-orange metallic plates with chrome-silver trims and dark titanium-steel joints, representing high-tier mecha gear.
  - (Generated via OpenRouter fallback).
- **Post-processing**: Ran the script `process_gears.py` followed by alpha threshold filtering (<15 to 0) to crop, center, transparent-remove backgrounds, and resize to 320x320 PNGs.
- **Verification**: `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 81: Bionex Marksman Tier Assets Regeneration (Lv.1 Set - Helmet, Gloves, Boots) [DEPLOYED]
- **Assets**: Regenerated 3 pieces of the Bionex Marksman Level 1 mecha armor set (`helmet`, `gloves`, `boots`) using the `/regenerate-2.5D-anime-realistic` custom skill with the built-in free image generation tool:
  - Helmet: Redesigned as a Coles Leather Cap (tactical dark brown and gray leather head strap running across the forehead, with protective metal ear covers on the sides, completely removing the dome cap shell and goggles, leaving the top of the head open/empty).
  - Gloves: Olive-green and khaki-green tactical leather ranger gauntlets/gloves featuring simple olive-green forearm metal plating with the Bionex logo.
  - Boots: Olive-green and khaki-green tactical leather ranger combat boots with dark olive-green shin guards and simple dark metal soles, matching the original starter-tier gear from rflib.ru.
- **Post-processing**: Ran the script `process_gears.py` followed by alpha threshold filtering (<15 to 0) to crop, center, transparent-remove backgrounds, and resize to 320x320 PNGs.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 82: Bionex Guardian Tier Assets Regeneration (Lv.66 Set - Helmet, Pants, Boots, Gloves) [DEPLOYED]
- **Assets**: Regenerated 4 pieces of the Bionex Guardian Level 66 mecha armor set (`helmet`, `pants`, `boots`, `gloves`) to match the white and metallic gold color tone and chivalrous heroic style of `defbionexguardianlv66armor.png` (which was kept unchanged as reference):
  - Helmet: Designed as a heroic paladin-mecha helmet featuring majestic wing-like gold crests on the sides and a T-shaped golden visor.
  - Pants: Heavy leg guards with iridescent pearl white thigh plates, polished gold frames, and knee guards with glowing yellow vents, redesigned to look long and slender with no feet/boots at the bottom.
  - Boots: High combat greaves with iridescent white shin guards, polished gold ankle guards, and dark titanium steel soles.
  - Gloves: Heavy gauntlets with wing-like white forearm shields, gold cuffs with Bionex branding, and dark titanium jointed fingers with glowing hex-gems.
  - (Generated via built-in free tool).
- **Post-processing**: Ran the script `process_gears.py` followed by alpha threshold filtering (<15 to 0) to crop, center, transparent-remove backgrounds, and resize to 320x320 PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
### ðŸŽ¨ Milestone 63: Bionex Marksman Tier Assets Regeneration (Lv.66 Set & Lv.55 Pants) [DEPLOYED]
- **Assets**: Regenerated 6 pieces of Bionex Marksman mecha armor set: Level 66 set (helmet, armor, boots, gloves, pants) and Level 55 pants. Hand-detailed to match the ultimate endgame mecha aesthetic with sleek carbon fiber panels, detailed energy tubes, and neon cyan/blue glowing lines.
- **Post-processing**: Ran the script `process_gears.py` located inside the skill's `scripts/` directory, which strips backgrounds using `rembg`, crops to content boundaries, centers and pads to square canvas (10% padding), and resizes to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified the processed images are transparent, centered, and correctly sized, and that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 64: Bionex Marksman Tier Assets Regeneration (Lv.42 Partial Set) [DEPLOYED]
- **Assets**: Regenerated 2 of the 5 pieces of the Bionex Marksman Level 42 mecha armor set (`helmet`, `armor`) using the `/regenerate-2.5D-anime-realistic` custom skill to match the style of the Bionex Warrior Level 1 set with smooth edges, carbon fiber casing, and glowing neon blue/cyan lines. The remaining 2 pieces (`boots`, `gloves`) are pending reset of the image generation API quota. Note that the `pants` piece was already regenerated in Milestone 60.
- **Post-processing**: Ran the script `process_gears.py` located inside the skill's `scripts/` directory, which strips backgrounds using `rembg`, crops to content boundaries, centers and pads to square canvas (10% padding), and resizes to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified the processed images are transparent, centered, and correctly sized, and that `npm run build` succeeds locally.

---

### ðŸ› ï¸� Milestone 65: Bionex & Arctron Level 1 Job / Path Alignment [DEPLOYED]
- **Requirement**: Align Level 1 job IDs and display names with their respective job paths across Arctron and Bionex.
- **Bionex Alignments**:
  - Aligned display names for Bionex Warrior path to "Guardian" (using existing ID `guardian`) and Bionex Specialist path to "Engineer" (using existing ID `engineer`).
  - Renamed 50 mecha gear PNG assets from `defbionexwarriorlv*` to `defbionexguardianlv*` and pilot sprites from `bionex_warrior_*` to `bionex_guardian_*`.
  - Updated all JSON databases (`items.json` and `jobWeapons.json`) to refer to `bionex_guardian` and `bionex_engineer` instead of `bionex_warrior` and `bionex_specialist`.
  - Refactored `gameStore.js`, `TransparentSprite.jsx`, `PilotSprites.jsx`, `Unit.jsx`, `Main.jsx`, and `CharacterCreate.jsx` to map Bionex jobs and display names to Guardian and Engineer.
- **Arctron Renames**:
  - Renamed Level 1 job IDs in `jobs.json` to match path names: `destroyer` âž” `warrior` (Warrior), `gunner` âž” `ranger` (Ranger), and `engineer` âž” `technician` (Technician).
  - Modified `items.json` and `jobWeapons.json` to update job restrictions for Arctron items from old IDs to new ones, correctly distinguishing Arctron's `engineer` âž” `technician` while keeping Bionex's `engineer` intact.
  - Refactored all source code files to query new Arctron Level 1 IDs and updated UI display labels (Specialist âž” Technician).
- **Verification**: Verified that the production client builds successfully with zero errors.

---

### ðŸŽ¨ Milestone 66: Bionex Psion Tier Assets Regeneration (Lv.1 Set) [DEPLOYED]
- **Assets**: Regenerated the full 5 pieces of the Bionex Psion Level 1 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill to match the golden/bronze cybernetic mecha theme with glowing neon-blue psionic energy lines.
- **Post-processing**: Ran the script `process_gears.py` to remove background via `rembg`, crop, center/pad to square, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 67: Bionex Psion Tier Assets Regeneration (Lv.32 & Lv.42 Sets) [DEPLOYED]
- **Assets**: Regenerated 10 mecha armor pieces (Bionex Psion Level 32 and Level 42 sets: `helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill to fit the golden/bronze cybernetic mecha theme with glowing neon-blue psionic energy lines.
- **Post-processing**: Ran the script `process_gears.py` to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 68: Bionex Marksman Tier Assets Regeneration (Lv.42 Remaining Pieces) [DEPLOYED]
- **Assets**: Regenerated 2 remaining pieces of Bionex Marksman Level 42 set (`boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill to match the mecha ranger style with dark steel plating and blue/cyan glowing panels. (Psion Level 66 set remains queued due to image generator quota limits).
- **Post-processing**: Ran the script `process_gears.py` to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 69: Bionex Psion Tier Assets Regeneration (Lv.66 Set) [DEPLOYED]
- **Assets**: Regenerated the full 5 pieces of the Bionex Psion Level 66 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill to fit the golden/bronze cybernetic mecha theme with glowing neon-blue psionic energy lines.
- **Post-processing**: Ran the script `process_gears.py` to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 70: Bionex Marksman & Guardian Tier Assets Regeneration [DEPLOYED]
- **Assets**: Regenerated 7 mecha armor pieces using the `/regenerate-2.5D-anime-realistic` custom skill:
  - Bionex Guardian Level 66 set (`boots`, `gloves`, `helmet`, `pants`) - 4 pieces matching the heavy carbon fiber and neon-cyan themed mecha design.
  - Bionex Marksman Level 1 set (`armor`, `boots`, `gloves`) - 3 pieces matching the mecha ranger style.
- **Post-processing**: Ran the script `process_gears.py` to strip backgrounds, crop, center, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 71: Bionex Guardian Tier Assets Regeneration (Lv.55 Armor) [DEPLOYED]
- **Assets**: Regenerated Bionex Guardian Level 55 Chest Armor (`armor`) using the `/regenerate-2.5D-anime-realistic` custom skill to fit the heavy carbon fiber and neon-cyan themed mecha design.
- **Post-processing**: Ran the script `process_gears.py` to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 72: Celestra Mage & Ranger Tier Assets Regeneration (Lv.32 Sets) [DEPLOYED]
- **Assets**: Regenerated 10 mecha armor pieces using the `/regenerate-2.5D-anime-realistic` custom skill:
  - Celestra Mage Level 32 set (`helmet`, `armor`, `pants`, `boots`, `gloves`) - 5 pieces matching the white/gold elven wizard robe design with glowing purple runes.
  - Celestra Ranger Level 32 set (`helmet`, `armor`, `pants`, `boots`, `gloves`) - 5 pieces matching the green/emerald organic mecha design with gold leaf trims and wind-cyan lines. (Gloves generated via OpenRouter fallback due to rate limits).
- **Post-processing**: Ran the script `process_gears.py` to remove backgrounds, crop, center, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 73: Celestra Ranger Tier Assets Regeneration (Lv.42 Set) [DEPLOYED]
- **Assets**: Regenerated the full 5 pieces of the Celestra Ranger Level 42 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill. All pieces match the ivory white and blue organic plating design with gold leaf trims and glowing wind-cyan/blue energy lines. (Generated via OpenRouter fallback).
- **Post-processing**: Ran the script `process_gears.py` followed by low-alpha cleaning (setting Alpha < 15 to 0) to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 74: Celestra Warrior Tier Assets Regeneration (Lv.1 Set) [DEPLOYED]
- **Assets**: Regenerated the full 5 pieces of the Celestra Warrior Level 1 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill:
  - Helmet: Redesigned as a Rust Cordovan Circlet (elegant silver/gold headband with glowing cyan/blue energy feather-wings on the sides).
  - Armor, Pants, Boots, Gloves: Designed as starter-tier gear featuring simple white and brown modern leather panels, with a clean and plain futuristic design (no complex mecha or gold plating).
  - (Generated via OpenRouter fallback).
- **Post-processing**: Ran the script `process_gears.py` followed by low-alpha cleaning (setting Alpha < 15 to 0) to remove backgrounds, crop, center/pad, and resize to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸ’� Milestone 75: Arctron Ring Database Entries (Lore/Guide Only, No Loot Wiring Yet) [DEPLOYED]
- **Source**: User supplied a 5-ring reference sheet (`public/ref/Arctron/arctron-rings.png`, 1024Ã—1536) inspired by rflib.ru's Accretia accessory database. Real rflib data for "Ring" is mostly elemental Bracelet items plus one 3-job-variant "Daidalos Ring" set (Launcher/Ranger/Warrior, ~25% ATK/DEF/Dodge) â€” no 5-tier ring set exists in the source data, so stats were improvised per explicit user direction, loosely inspired by Daidalos Ring's ATK%/DEF%/Dodge bonus shape.
- **Scope explicitly limited by user**: drop source (which enemy/quest grants these) is undecided â€” these are database/lore entries only for now, NOT wired into `pickItem`'s combat loot table and NOT added to `items.json` as equippable items. Purely for the in-game "ðŸ“– Database & Guides" library screen.
- **Image pipeline**: Reference sheet had a baked-in flat gray checkerboard (not real transparency, same failure mode as M44/M59's shield/armor issues) â€” used `rembg` (AI segmentation, confirmed installed this session) instead of manual BFS/threshold removal, which cleanly separated all 5 rings in one pass. Rings touched/overlapped vertically with no true empty-row gap, so used a smoothed per-row alpha-density profile (`scipy.signal.argrelextrema`) to locate the 4 local-minimum boundary rows (y=328, 638, 932, 1210) and split there. Each ring then tight-cropped, square-padded (8% margin), and LANCZOS-resized to 320Ã—320 â€” matching the armor/weapon/shield convention established in M40/46/49/59.
- **Files**: 5 new PNGs at `public/assets/arctron/rings/rng_arc_{0-4}.png` (+ `src/assets/` mirror): `rng_arc_0` (Common, red ruby), `rng_arc_1` (Uncommon, blue tech triangle), `rng_arc_2` (Rare, teal/cyan organic-tech), `rng_arc_3` (Epic, dark red rectangular gem), `rng_arc_4` (Legendary, gold horned dual-gem).
- **Data**: Added a `rings` array to `src/data/gears/arctron.json` (5 entries: id/name/grade/image/stat fields â€” Ember Core Ring +8 ATK, Voidsteel Ring +12 ATK/+6 DEF, Cryo Matrix Ring +15 ATK/+8 Dodge, Bloodforge Ring +20 ATK/+10 DEF, Draconis Talon Ring +28 ATK/+15 DEF/+12 Dodge), matching the flat-integer-stat convention already used by this file's `warrior`/`ranger`/`technician` weapon arrays (not the `item.bonus` object shape used in `items.json`, since this file is display-only, disconnected from equippable items).
- **UI**: Added a new "ðŸ’� Rings" card to `LibraryModal.jsx`'s Arctron equipment tab, rendering each ring's thumbnail image + grade/name + stat line, with a "[Drop source: belum ditentukan]" placeholder note per the scoped-out drop wiring.
- **Verification**: `npm run build` passes. (Also reinstalled `node_modules`, deleted earlier this session during a disk-cleanup pass, before building.)

---

### ðŸ’� Milestone 76: Celestra & Bionex Ring Database Entries (Lore/Guide Only) [DEPLOYED]
- **Source**: User supplied two more 5-ring reference sheets (`public/ref/Celestra/celestra-rings.png`, `public/ref/Bionex/bionex-rings.png`, both 1024Ã—1536), plus rflib.ru's general (all-race) Ring database for flavor inspiration â€” named rings there (Baal Ring, Beast of Life Ring, Black Mist Ring, Christmas Defense/Dodge Ring, etc.) confirmed the ATK%/DEF%/Dodge/elemental bonus shape pattern already used for the M75 Arctron rings; no exact matching 5-tier set exists in the source data for either faction, so stats were improvised again per the same explicit user direction.
- **Same scope limits as M75**: database/lore entries only, no `items.json` equippable entries, no `pickItem` loot-table wiring â€” drop source still undecided.
- **Image pipeline**: Both reference sheets had the same baked-in flat black background (opaque, not real alpha). Used `rembg` to clean both in one pass each. Rings touched vertically with no true empty-row gap in either sheet, so reused the M75 smoothed-row-density-profile technique (`scipy.signal.argrelextrema`) to find 4 boundary rows per sheet: Celestra at y=318/627/920/1226, Bionex at y=321/638/939/1231. Tight-cropped, square-padded (8%), LANCZOS-resized to 320Ã—320 each.
- **Files**: 10 new PNGs â€” `public/assets/celestra/rings/rng_cor_{0-4}.png` and `public/assets/bionex/rings/rng_bio_{0-4}.png` (+ `src/assets/` mirrors).
- **Data**: Added `rings` arrays to `src/data/gears/celestra.json` and `src/data/gears/bionex.json`, matching the M75 Arctron schema (id/name/grade/image/atk/def/dodge). Faction flavor differentiated per the existing lore stat leanings from Milestone 37 (Race Unique Stat Advantages): Celestra rings lean ATK+Dodge (Bloodthorn Cuff, Ruby Ember Ring, Sapphire Ward Ring, Solaris Crest Ring, Amber Talon Cuff â€” up to +26 ATK/+12 DEF/+16 Dodge at Legendary), Bionex rings lean balanced ATK+DEF (Pulse Band Ring, Crimson Core Ring, Vortex Claw Ring, Bloodline Circuit Ring, Golden Cipher Ring â€” up to +26 ATK/+18 DEF/+6 Dodge at Legendary).
- **UI**: Added matching "ðŸ’� Rings" cards to `LibraryModal.jsx`'s Celestra and Bionex equipment tabs (same thumbnail + grade/name + stat line + "[Drop source: belum ditentukan]" pattern as M75's Arctron card). All 3 factions now have a Rings section in the Database & Guides library.
- **Verification**: `npm run build` passes.

---

### ðŸ’� Milestone 77: Universal (All-Faction) Ring Database Entries â€” Replaces Old Placeholder Rings [DEPLOYED]
- **Source**: User supplied a 5th reference sheet (`public/ref/cincin-all-factions.png`, 1024Ã—1536, "cincin" = ring) explicitly for a **universal/race-agnostic** ring set, plus the same rflib.ru general Ring database link, with instruction to treat it identically to the M75/M76 faction rings.
- **Found existing generic placeholder**: `src/data/gears/accessories.json`'s `rings` array already held 4 flavor-only entries (Ember/Storm/Obsidian/Chronos Ring, Commonâ†’Epic, `atk`+`critical%` stat shape, no images) rendered under `LibraryModal.jsx`'s "Global (Acc)" tab â€” this is the natural home for a universal ring set, so replaced these 4 placeholders outright with the 5 new image-backed entries rather than running two parallel universal-ring lists.
- **Same scope limits as M75/M76**: database/lore entries only, no `items.json`/loot-table wiring.
- **Image pipeline**: Same baked-in flat black background (opaque). `rembg` cleanup, then the row-density-profile technique found 4 boundary rows at y=339/631/890/1197. Tight-cropped, square-padded (8%), resized to 320Ã—320.
- **Files**: 5 new PNGs at `public/assets/accessories/rings/rng_all_{0-4}.png` (+ `src/assets/` mirror).
- **Data**: Rewrote `accessories.json`'s `rings` array to the same schema as M75/M76 (id/name/grade/image/atk/def/dodge, 5-tier Commonâ†’Legendary): Garnet Signet Ring (+8 ATK), Dragonfang Ring (+12 ATK/+6 Dodge), Emerald Lock Ring (+14 ATK/+10 DEF), Sapphire Shard Ring (+20 ATK/+10 DEF/+8 Dodge), Golden Vault Ring (+28 ATK/+16 DEF/+14 Dodge).
- **UI**: Rewrote the "Global (Acc)" rings card in `LibraryModal.jsx` from the old `atk`/`critical%` two-column layout to the same image-thumbnail + grade/name + atk/def/dodge stat-line layout used by the 3 faction ring cards, for visual consistency across all 4 ring sections in the library. Renamed the card title to "ðŸ’� Rings (Universal â€” All Factions)".
- **Verification**: `npm run build` passes.

---

### ðŸ“¿ Milestone 78: Amulet Database Entries â€” All 3 Factions + Universal (Lore/Guide Only) [DEPLOYED]
- **Source**: User supplied 4 amulet reference sheets (`public/ref/Arctron-amulets.png`, `bionex-amulet.png`, `Celestra-amulets.png`, `all-factions-amulets.png`) plus rflib.ru's Amulet database for stat-shape inspiration (Beast Amulet ATK%, Beginner's Amulet all-elements, Brother's Tears Amulet ATK%+DEF%+all-elements, Christmas Defense/Dodge/Warding variants, Dagon's Leash, Elemental Appendix). Same explicit instruction as M75-77: treat identically, improvise stats.
- **Item count varied per sheet** â€” verified by pixel-counting, not assumption, after an initial miscount: Arctron/Bionex/all-factions each have **5** amulets, but **Celestra only has 3** (confirmed by direct re-inspection of the reference image after the row-density algorithm initially found an ambiguous boundary count).
- **Image pipeline**: All 4 sheets had the same baked-in flat black background. `rembg` cleanup per sheet, then row-density-profile boundary detection (as in M75-77) â€” but this batch surfaced two new failure modes needing extra handling:
  1. **Shallow/near-zero valleys**: some sheets (Celestra, part of all-factions) have items touching with very little density drop at the seam, requiring targeted min-search within a visually-estimated zone rather than a single global threshold.
  2. **Stray fragment pulling the crop bounding box off-center**: `bionex` amulet #5 initially cropped with the real content pushed to one side because a ~12px disconnected speck from the neighboring item survived the naive `alpha>10` bounding-box scan. Fixed by adding connected-component blob filtering (keep only blobs â‰¥10% of the largest blob's pixel count) to every crop in this batch before computing the bounding box â€” not just the one file that visibly broke.
- **Known minor imperfection**: 2 of the 3 Celestra amulets have a small visible sliver of the touching neighbor bleeding into frame (the two pendants are fused with zero true gap, unlike a separable connected component) â€” same category of acceptable trade-off as M59's shield speckle-noise, flagged here rather than fixed further given lore/guide-only scope.
- **Files**: 18 new PNGs â€” `public/assets/arctron/amulets/amu_arc_{0-4}.png`, `public/assets/bionex/amulets/amu_bio_{0-4}.png`, `public/assets/celestra/amulets/amu_cor_{0-2}.png`, `public/assets/accessories/amulets/amu_all_{0-4}.png` (+ all `src/assets/` mirrors).
- **Data**: Added `amulets` arrays to `arctron.json`/`bionex.json`/`celestra.json` (id/name/grade/image/hp/def, matching the existing "Amulets Database (HP & DEF)" stat shape already used by `accessories.json`, distinct from the ATK/DEF/Dodge shape used for rings) â€” Arctron/Bionex both Commonâ†’Legendary 5-tier (400-4500 HP, 20-180 DEF), Celestra 3-tier Common/Rare/Legendary (600-4200 HP, 30-170 DEF). Replaced `accessories.json`'s old 4-entry image-less amulet placeholder (Lumen/Aether/Astralis/Aurora Charm) with 5 new image-backed entries (Ember Heart, Verdant Compass, Duality, Void Crystal, Solstice Amulet), same pattern as M77's ring replacement.
- **UI**: Added new "ðŸ“¿ Amulets" cards (image thumbnail + grade/name + HP/DEF stat line) to `LibraryModal.jsx`'s Arctron, Bionex, and Celestra equipment tabs (positioned above each faction's existing Rings card), and upgraded the "Global (Acc)" tab's amulet card to the same image-backed layout. All 3 factions + universal now have both Amulets and Rings sections in the Database & Guides library.
- **Verification**: `npm run build` passes.

---

### ðŸ�·ï¸� Milestone 79: Ring & Amulet Renaming Pass â€” Real rflib.ru Naming Conventions [DEPLOYED]
- **Ask**: User wanted the M75-78 ring/amulet names (which were generic invented fantasy names like "Ember Core Ring", "Solar Halo Pendant") replaced with names drawing more directly from rflib.ru's actual dramatic/mythological naming style (proper nouns, possessives â€” Baal, Dagon, Beast of Life, Dead Officer's, Brother's Tears, Daidalos) rather than generic gemstone/element naming.
- **Scope**: Renamed all 38 ring/amulet `name` fields across all 4 gear JSON files â€” `arctron.json` (5 amulets + 5 rings), `bionex.json` (5 amulets + 5 rings), `celestra.json` (3 amulets + 5 rings), `accessories.json` (5 amulets + 5 rings). No id/image/stat changes â€” pure naming pass.
- **Verification**: `npm run build` passes.

---

### ðŸŽ¨ Milestone 80: Bionex Marksman Tier Assets Regeneration (Lv.55 Set) [DEPLOYED]
- **Assets**: Regenerated all 5 pieces of the Bionex Marksman Level 55 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) using the `/regenerate-2.5D-anime-realistic` custom skill. The set is based on the Bellato Ranger level 41-50 "Ell Set" references from rflib.ru:
  - Helmet: Tactical copper-brown headset/visor with tactical goggles.
  - Armor, Pants, Boots, Gloves: High-quality polished white and red-orange metallic plates with chrome-silver trims and dark titanium-steel joints, representing high-tier mecha gear.
  - (Generated via OpenRouter fallback).
- **Post-processing**: Ran the script `process_gears.py` followed by alpha threshold filtering (<15 to 0) to crop, center, transparent-remove backgrounds, and resize to 320x320 PNGs.
- **Verification**: `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 81: Bionex Marksman Tier Assets Regeneration (Lv.1 Set - Helmet, Gloves, Boots) [DEPLOYED]
- **Assets**: Regenerated 3 pieces of the Bionex Marksman Level 1 mecha armor set (`helmet`, `gloves`, `boots`) using the `/regenerate-2.5D-anime-realistic` custom skill with the built-in free image generation tool:
  - Helmet: Redesigned as a Coles Leather Cap (tactical dark brown and gray leather head strap running across the forehead, with protective metal ear covers on the sides, completely removing the dome cap shell and goggles, leaving the top of the head open/empty).
  - Gloves: Olive-green and khaki-green tactical leather ranger gauntlets/gloves featuring simple olive-green forearm metal plating with the Bionex logo.
  - Boots: Olive-green and khaki-green tactical leather ranger combat boots with dark olive-green shin guards and simple dark metal soles, matching the original starter-tier gear from rflib.ru.
- **Post-processing**: Ran the script `process_gears.py` followed by alpha threshold filtering (<15 to 0) to crop, center, transparent-remove backgrounds, and resize to 320x320 PNGs.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 82: Bionex Guardian Tier Assets Regeneration (Lv.66 Set - Helmet, Pants, Boots, Gloves) [DEPLOYED]
- **Assets**: Regenerated 4 pieces of the Bionex Guardian Level 66 mecha armor set (`helmet`, `pants`, `boots`, `gloves`) to match the white and metallic gold color tone and chivalrous heroic style of `defbionexguardianlv66armor.png` (which was kept unchanged as reference):
  - Helmet: Designed as a heroic paladin-mecha helmet featuring majestic wing-like gold crests on the sides and a T-shaped golden visor.
  - Pants: Heavy leg guards with iridescent pearl white thigh plates, polished gold frames, and knee guards with glowing yellow vents, redesigned to look long and slender with no feet/boots at the bottom.
  - Boots: High combat greaves with iridescent white shin guards, polished gold ankle guards, and dark titanium steel soles.
  - Gloves: Heavy gauntlets with wing-like white forearm shields, gold cuffs with Bionex branding, and dark titanium jointed fingers with glowing hex-gems.
  - (Generated via built-in free tool).
- **Post-processing**: Ran the script `process_gears.py` followed by alpha threshold filtering (<15 to 0) to crop, center, transparent-remove backgrounds, and resize to 320x320 PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_bionex/` and `src/assets/armor_bionex/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 83: Celestra Mage Tier Assets Regeneration (Lv.42 Set - Full 5 Pieces) [DEPLOYED]
- **Strict Adherence**: Per the user's explicit command, the "shapes, type of armor sets, and color tones" were strictly forbidden from being changed. The regeneration process focused solely on producing clean 2.5D anime hyperrealistic mecha art, entirely removing the extremely pixelated/jagged 64x64 upscaled compression artifacts while maintaining the exact original structural components.
- **Assets**: Regenerated all 5 pieces of the Celestra Mage Level 42 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`):
  - Helmet: Cleaned up the curved horizontal metallic gold arch crest and the dark metallic gray face mask underneath, preserving the blue-and-gold side tassels.
  - Armor: Mended the jagged edges into a completely smooth high-neck white collar, central crimson breastplate, and flaring dark purple metallic shoulder guards with star emblems.
  - Pants: Preserved the true symmetrical front-facing trousers/skirt shape featuring a central downward-pointing white V-shaped cloth/plate, flanked by two dark purple metallic outer leg guard flaps with crimson red accents at the bottom tips. Completely smoothed out all jagged lines.
  - Boots: Preserved the true shape of a pair of short/medium combat boots facing left, featuring dark purple outer material, folded-over purple cuffs, crimson red laces/energy lines zigzagging over the instep, and dark soles with a red accent on the heel. Completely smoothed out all jagged lines and removed the hallucinated tall wing.
  - Gloves: Flaring dark purple forearm guards with black wrist bands and crimson red hand wraps.
  - (Generated via built-in free tool).
- **Post-processing**: Ran the script `process_gears.py` followed by alpha threshold filtering (<15 to 0) to crop, center, transparent-remove backgrounds, and resize to 320x320 PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 85: Celestra Warrior Tier Assets Regeneration (Lv.32 Set - Full 5 Pieces) [DEPLOYED]
- **Assets**: Regenerated all 5 pieces of the Celestra Warrior Level 32 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) ensuring the original shapes, colors, and layouts were strictly preserved while creating ultra-smooth, sharp, 2.5D anime realistic mecha art free of pixelated jagged lines.
  - Helmet: Regenerated from the true reference image, producing a diagonal cybernetic headgear/scouter earpiece made of dark titanium black metal with glowing blue metallic accents, perfectly matching the original floating shape rather than hallucinating a full helmet. (Generated via built-in free tool).
  - Boots: Smoothed out the combat boots. (Generated via built-in free tool).
  - Armor, Gloves: Explicitly re-generated and re-styled to perfectly match the clean, thick-outlined, matte white and cyan cel-shaded aesthetic of the `defcelestrawarriorlv1armor.png` reference, while preserving their unique Level 32 shapes.
  - Pants: Redesigned and explicitly smoothed based on an external pixel-art reference (`Lower_CW_31_SmallCusSlacks`), preserving its exact deep cyan and black color palette and shape, while converting it into smooth anime cel-shaded mecha art via pure text-description prompting.
  - (Armor, Pants, Gloves generated via OpenRouter `google/gemini-2.5-flash-image` fallback due to quota exhaustion).
- **Post-processing**: Ran the script `process_gears.py` followed by alpha threshold filtering (<15 to 0) to crop, center, transparent-remove backgrounds, and resize to 320x320 PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 84: Celestra Ranger Tier Assets Regeneration (Lv.1 Set - Full 5 Pieces) [DEPLOYED]
- **Assets**: Regenerated all 5 pieces of the Celestra Ranger Level 1 mecha armor set (`helmet`, `armor`, `pants`, `boots`, `gloves`) using an uploaded user image reference and specific prompt engineering.
  - Helmet: Replaced a completely illegible 32x32 pixel triangle with a sleek, futuristic sci-fi elven Robin Hood style cap. Features dark faded denim, black leather, and an aerodynamic elven-ear shape with a subtle backward feather-like crest and cyan glowing nodes.
  - Armor: Short-sleeved cropped dark denim-blue jacket, white tight undershirt, studded dark high collar, and studded silver/white belt.
  - Pants: Dark faded blue capri pants with thick bright orange vertical side stripes and two horizontal black leather knee straps.
  - Boots: Short dark grey/black ankle boots with thick fluffy white collars folded over the rim.
  - Gloves: Minimalist dark grey mechanical tactical wristbands/bracelets on bare arms.
  - (Generated via OpenRouter `google/gemini-2.5-flash-image` fallback utilizing pure descriptive text-prompting and an ultra-detailed **Hyperrealistic 2.5D Anime Sci-Fi** aesthetic style to ensure premium realistic textures, instead of flat cel-shading).
- **Post-processing**: Ran the script `process_gears.py` followed by alpha threshold filtering (<15 to 0) to crop, center, transparent-remove backgrounds, and resize to 320x320 PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 86: Celestra Warrior Lv.42 Armor Regeneration â€” Source-Faithful Color/Motif Analysis [DEPLOYED]
- **Ask**: User asked to regenerate `defcelestrawarriorlv42armor.png` (badly pixelated/jagged placeholder) via the new `openrouter_image.py` tool built in OpenMontage, with edges/lines clarified and colors solidified.
- **First attempt rejected**: Initial generation assumed the Lv1 set bronze-trim + round cyan gem color scheme applied to Lv42 too. User pushed back hard -- the actual Lv42 source has a completely different, unrelated palette; the first attempt changed color and shape entirely.
- **Root-cause fix -- analyzed the actual source pixels before regenerating**: Restored the original from `git show HEAD:...`, ran a quantized color histogram (Counter over //24*24-quantized RGB, 49k opaque pixels) to get real dominant colors, and cropped+nearest-neighbor-zoomed 5 regions (collar, chest, both shoulders, lower torso) to read the actual silhouette through the pixelation blur. Findings: white/pearl-silver base + thick black linework + dark navy-blue/indigo accents (no bronze) + emerald-green glow accents (no cyan) + a tall mandarin collar + angular blade-like pointed shoulder pauldrons (not rounded) + an angular diamond-shaped navy chest gem (not round).
- **Second generation** used this corrected palette/motif description plus an explicit hyperrealistic-anime-not-flat-cartoon style directive (painterly shading, metallic specular highlights) per user feedback -- result matched the source much more closely.
- **Third generation (final, approved)**: User asked for two refinements -- more surface detail (rivets, extra panel-division lines, small hinges, engraved motifs) to match a higher-tier complexity, and a flatter/more masculine chest plate (the 2nd draft had an inadvertent feminine bust-like curve).
- **Tooling used**: `.agents/skills/regenerate-2.5D-anime-realistic/scripts/process_gears.py` (rembg-based crop/pad/resize-to-320) for post-processing -- generation itself ran through the newly-built standalone `openrouter_image.py` OpenMontage tool (model google/gemini-2.5-flash-image, ~$0.039/image, 3 generations total for this piece).
- **Scope note**: Only the `armor` piece was regenerated per explicit request; sibling Lv42 pieces (helmet, gloves, pants, boots) in the same set have the identical pixelation problem and are still pending if a full-set redo is wanted.
- **Verification**: `npm run build` passes.

---

### ðŸŽ¨ Milestone 87: Celestra Warrior Lv.42 Helmet Regeneration â€” Odinz Full Helm [DEPLOYED]
- **Ask**: Regenerate `defcelestrawarriorlv42helmet.png` (pixelated placeholder), referencing the real RF Online item name "Helm_CW_41_OdinzFullHelm" (fetched a 32x32 GIF thumbnail from rfdb.alphaoptix.com for the name/concept), with the true render style taken from `defcelestrarangerlv42armor.png` (white/blue/gold ornate style).
- **Color analysis on the broken source**: Same quantized-histogram approach as M86 -- white/silver metal base + ~22% blue-tinted pixels (navy to pale sky-blue gradient), confirming compatibility with the ranger armor style reference.
- **Iteration 1 misread the shape**: The tiny 32x32 reference GIF and the broken source both show an ambiguous diagonal shape; first generation produced a dagger/blade with a hilt rather than a helmet. User corrected: this is a FULL HELMET (per the item's actual name), open-faced with the mouth/jaw visible, elven luxury style.
- **Iteration 2**: Regenerated as a proper full elven helmet -- tall crested crown, wraparound ear-guard side plates, open lower face, gold scrollwork trim, cyan brow gem, navy-to-sky-blue crown accent. Approved in shape/style but missing the "Odinz" (Odin/viking) horn motif implied by the name.
- **Iteration 3 (final, approved)**: Added a pair of curved Odin-style viking horns (white/silver, gold ring bands at the base) integrated into the elven helmet design, curving outward/upward from each side.
- **Tooling**: Same as M86 -- `openrouter_image.py` (google/gemini-2.5-flash-image, ~$0.039/image x 3 generations) + `process_gears.py` rembg pipeline, 320x320 output to both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Verification**: `npm run build` passes.

---

### ðŸŽ¨ Milestone 88: Celestra Warrior Lv.42 Set Completion â€” Pants, Boots, Gloves [DEPLOYED]
- **Scope**: Completed the Celestra Warrior Lv.42 set regeneration (started in M86/M87 with armor + helmet) by regenerating the remaining 3 pieces: `pants`, `boots`, `gloves`.
- **Approach**: Verified color palette via the same quantized-histogram method as M86/M87 before generating -- confirmed all 3 pieces share the established set palette (white/pearl-silver + black linework + navy-blue-to-sky-blue gradient + pale cyan tints), so generated directly in one pass each using the same style prompt template (no shape-misread issues this time, unlike M87's helmet).
- **Result**: All 3 approved on the first generation -- angular leg plates with cyan knee gems (pants), knee-high armored boots with buckle straps and cyan accent gems (boots), and articulated gauntlets with sharp angular fingertips and gold scrollwork (gloves), fully consistent with the armor + helmet already done.
- **Tooling**: Same pipeline as M86/M87 -- `openrouter_image.py` (google/gemini-2.5-flash-image, ~$0.039/image x 3 = ~$0.117) + `process_gears.py` rembg pipeline, 320x320 output to both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Set status**: Celestra Warrior Lv.42 (armor/helmet/pants/boots/gloves) is now a fully-regenerated, visually cohesive 5-piece set.
- **Verification**: `npm run build` passes.

---

### ðŸŽ¨ Milestone 89: Celestra Warrior Lv.42 Pants Fix â€” Boot Shape Removed (Free, No Regeneration) [DEPLOYED]
- **Issue**: User flagged that the M88 pants generation had accidentally rendered boot/shoe shapes at the ankle ("jangan ono legs & boots").
- **Fix without spending API credits**: Rather than re-generating (which would cost ~$0.04), analyzed the raw pre-`process_gears` generation's alpha/width profile in Python to locate the exact row where the ankle cuff's gold/navy trim band ends and the boot-toe flare begins, then hard-cropped the image at that row (filled with white above the crop boundary in the raw white-background source). The natural black outline of the trim band closed the silhouette cleanly with no visible seam.
- **Result**: Clean armored greave ending flush at the ankle, no feet/boots visible.
- **Tooling**: Plain PIL/numpy analysis (row-width profiling) + `process_gears.py` for final crop/pad/resize-to-320. No paid generation call.
- **Verification**: Visually confirmed via Read tool; `npm run build` passes.

---

### ðŸŽ¨ Milestone 90: Celestra Mage Lv.32 Pants Fix â€” Boot Shape Removed (Free, No Regeneration) [DEPLOYED]
- **Issue**: User flagged that the already-finalized `defcelestramagelv32pants.png` (an older, previously-shipped asset, not part of this session's regeneration batch) had boot/shoe shapes baked into the bottom of the sprite ("boots diremove").
- **Fix without spending API credits**: Same technique as M89 â€” profiled the alpha-channel width per row on the already-processed 320x320 RGBA asset to find the true ankle point (row where the shin plate's width plateaus right before the boot flare begins), zeroed alpha below that row, then synthesized a short 2px dark outline bar across each leg's exact x-range at the cut line to close the silhouette cleanly (this asset's shin-to-boot transition was a soft gradient with no pre-existing hard trim-band edge to cut along, unlike M89).
- **Result**: Shin guards now end cleanly at the calf with a proper closed outline; no boots/shoes visible.
- **Tooling**: Plain PIL/numpy analysis + manual outline synthesis + `process_gears.py` for final crop/pad/resize-to-320. No paid generation call.
- **Verification**: Visually confirmed via Read tool; `npm run build` passes.

---

### âš”ï¸� Milestone 91: Arcanite Enhancement System (RF Online Forge Style) [DEPLOYED]
- **Core Rules Integrated**:
  - Implemented 8 distinct Arcanite stones (`mat_arcanite_fury`, `ruin`, `spirit`, `vital`, `guard`, `precision`, `agility`, `focus`) into `items.json` and `translationData.js`.
  - Enhancement Success Rates maintained: 100% (+1) degrading to 5% (+8). Breakage risk active for +6 to +8 failures.
- **State Management (`gameStore.js`)**:
  - Rewrote `enhanceItem` to accept specific Arcanite IDs. Successfully locking equipment to an `arcanite_type` path on +1.
  - Rewrote `getStats` logic to selectively apply enhancement multipliers (+5% per level) to specific base stats (e.g., ATK for Fury, HP for Vital) based on the locked `arcanite_type`, rather than flat global buffs.
- **UI Implementations**:
  - **Forge NPC (`NpcModal.jsx`)**: Added a horizontal Arcanite Picker UI when enhancing +0 equipment. Auto-selects and locks UI to the required Arcanite for +1 and above.
  - **Tooltips (`Inventory.jsx` & `Unit.jsx`)**: Tooltips and equipment displays now explicitly show the Arcanite type (e.g., `+3 [FURY] LONGSWORD`) and accurately reflect the modified stats.
- **Verification**: `npm run build` passes.

---

### ðŸŽ¨ Milestone 92: Celestra Warrior Lv.32 Helmet Sprite Replacement [DEPLOYED]
- **Assets**: Replaced `defcelestrawarriorlv32helmet.png` with the user-supplied mask asset `lv32maskrefwar.png`.
- **Post-processing**: Ran the script `process_gears.py` to remove the background via `rembg`, crop, center/pad, and resize to a 320x320 transparent PNG.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Logic**: Updated `resolveArmorSetImage` in `src/store/gameStore.js` to bump the cache version parameter from `v=5` to `v=6` for Celestra armor sets to force client browser refresh.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 93: Celestra Mage Lv.55 Pants & Lv.66 Armor/Boots/Gloves Sprite Replacement [DEPLOYED]
- **Assets**:
  - Extracted pants from `pantslv55magecelestra.jpg` (bottom-left quadrant), removed background, and replaced `defcelestramagelv66pants.png` (deleting the deprecated `defcelestramagelv55pants.png` file).
  - Extracted chest armor from `celestralv55magearmor.png` (using main component), removed background, and replaced `defcelestramagelv66armor.png`.
  - Extracted gloves from `glovesbootslv55magecelestra.png` (top-right quadrant), removed background, and replaced `defcelestramagelv66gloves.png`.
  - Extracted left boot from `glovesbootslv55magecelestra.png` (bottom-right quadrant), removed background, mirrored it horizontally to form a symmetrical pair, and replaced `defcelestramagelv66boots.png`.
- **Post-processing**: Used a custom PIL and `rembg` python script (`extract_and_inspect.py` and `fix_boots.py`) to isolate, remove background, crop, pad to square, and resize all pieces to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/`.
- **Logic**: Updated `resolveArmorSetImage` in `src/store/gameStore.js` to bump the cache version parameter from `v=6` to `v=7` for Celestra armor sets.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 94: Celestra Mage Lv.66 Helmet Sprite Regeneration & Replacement [DEPLOYED]
- **Assets**: Downloaded Cora Force helmet reference thumbnail `Helm_CF_47_DissemAmice.gif` from `rfdb.alphaoptix.com`.
- **Regeneration**: Regenerated the helmet using `generate_image` (Endpoint 1) with detailed prompt styling matching the elven winged crown design, utilizing the newly replaced Lv.66 Celestra Mage armor as a style reference.
- **Post-processing**: Used a custom Python script (`extract_helmet.py`) to crop only the head/crown portion (removing torso/shoulders), stripped background using `rembg`, tightly cropped, padded to square canvas, and resized to `320x320` transparent PNG.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/` as `defcelestramagelv66helmet.png`.
- **Logic**: Updated `resolveArmorSetImage` in `src/store/gameStore.js` to bump the cache version parameter from `v=7` to `v=8` for Celestra armor sets.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 95: Celestra Mage Lv.55 Set Reconstruction (Full 5 Pieces) [DEPLOYED]
- **Assets**: Reconstructed all 5 pieces of the Celestra Mage Lv.55 mecha armor set (`armor`, `helmet`, `pants`, `boots`, `gloves`) from the newly provided high-resolution reference sheet `truelv55mage.png`.
- **Post-processing**:
  - Wrote and executed the script `extract_truelv55mage.py` to crop each quadrant/panel:
    - **Armor**: Isolated from Top-Left panel.
    - **Pants**: Isolated from Top-Middle panel.
    - **Boots**: Isolated from Top-Right panel.
    - **Helmet**: Isolated from Bottom-Right panel.
    - **Gloves**: Isolated and combined the Right Gauntlet (Bottom-Left) and Left Gauntlet (Bottom-Middle) side-by-side with a 25% gap to form a symmetrical pair.
  - Applied `rembg` background removal, tightly cropped, padded to square canvases, and resized each to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/` as `defcelestramagelv55{armor,helmet,pants,boots,gloves}.png`.
- **Logic**: Updated `resolveArmorSetImage` in `src/store/gameStore.js` to bump the cache version parameter from `v=8` to `v=9` for Celestra armor sets.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 96: Celestra Ranger Lv.55 Set Replacement (Full 5 Pieces) [DEPLOYED]
- **Assets**: Replaced all 5 pieces of the Celestra Ranger Lv.55 mecha armor set (`armor`, `helmet`, `pants`, `boots`, `gloves`) from the newly provided high-resolution showcase sheet `truelv55ranger.png`.
- **Post-processing**:
  - Wrote and executed the script `extract_truelv55ranger.py` to crop each part:
    - **Armor**: Isolated from Center. Masked out the top-center dummy head and neck stand (rectangle `x: 220 -> 430`, `y: 0 -> 230` relative to crop) to preserve the high spiked shoulder plates while leaving a clean collar.
    - **Helmet**: Isolated from Left-Top.
    - **Pants**: Isolated from Right-Top, cropping the bottom y-boundary at 950 to completely exclude the feet/shins.
    - **Boots**: Isolated from Right-Bottom (excluding glowing base pedestal).
    - **Gloves**: Isolated from Left-Bottom (excluding glowing armlet base).
  - Applied `rembg` background removal, tightly cropped, padded to square canvases, and resized each to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/` as `defcelestrarangerlv55{armor,helmet,pants,boots,gloves}.png`.
- **Logic**: Updated `resolveArmorSetImage` in `src/store/gameStore.js` to bump the cache version parameter from `v=9` to `v=10` for Celestra armor sets.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 97: Celestra Ranger Lv.66 Set Replacement (Full 5 Pieces) [DEPLOYED]
- **Assets**: Replaced all 5 pieces of the Celestra Ranger Lv.66 mecha armor set (`armor`, `helmet`, `pants`, `boots`, `gloves`) from the newly provided high-resolution showcase sheet `truelv66ranger.png`.
- **Post-processing**:
  - Wrote and executed the script `extract_truelv66ranger.py` to crop each part:
    - **Armor**: Isolated from Center. Masked out adjacent bleeding elements on the bottom-left corner and bottom-right corner to preserve the spikes while keeping the main chest armor.
    - **Helmet**: Isolated from Left-Top. Masked out a bleeding shoulder spike on the bottom-right corner.
    - **Pants**: Isolated from Right-Top. Shifted x-coordinates to avoid adjacent shoulder spikes, and cropped the bottom y-boundary at 1150 to exclude feet/shins.
    - **Boots**: Isolated from Right-Bottom. Masked out a tiny sliver at the top.
    - **Gloves**: Isolated from Left-Bottom. Masked out the bleeding helmet piece at the top-right.
  - Applied `rembg` background removal, tightly cropped, padded to square canvases, and resized each to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/` as `defcelestrarangerlv66{armor,helmet,pants,boots,gloves}.png`.
- **Logic**: Updated `resolveArmorSetImage` in `src/store/gameStore.js` to bump the cache version parameter from `v=10` to `v=11` for Celestra armor sets.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 98: Celestra Warrior Lv.55 Set Replacement (Full 5 Pieces) [DEPLOYED]
- **Assets**: Replaced all 5 pieces of the Celestra Warrior Lv.55 mecha armor set (`armor`, `helmet`, `pants`, `boots`, `gloves`) from the newly provided high-resolution showcase sheet `truelv55warrior.png`.
- **Post-processing**:
  - Wrote and executed the script `extract_truelv55warrior.py` to crop each part:
    - **Armor**: Isolated from Top-Middle. Masked out a frame border on the left side and a bleeding helmet piece on the bottom-right corner.
    - **Helmet**: Isolated from Top-Left, cropping the bottom y-boundary at 765 to completely slice off the mannequin base shoulders/throat while keeping the sharp gold cheek guards.
    - **Pants**: Isolated from Bottom-Middle. Masked out the bleeding character standee on the right.
    - **Boots**: Isolated from Bottom-Left. Masked out frame border lines on the top and left.
    - **Gloves**: Isolated from Top-Right. Masked out the bleeding character face on the bottom-left.
  - Applied `rembg` background removal, tightly cropped, padded to square canvases, and resized each to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/` as `defcelestrawarriorlv55{armor,helmet,pants,boots,gloves}.png`.
- **Logic**: Updated `resolveArmorSetImage` in `src/store/gameStore.js` to bump the cache version parameter from `v=11` to `v=12` for Celestra armor sets.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 99: Celestra Warrior Lv.66 Set Replacement (Full 5 Pieces) [DEPLOYED]
- **Assets**: Replaced all 5 pieces of the Celestra Warrior Lv.66 mecha armor set (`armor`, `helmet`, `pants`, `boots`, `gloves`) from the newly provided high-resolution showcase sheet `truelv66warrior.png`.
- **Post-processing**:
  - Wrote and executed the script `extract_truelv66warrior.py` to crop each part:
    - **Armor**: Isolated from Column 2. Masked out a frame border line on the left side.
    - **Helmet**: Isolated from Column 1.
    - **Pants**: Isolated from Column 3. Masked out a frame border line on the left side.
    - **Boots**: Isolated from Column 5. Masked out frame border lines on the left and right.
    - **Gloves**: Isolated from Column 4. Masked out a frame border line on the left side.
  - Applied `rembg` background removal, tightly cropped, padded to square canvases, and resized each to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/` as `defcelestrawarriorlv66{armor,helmet,pants,boots,gloves}.png`.
- **Logic**: Updated `resolveArmorSetImage` in `src/store/gameStore.js` to bump the cache version parameter from `v=12` to `v=13` for Celestra armor sets.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 100: Celestra Mage Lv.32 Set Replacement (Full 5 Pieces) [DEPLOYED]
- **Assets**: Replaced all 5 pieces of the Celestra Mage Lv.32 armor set from the newly provided high-resolution showcase sheet `truelv32mage.png` (Hora Force set â€“ Lv.32/33).
- **Post-processing**:
  - Wrote and executed `extract_truelv32mage.py` to crop each part from the labeled grid:
    - **Helmet (Hora Headtie)**: Tight crop `y: 480â†’800` to exclude the plastic display stand entirely. `rembg` cleanly removes the grey background.
    - **Armor (Hora Toga)**: Source grid cell already has transparent background (checkerboard). Skipped `rembg` to avoid destroying alpha. Direct alpha-crop only.
    - **Pants (Hora Slacks)**: Standard rembg removal. Left bleed mask applied `x: 0â†’80`.
    - **Gloves (Hora Mittens)**: L/R pair â€” standard rembg. Both gauntlet variants visible.
    - **Boots (Hora Boots)**: Standard rembg removal. Pair of boots cleanly isolated.
  - All 5 assets padded to square canvases with 10% padding and resized to 320x320 transparent PNGs.
- **Paths**: Overwrote files in both `public/assets/armor_celestra/` and `src/assets/armor_celestra/` as `defcelestramagelv32{helmet,armor,pants,gloves,boots}.png`.
- **Logic**: Cache version bumped to `v=14` in `src/store/gameStore.js` for instant browser refresh.
- **Verification**: `npm run build` succeeds locally.

---

### ðŸŽ¨ Milestone 101: Weapon Slot Scaling & Store Compilation Fix [DEPLOYED]
- **Weapon Scaling (`src/screens/Inventory.jsx`)**:
  - Scaled up the weapon sprite image in the equipped gear slot by a factor of 1.25x (`transform: scale(1.25)`).
  - This prevents long, thin weapon sprites (like bows, swords, guns, staves) from rendering too small in the box.
- **Store Code Compilation Fix (`src/store/gameStore.js`)**:
  - Renamed the block-scoped variable `activeTitle` inside `getPlayerStats` to `activeTitleObj`.
  - This resolves a duplicate declaration compile-time syntax error on the existing `let activeTitle = ''` further down in the function.
- **Verification**: Verified that `npm run build` succeeds locally.

---

### ðŸª™ Milestone 102: Currency Consolidation (Credits to CRD) [DEPLOYED]
- **Store & Server Mechanics**:
  - Consolidated all in-game finance actions to use `crd` (representing the unified CRD currency) as the single primary currency, completely deprecating the old `credits` resource.
  - Adjusted the default player resource state to start with 5,000 CRD.
  - Migrated server-side Auction House checks, transaction charges, and mailbox claims to operate on `sv.resources.crd` instead of `credits`, adding backwards-compatible legacy migration that converts any pre-existing `credits` directly to `crd` on save load.
  - Consolidated AFK/Idle session completion rewards in `computeRewards` to return all currency gains as `crd` (combining the base and map bonus values).
- **Interface & Localization**:
  - Simplified top HUD bar and unit panels to only display the unified CRD balance.
  - Replaced all UI references, modal texts, and translations (English & Indonesian) for `Credits` or symbol references with the unified `CRD` term.
- **Verification**: Verified successfully with `npm run build` compiling without error.

---

### ðŸ§ª Milestone 103: Potion Manual Use & Auto-Potion Integration [DEPLOYED]
- **Inventory Use Button (`src/screens/Inventory.jsx`)**:
  - Rendered a "USE ITEM" button in the bag description panel for all consumable item types (potions).
- **Store Action (`src/store/gameStore.js`)**:
  - Upgraded the `useItem` store action: consuming `pot_hp` (HP Potion [S]) from the inventory bag now transfers it to the global Quick Potion slot (`player.resources.potions`), preventing the item from being wasted.
  - Warns the player that `pot_fp` (FP Potion [S]) is automatically consumed during AFK combat simulation if auto-potion is toggled ON.
- **Verification**: Successfully builds and compiles locally.

---

### âš™ï¸� Milestone 104: Ascension Arms Job Restrictions [DEPLOYED]
- **Lineage Allowed Lists (`src/store/gameStore.js`)**:
  - Restricted crafting (`craftAscensionArms`) and equipping (`equipItem`) of Ascension Arms to their matching faction lineages:
    - **Arctron**: Technician, Architect, Core Engineer, Cybermancer.
    - **Bionex**: Engineer, Mechanist, Techmaster, Overseer.
    - **Celestra**: Oracle, Celestial Oracle, Conjurer, Divine Summoner.
  - Returns an descriptive error alert if a player attempts to assemble or equip an Ascension Arm on a different job (e.g. Warrior/Ranger).
- **Grid Equipability (`src/screens/Inventory.jsx`)**:
  - Added `ascension_arms` to the `isEquipable` list so that if a player manually unequips their Ascension Arms into their bag, they can easily equip them back onto the humanoid slot from the UI.
- **Verification**: Successfully verified with local production build.

---

### ðŸ‘‘ Milestone 105: Game Title & Level Cap Alignment [DEPLOYED]
- **Game Title Sync (`index.html`, `src/screens/Auth.jsx`)**:
  - Replaced the placeholder game name "FOCUS RPG" with the official blueprint title "Rising Fantasy Chronicles".
- **Level Cap Adjustment (`src/store/gameStore.js`, `src/screens/Unit.jsx`)**:
  - Lowered the max level cap from 70 to 66 in the leveling loop check.
  - Adjusted absolute PT cap check level calculations from 70 to 66.
- **Verification**: Verified successfully with local build check.

---

### ðŸ›¡ï¸� Milestone 106: Faction HP Balancing & Eminence Shop Update [DEPLOYED]
- **HP Specification Swap (`src/data/races.json`)**:
  - Balanced base health to align with faksi resilience specifications: Bionex now has the highest base health (1200 HP and 1.25 multiplier) while Arctron base health was balanced down (750 HP and 0.9 multiplier).
  - Cleaned up strengths/weaknesses list in the JSON accordingly.
- **Eminence Shop Expansion (`src/components/NpcModal.jsx`)**:
  - Added the **Vice Eminence Set** (Helmet, Armor, Gloves, Pants, Boots, Cape priced at 75M each) to the Eminence Quartermaster NPC Set Shop.
  - Added the **Eminence Leadership Staff** (priced at 200M) to the Eminence Set pieces list.
- **Verification**: Verified successfully with local build check.

---

### âš¡ Milestone 107: Premium Booster & Potion Activation [DEPLOYED]
- **Premium Item Stat Bonuses (`src/store/gameStore.js`)**:
  - Integrated active premium boosters and potions from `player.activeBoosts` into the game stat calculations and grinding session ticks:
    - **EXP Boosters (Double/Triple)**: Multiplies EXP gains during periodic ticks and session finalization by `expBoost.mult` if active.
    - **Drop Rate Booster (+5%)**: Adds `dropBoost.pct / 100` to the grinding session item roll chances if active.
    - **ATK & DEF Potions (+25% ATK / DEF)**: Adds +25% directly to `percentAtk` and `percentDef` in `getStats` calculations if active.
- **Verification**: Successfully builds and compiles locally.

---

### ðŸ¦¸ Milestone 108: Cape NPC Sell Block & World Boss Stat Tracking [DEPLOYED]
- **Mantle/Cape Sell Restriction (`src/store/gameStore.js`)**:
  - Extended the NPC sell blocker in `sellItem` to block items with type `"mantle"` in addition to `"cape"`, ensuring all capes/boosters cannot be sold to NPCs as per blueprint rules.
- **World Boss Kill Tracking (`src/store/gameStore.js`, `src/screens/Unit.jsx`)**:
  - Added `worldBossKill: 0` to initial `combatStats` structure.
  - Incremented `worldBossKill` during grinding session completion when the target zone is not a dungeon and a stage boss is killed.
  - Rendered the live `World Boss Kill` stat counter on the character's profile statistics sheet.
- **Verification**: Verified successfully with local build check.

---

### ðŸ‘¥ Milestone 109: Persistent Friend System [DEPLOYED]
- **Store Array & Actions (`src/store/gameStore.js`)**:
  - Initialized a persistent `friends` array inside `initialPlayer`.
  - Added `addFriend(username)` store action that validates callsigns (no empty names, cannot add self, max 100 friend slots, no duplicates) and simulates random details (race, job, level, online state) for added friends.
  - Added `removeFriend(id)` store action to delete friends by ID.
- **UI Integration (`src/components/SocialModal.jsx`)**:
  - Rewrote the social window to load friends from the store dynamically.
  - Integrated the `addFriend` action with the search input and `removeFriend` with the delete button.
  - Added handlers for sending party invites (`Party`) and whisper chat popups (`Whisper`).
- **Verification**: Successfully builds and compiles locally.

---

### ðŸ”” Milestone 110: Simulated Event Notifications [DEPLOYED]
- **Tick Event Triggers (`src/store/gameStore.js`)**:
  - Inserted a periodic event notification check (0.5% chance per tick when active) inside the grinding simulator's `tick` loop.
  - Checks the player's notification preferences (`alertWorldBoss`, `alertCoreWar`, `alertDungeon`) from settings and triggers simulated in-game alerts (e.g. World Boss spawning, Core War reminder, Dungeon resets) directly in the active browser view.
- **Verification**: Successfully builds and compiles locally.

---

### ðŸ�° Milestone 111: Interactive Guild Member Management [DEPLOYED]
- **Store Actions (`src/store/gameStore.js`)**:
  - Expanded `createGuild(name)` to initialize `membersList` (containing the founder) and `applicants` (containing 2 test candidates).
  - Added `acceptApplicant(applicantId)` to move an applicant to the guild members list and update count.
  - Added `rejectApplicant(applicantId)` to remove an applicant.
  - Added `kickMember(memberId)` to remove a member.
  - Added `promoteMember(memberId)` to toggle a member's role between 'Vice Guildmaster' and 'Member'.
- **UI Integration (`src/components/GuildPanel.jsx`)**:
  - Connected the members list rendering to live store data.
  - Added kick and promote/demote buttons for the Guildmaster.
  - Rewrote the Applicants tab to show pending applicants and buttons to Accept/Reject.
- **Verification**: Successfully builds and compiles locally.

---

### ðŸ‘¹ Milestone 112: Pit Boss (World Boss) Encounters [DEPLOYED]
- **Pit Boss Spawning (`src/store/gameStore.js`)**:
  - Modified `spawnEnemy` to introduce a 15% random chance to spawn the sector's or dungeon's `pitBoss` (World Boss) instead of the normal Boss/Mob.
  - Linked the Pit Boss encounters to the customized battle logger (`ðŸ‘¹ PIT BOSS: [Name]!`) and tracked the `isPitBoss` property in the active combat state.
  - Configured successful Pit Boss elimination in combat grids to increment the player's profile `worldBossKill` count.
- **Verification**: Successfully builds and compiles locally.

---

### ðŸ“– Milestone 113: Guides & Currency Database Updates [DEPLOYED]
- **Library Guide Expansion (`src/components/LibraryModal.jsx`)**:
  - Appended detailed instructional cards explaining the **Friend / Social System**, **Guild System & Management**, **World Boss / Pit Boss Encounters**, and **Premium Boosters & Potions** to the guides panel database.
- **Currency Nomenclature Cleanup (`src/components/LibraryModal.jsx`, `src/components/NpcModal.jsx`, `src/App.jsx`, `src/components/CharacterCreate.jsx`)**:
  - Replaced all legacy references of the token term `Credits` with `CRD` inside the drop tables, inventory, warehouse, potion, and crafting sections of the Library.
  - Corrected `CREDITS BALANCE` display label in `NpcModal` to read `CRD BALANCE`.
  - Cleared legacy `credits: 10` resources initialization and assigned the starting premium balance of 10 to `nxc` (Nexus Crystal) instead.
- **Verification**: Successfully builds and compiles locally.

---

### ðŸ‘‘ Milestone 114: Eminence Set Item ID Fixes [DEPLOYED]
- **Quartermaster Shop Correction (`src/components/NpcModal.jsx`)**:
  - Replaced the invalid set piece IDs (such as `emi_helmet`, `emi_armor`, etc. and ring/amulet items) in the Eminence Quartermaster shop list with the correct IDs defined in the database (`eminence_helmet`, `eminence_armor`, `eminence_pants`, `eminence_gloves`, `eminence_boots`, `eminence_cape`, and `eminence_staff`), matching `items.json`.
- **Verification**: Successfully builds and compiles locally.

---

### ðŸ§¹ Milestone 115: Orphan Assets & Unused Scripts Cleanup [DEPLOYED]
- **Script & Backup Deletions (`src/screens/Unit_orig.jsx`, root dir)**:
  - Deleted 11 old maintenance/migration scripts from the root directory that are no longer used (`fix_arctron_stats.cjs`, `fix_savedAt.cjs`, `patch_arctron.cjs`, `patch_celestra.cjs`, `reset_everything.cjs`, `reset_final.cjs`, `reset_jobs.cjs`, `reset_race.cjs`, `reset_users.cjs`, `slice.py`, `slice2.py`).
  - Deleted the legacy screen backup file `src/screens/Unit_orig.jsx`.
- **Orphan Assets Deletions (`src/assets/`)**:
  - Wrote a custom Python analyzer (`check_orphans.py`) to trace code dependencies and locate inactive assets.
  - Safely deleted 23 unused graphic assets, including draft pilot frames, obsolete boss templates, unused shield renders, and placeholder designs, reducing clean APK footprint sizes.
- **Verification**: Successfully builds and compiles locally.

---

### ðŸ›¡ï¸� Milestone 116: Remove Hero Shop Entry Button [DEPLOYED]
- **NPC Lobby Screen Cleanup (`src/components/NpcModal.jsx`)**:
  - Completely removed the `Race Hero` (`CELESTRA HERO`, `BIONEX HERO`, `ARCTRON HERO`) / `Archon Equipment Shop` button entry card from the faction specialist lobby NPC list, preventing access to the old hero items shop layout.
- **Verification**: Successfully builds and compiles locally.

---

### ðŸŒ€ Milestone 117: Job Class & Promotion Page Migration [DEPLOYED]
- **Character screen integration (`src/screens/Unit.jsx`)**:
  - Relocated the Job Specialist Class Tree promotion and reclassing screen from the town NPC modal directly into the `CHARACTER INFO` tab (`tab === 'stats'`).
  - Added a small, styled `âš¡ JOBS & PROMOTION` button inside the `CLASS PATH` title bar.
  - Implemented the full interactive Class Promotion Tree layout inside the stats panel when the button is clicked, including tier level checks, free promotion unlocks, and 5K CRD reclasses.
  - Configured state variables and synchronization so that the tree view automatically switches to the lane corresponding to the player's current active class.
  - Added a `Back` button to return to character stats seamlessly.
- **NPC modal cleanup (`src/components/NpcModal.jsx`)**:
  - Deleted the Specialist (e.g. `COVENANT HIGH PRIEST`) button entry from the main NPC lobby dialog list.
- **Verification**: Verified successfully with local build check.

---

### âš”ï¸� Milestone 118: Game Logic & Calculation Fixes (22 Findings) [DEPLOYED]
- **`src/store/gameStore.js`**:
  - Fixed Evasion/Dodge formula: changed `+stats.evasion` to `-stats.dodge` so player dodge actually reduces enemy hit rate.
  - Fixed baseStats key alignment â€” all races/tiers now reference correct job IDs from `jobs.json` (warrior, ranger, technician, sentinel, pathfinder, etc.).
  - Smoothed EXP wall at Level 31â†’41: increments +15min/level instead of jumping from 30min to 180min.
  - Capped critical hit rate at 100% and dodge rate at 80% to prevent numerical exploits.
  - Updated healer job ID list for auto-heal skill (<35% HP trigger).
  - Implemented HP recovery for Vampire lifesteal weapon hits.
  - Activated Special PT progression for Arctron specialist classes.
  - Drop roll now scales linearly with `finalKills` count per session.
- **`src/data/baseStats.json`**: Rewrote all raceÃ—tier stat blocks to use actual job IDs from `jobs.json`.
- **`src/data/enemies.json`**:
  - Scaled Trinity Emperor (Dungeon 3 Pit Boss) HP to 150,000,000 (3Ã— regular boss).
  - Scaled dungeon trash mob HP to properly match world map equivalents.
  - Nerfed dungeon boss CRD rewards 10Ã— to prevent economy inflation.
- **`src/screens/Battle.jsx`**: PvP CP effectiveness bar now scales dynamically against max CP in targets list.
- **Verification**: Successfully builds and compiles locally.

---

### ðŸ”¤ Milestone 119: Typography Standardization â€” All Panels [DEPLOYED]
- **Files**: `src/screens/Main.jsx`, `src/screens/Ranks.jsx`, `src/screens/Ascension.jsx`, `src/App.jsx`, `src/components/NpcModal.jsx`
- **Changes**:
  - Replaced all hardcoded `fontFamily: 'monospace'` with `fontFamily: 'var(--font-mono)'` project-wide (excluding `Unit.jsx` and `Mine.jsx`).
  - Replaced `fontFamily: "'Share Tech Mono', monospace"` in `NpcModal.jsx` with `var(--font-mono)`.
  - Upgraded font sizes: `fontSize: 9` â†’ `11`, `fontSize: 10` â†’ `12` across `NpcModal.jsx`.
  - Upgraded font sizes in `Main.jsx` map panel: node labels `10` â†’ `12`, status badge `11` â†’ `12`, zone header `11` â†’ `13`, active/idle badge `11` â†’ `13`.
  - Replaced hardcoded `"'Orbitron', sans-serif"` strings with `var(--font-title)` CSS variable tokens.
- **Verification**: Successfully builds and compiles locally.

---

### ðŸ–¼ï¸� Milestone 120: Auth Page Frameless Design [DEPLOYED]
- **`src/screens/Auth.jsx`**:
  - Removed the glass card container frame from the login/register page: stripped `background`, `border`, `backdrop-filter`, `box-shadow`, `clip-path`, and `hover` effects from `.auth-card`.
  - The form elements (logo, lore button, Google sign-in, login/register tabs, input fields, submit button) now float freely and directly over the dark radial background without a bounding box.
  - All individual buttons retain their own glassmorphism/transparent styling (`.auth-lore-btn`, `.auth-native-google`, `.auth-submit`, `.auth-input` each keep their border + backdrop).
- **Verification**: Change applied locally.

---

### âš™ï¸� Milestone 121: Bionex M.E.U. & Arctron A.R.E.S. Ascension Realignment [DEPLOYED]
- **`src/data/ascensionArms.json`**:
  - Rebuilt Bionex evolution list to feature separate **Attacker** and **Defender** tracks across Lv.32, Lv.42, and Lv.55.
  - Added a locked flag (`"locked": true`) for the Lv.65 Titan-class mechas (both Attacker and Defender).
  - Renamed all Bionex evolutions to simple Attacker and Defender level classification (e.g. `M.E.U. Attacker Lv.32` and `M.E.U. Defender Lv.32`).
  - Renamed Arctron ARES evolutions to level-based classification (`ARES Lv.32`, `ARES Lv.42`, `ARES Lv.55`, `ARES Lv.65`).
  - Added a locked flag (`"locked": true`) for the Lv.65 ARES mecha (ARES Apocalypse).
- **`src/screens/Ascension.jsx`**:
  - Mapped Attacker mechas to `/assets/MEUattacklv32.png`, `/assets/MEUattacklv42.png`, `/assets/MEUattacklv55.png`, and `/assets/MEUattacklv65.png`.
  - Mapped Defender mechas to `/assets/MEUdevlv32.png`, `/assets/MEUdevlv42.png`, `/assets/MEUdevlv55.png`, and `/assets/MEUdevlv65.png`.
  - Mapped Arctron ARES mechas to `/assets/ARESlv32arctron.png`, `/assets/ARESlv42arctron.png`, `/assets/ARESlv55arctron.png`, and `/assets/ARESlv65arctron.png`.
  - Implemented locked status rendering: mechas flagged with `locked` now render a disabled crimson red button showing `ðŸ”’ LOCKED (BELUM DILIRIS)`.
- **`src/store/gameStore.js`**:
  - Aligned Bionex `ascension_arms` image resolver mappings to map new mecha IDs (`meu_atk_*` and `meu_def_*`) to their respective sprite paths.
  - Added Arctron `ascension_arms` image resolver mappings to map ARES mecha IDs (`ares_*`) to `/assets/ARESlv*arctron.png`.
- **Assets Cleanup**:
  - Processed all 8 Bionex and 4 Arctron mecha image files using the AI `rembg` background remover to cleanly erase solid backgrounds and generate flawless transparent PNG assets.
  - Removed old mecha assets (`meu_atlas.png`, `meu_goliath.png`, `meu_colossus.png`, `meu_titan.png`, and old `ares_*` files) from both `src/assets` and `public/assets` directories to eliminate workspace bloat.
- **Verification**: Local build compiled successfully.

---

### ðŸ›¡ï¸� Milestone 122: Bionex Guardian Soul Render (Lv.32) Gear Assets Replacement [DEPLOYED]
- **Assets Extraction**:
  - Cropped and extracted all 5 individual gear assets from the composite sheet reference `lv32bionexguardianrmor.jpg`.
  - Processed each cropped item using the AI `rembg` background remover to cleanly erase solid backgrounds and generate transparent PNG assets.
  - Symmetrically padded to squares, resized to 320x320, and saved to `public/assets/armor_bionex/` and `src/assets/armor_bionex/` folders.
  - Specially cropped the boots sprite (`defbionexguardianlv32boots.png`) to discard the leg/knee portion, leaving only the white boots/shoes to prevent overlaps when equipped.
- **Gear Replacements**:
  - Helmet -> `defbionexguardianlv32helmet.png`
  - Chestplate -> `defbionexguardianlv32armor.png`
  - Pants -> `defbionexguardianlv32pants.png` (replaced with the close-up High-Quality mecha 3/4 shorts reference `lv32bionexguardianpants.jpg`, with background cleanly removed using rembg to perfectly match the Specialist character layout; level 1 pants `defbionexguardianlv1pants.png` restored to original).
  - Gloves -> `defbionexguardianlv32gloves.png`
  - Boots -> `defbionexguardianlv32boots.png` (legs/knees cropped out).
- **Verification**: Local build compiled successfully.

---

### ðŸ›¡ï¸� Milestone 123: Bionex Guardian (Lv.55) Gear Assets Replacement
- **Assets Extraction & Processing**:
  - Cropped and processed `helmet`, `gloves`, `pants`, and `boots` from grid sheet `lv55guardianbionexarmor.png` using rembg and OpenCV contour noise cleaning.
  - Specially processed the `chestplate` (`defbionexguardianlv55armor.png`) from the dedicated high-resolution, thick-edged white reference `lv55guardianbionexarmochest.png`.
  - Drew solid dark grey tech-sleeves to connect the shoulders and cuffs, and ran rembg to output a solid, connected mecha body.
  - Symmetrically padded, centered, and scaled all 5 assets to maximize frame size (filling 300px/94% of the `320x320` canvas).
- **Gear Replacements**:
  - Helmet -> `defbionexguardianlv55helmet.png` (perfectly centered tiara/wings).
  - Chestplate -> `defbionexguardianlv55armor.png` (high-res solid chestplate with thick borders and dark connecting sleeves).
  - Pants -> `defbionexguardianlv55pants.png` (retains the short pants and independent golden-capped knee plates representation).
  - Gloves -> `defbionexguardianlv55gloves.png`
  - Boots -> `defbionexguardianlv55boots.png`
- **Verification**: Local build compiled successfully.

---

### ðŸ›¡ï¸� Milestone 124: Bionex Guardian (Lv.42) Gear Assets Replacement
- **Assets Extraction & Processing**:
  - Cropped and extracted `helmet`, `gloves`, and `boots` from sheet reference `lv42bionexguardiarmorsets.png`, and `chestplate` (`defbionexguardianlv42armor.png`) with tech-sleeve additions.
  - Specially processed the `pants` (`defbionexguardianlv42pants.png`) from the dedicated high-resolution, curved-waistband reference `lv42bionexguardianpants.png` for a natural and premium contour.
  - Processed using the AI `rembg` background remover and OpenCV contour-based noise filtering to guarantee transparent PNGs.
  - Symmetrically padded, perfectly centered, and maximized sizes to fit the `320x320` frame (scaled up to fill 300px/94% of the frame dimensions).
- **Gear Replacements**:
  - Helmet -> `defbionexguardianlv42helmet.png`
  - Chestplate -> `defbionexguardianlv42armor.png`
  - Pants -> `defbionexguardianlv42pants.png` (high-res with realistic curved metallic belt buckle).
  - Gloves -> `defbionexguardianlv42gloves.png`
  - Boots -> `defbionexguardianlv42boots.png`
- **Verification**: Local build compiled successfully.

---

### ðŸ›¡ï¸� Milestone 125: Bionex Faction Theme Redesign & Cache Busting
- **Theme Color Remapping**:
  - Remapped Bionex's faction colors in `index.css`: changed frame/glow color (`--neon-glow`) to deep sky blue (`#00bfff`) and titles/highlights (`--neon-secondary-1`) to vibrant gold/yellow (`#ffdd00`) matching the faction logo.
  - Refactored `Ascension.jsx` to dynamically assign UI border/accent/text-shadow colors based on faction properties rather than using hardcoded values.
- **Cache Busting**:
  - Appended version parameter `?v=2` to all evolution image sources in `Ascension.jsx` to bypass aggressive browser caching and ensure newly-cleaned transparent mecha PNGs load correctly instead of stale versions.
- **Verification**: Local build compiled successfully.

---

### ðŸ›¡ï¸� Milestone 126: Bionex Marksman (Lv.42) Gear Assets Replacement [DEPLOYED]
- **Assets Extraction & Processing**:
  - Cropped and extracted `helmet`, `armor`, `gloves`, and `pants` from sheet reference `lv42bionexmarksmansets.png` (cropping the bottom 120 pixels to discard text labels).
  - Specially processed the `boots` (`defbionexmarksmanlv42boots.png`): cropped starting Y at `220` relative to the boots box to completely exclude the red circled belt markup pen from the reference. Used a custom red color mask filter in Python to erase any remaining red border pixels.
  - Removed backgrounds using the AI `rembg` background remover and clean OpenCV contour-based noise filtering to guarantee transparent PNGs.
  - Symmetrically padded, perfectly centered, and maximized sizes to fit the `320x320` frame (scaled up to fill 300px/94% of the frame dimensions).
- **Gear Replacements**:
  - Helmet -> `defbionexmarksmanlv42helmet.png`
  - Chestplate -> `defbionexmarksmanlv42armor.png`
  - Pants -> `defbionexmarksmanlv42pants.png`
  - Gloves -> `defbionexmarksmanlv42gloves.png`
  - Boots -> `defbionexmarksmanlv42boots.png`
- **Verification**: Local build compiled successfully.

---

### ðŸŒ¿ Milestone 127: Celestra Ancient Spirit - Seraphys & Noctyrna Branches [DEPLOYED]
- **Assets Split & Background Removal**:
  - Loaded side-by-side sprite composite sheets (`AnceintSpirit-Celestra-lv32.png` to `lv65.png`) from `public/assets/References/`.
  - Wrote and executed Python script `crop_all_spirits.py` using `rembg` and Pillow:
    - Split each level image horizontally into left and right halves.
    - Left halves processed into transparent, centered, 800x800 square assets for **Seraphys** (`spirit_seraphys_*.png`).
    - Right halves processed into transparent, centered, 800x800 square assets for **Noctyrna** (`spirit_noctyrna_*.png`).
- **Ascension Arms Split Configuration**:
  - Updated `src/data/ascensionArms.json` to define two split evolution branches: **Seraphys** (HP Healer) and **Noctyrna** (Aggressor: Critical + Stun stats design).
  - Explicitly added `"locked": true` to the Level 65 entry for both branches (`spirit_seraphys_65` and `spirit_noctyrna_65`).
- **UI & Store Asset Mapping**:
  - Updated `src/screens/Ascension.jsx`'s `EVO_IMAGES` mapping to link the new evolution IDs to `/assets/spirit_*.png?v=1`.
  - Added new evolution IDs in `src/store/gameStore.js`'s `resolveItemImage` resolver so equipped items and cargo/inventory items render correct transparent PNG files.
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### â›�ï¸� Milestone 128: Auto Mining Tools & Mining Batteries Replacement [DEPLOYED]
- **Assets Extraction & Processing**:
  - Cropped and processed `AutoMiningTools.png` from `public/assets/References/` to extract 3 faction-specific automated mining tools. Backgrounds cleanly removed using `rembg`, centered, padded to squares, and saved as `public/assets/auto_mining_tool_*.png`.
  - Cropped and processed `Mining-Batteries.png` from `public/assets/References/` to extract 3 mining batteries (S, M, L). Backgrounds removed, centered, padded to squares, and saved as `public/assets/mining_battery_*.png`.
  - Mirrored existing manual tools (`mining_tool_*_rembg.png`) from `src/assets/` to `public/assets/` to enable unified static serving.
- **Items Database Updates**:
  - Added new item `tool_auto_mining` (Auto Mining Tool) to `src/data/items.json` for 150,000 CRD.
  - Updated `pot_mining_battery_s`, `pot_mining_battery_m`, and `pot_mining_battery_l` image paths to use new local paths `/assets/mining_battery_*.png`.
- **NPC Shop UI Improvements**:
  - Integrated the new `tool_auto_mining` item into the Mining Supplies vendor shop in `NpcModal.jsx`.
  - Added `img` configurations to all battery shop items in `NpcModal.jsx` to render their newly cropped battery icons directly in the NPC supplier list view.
- **Dynamic Asset Resolution**:
  - Updated `resolveItemImage` in `src/store/gameStore.js` to dynamically return faction-specific mining tools (both standard pickaxes and auto mining tools) in the inventory/cargo screens.
  - Updated `Mine.jsx` to select the active mining tool sprite (`toolImg`) based on whether the player owns `tool_auto_mining` or falls back to the manual tool.
  - Enforced a tool requirement check in `Mine.jsx` prior to deployment: players must own either the standard mining tool or the auto mining tool to deploy miner.
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### ðŸ“¦ Milestone 129: Monster Drops Material Assets Templating [DEPLOYED]
- **Assets Slicing & Background Removal**:
  - Sliced reference sheet `monster-drops-A-D.png` from `public/assets/References/` into 5 equal vertical parts. Cleaned background with `rembg`, centered, squared, and saved as `public/assets/items/drop_item_a.png` through `drop_item_e.png`.
  - Sliced reference sheet `monster-drops-E-H.png` from `public/assets/References/` into 5 equal vertical parts. Cleaned background with `rembg`, centered, squared, and saved as `public/assets/items/drop_item_f.png` through `drop_item_j.png`.
  - Sliced reference sheet `monster-drops-I-J.png` from `public/assets/References/` into 2 equal vertical parts. Cleaned background with `rembg`, centered, squared, and saved as `public/assets/items/drop_item_k.png` and `drop_item_l.png`.
- **Items Database Mappings**:
  - Registered 12 new material items (`mat_drop_a` through `mat_drop_l`) in `src/data/items.json`.
  - Provided placeholder names, emojis, standard material descriptions, level requirements, and local image paths (`/assets/items/drop_item_*.png`) for all 12 drops.
  - Aligned rarity classes: `mat_drop_a` & `b` (Common), `mat_drop_c` & `d` (Uncommon), `mat_drop_e` & `f` (Rare), `mat_drop_g` & `h` (Epic), `mat_drop_i` & `j` (Legendary), and `mat_drop_k` & `l` (Mythic).
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### ðŸ�† Milestone 130: Special Boss Event HUD & Holographic Modal Integration [DEPLOYED]
- **Assets Processing**:
  - Cropped and processed `boss-event1.png` from `public/assets/References/` to strip backgrounds using `rembg`, center, pad, and resize to 512x512 pixels. Saved as `/assets/boss_event_1.png` in both `public` and `src` asset directories.
- **Floating HUD Trigger**:
  - Added a floating event badge (`[ðŸ�† EVENT LIVE]`) to the top-right section of [Main.jsx](file:///c:/projects/focus-rpg/src/screens/Main.jsx) adjacent to the location pill. Engineered responsive neon glows and scale hover micro-animations.
- **Holographic Modal Dashboard**:
  - Created [EventModal.jsx](file:///c:/projects/focus-rpg/src/components/EventModal.jsx) to serve as a high-fidelity cyberpunk console dashboard.
  - Programmed a neon-orange container pulse and a vertical scanning sweeping line overlay (`event-scan-bar`) with custom CSS keyframe animations.
  - Centered and floated the `boss_event_1.png` asset with the standard `heroFloat` animation pattern.
  - Outlined active buff details (+50% EXP / +20% CRD) and special mythic drop associations (`mat_drop_k`/`l`).
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### ðŸŽ¨ Milestone 131: Event Modal Typography & Aesthetic Alignment [DEPLOYED]
- **Typography Standardization**:
  - Replaced standard sans-serif font calls in [EventModal.jsx](file:///c:/projects/focus-rpg/src/components/EventModal.jsx) with `Oxanium` (slanted/italicized sci-fi display font) for all headers, subtitle tags, event descriptions titles, and the action button.
  - Replaced standard descriptions and list detail fonts with `Rajdhani` (flat/condensed typography) set to `fontWeight: 600` and `fontSize: 13.5px` with a matching line height of `1.45` for enhanced readability.
  - Formatted the mythic reward item titles with `Chakra Petch` (italicized, blocky sci-fi font).
- **Color & Size Alignment**:
  - Unified all highlight text and primary tags to use a consistent premium gold hue (`#ffb700` and `#ffd600`) and structured text shadows.
  - Re-scaled headers (`14px`/`15px`) and content labels (`10px`/`12px`) for perfect alignment.
  - Wrapped inline keywords with standard `<strong>` HTML tags instead of markdown `**` tags to ensure proper bolding in description blocks.
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### ðŸŽ¨ Milestone 132: Event Modal Text Scaling & Bottom Nav Alignment [DEPLOYED]
- **Event Modal Font Enlargement**:
  - Scaled up all typography sizes inside [EventModal.jsx](file:///c:/projects/focus-rpg/src/components/EventModal.jsx) to fix readability issues (enlarged headings to `16px`/`18px`, card descriptions to `15.5px`, buff values to `15px`, and item names to `14px`).
  - Increased the holographic boss image preview panel dimensions (height expanded to `220px`) and up-scaled the boss mecha sprite to `190px` height.
- **Bottom Navigation Layout Fixes**:
  - Modified [BottomNav.jsx](file:///c:/projects/focus-rpg/src/components/BottomNav.jsx) to shorten the character tab label from `CHARACTER` to `CHAR` (bringing it in line with `ASC` and `T-MINE`).
  - Styled all bottom navigation tab labels using `Oxanium` (slanted/italicized, bold, size `10.5px`), and removed the old hardcoded word break logic (`<wbr />` / conditional wrapping) to guarantee labels render as single, clean, slanted words.
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### âš™ï¸� Milestone 133: Map 1 Monster & Boss Stats Calibration [DEPLOYED]
- **Database Calibration (`src/data/enemies.json`)**:
  - Re-calibrated Leveling Map 1 (Lumora Fields, Lv. 1-12) statistics to align with new gameplay progression rules:
    - **Puffling**: HP: 300 â†’ `77`, ATK: 20 â†’ `37`, DEF: 10 â†’ `11`.
    - **Moss Hopper**: HP: 600 â†’ `141`, ATK: 30 â†’ `42`, DEF: 18 â†’ `15`.
    - **Leaf Boar**: HP: 1000 â†’ `458`, ATK: 45 â†’ `84`, DEF: 28 â†’ `53`.
    - **Twig Imp**: HP: 1800 â†’ `280`, ATK: 65 â†’ `57`, DEF: 40 â†’ `29`.
    - **Lumora Behemoth (Boss)**: HP: 500000 â†’ `5800`, ATK: 150 â†’ `271`, DEF: 100 â†’ `188`.
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### âš™ï¸� Milestone 134: Map 2 Stats Calibration & Enemy Double Hit Combat Mechanic [DEPLOYED]
- **Database Calibration (`src/data/enemies.json`)**:
  - Re-calibrated Leveling Map 2 (Sylvaris Wilds, Lv. 13-25) statistics to align with new gameplay progression rules:
    - **Fangclaw**: HP: 3000 â†’ `687`, ATK: 80 â†’ `127`, DEF: 50 â†’ `85`.
    - **Thornmaw**: HP: 5000 â†’ `953`, ATK: 100 â†’ `180`, DEF: 65 â†’ `128`. Added `"doubleHitChance": 2` (Aggressive 2%).
    - **Sylvan Wolf**: HP: 8000 â†’ `1160`, ATK: 130 â†’ `271`, DEF: 80 â†’ `188`.
    - **Vine Stalker**: HP: 12000 â†’ `1310`, ATK: 160 â†’ `404`, DEF: 100 â†’ `264`.
    - **Sylvan Fanglord (Boss)**: HP: 2500000 â†’ `6300`, ATK: 280 â†’ `352`, DEF: 180 â†’ `238`. Added `"doubleHitChance": 3` (Aggressive 3%).
- **Double Hit Combat Mechanic (`src/store/gameStore.js`)**:
  - Refactored the enemy combat turn phase to encapsulate attack actions into a `performEnemyAttack` helper.
  - Added support for checking a mob's `doubleHitChance` attribute (in percentage) to trigger a second attack in the same turn.
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### âš™ï¸� Milestone 135: Map 3 Stats Calibration & Aggressive Rule Memory [DEPLOYED]
- **Database Calibration (`src/data/enemies.json`)**:
  - Re-calibrated Leveling Map 3 (Ferrum Expanse, Lv. 26-38) statistics to align with new gameplay progression rules:
    - **Iron Wasp**: HP: 35000 â†’ `1456`, ATK: 290 â†’ `615`, DEF: 185 â†’ `350`. Added `"doubleHitChance": 4` (Aggressive 4%).
    - **Steel Hound**: HP: 18000 â†’ `1612`, ATK: 200 â†’ `615`, DEF: 130 â†’ `350`. Added `"doubleHitChance": 5` (Aggressive 5%).
    - **Scrap Golem**: HP: 25000 â†’ `1754`, ATK: 240 â†’ `1433`, DEF: 155 â†’ `558`.
    - **Machawarden**: HP: 50000 â†’ `1909`, ATK: 350 â†’ `2194`, DEF: 220 â†’ `678`.
    - **Iron Juggernaut (Boss)**: HP: 10000000 â†’ `7280`, ATK: 500 â†’ `615`, DEF: 320 â†’ `350`. Added `"doubleHitChance": 6` (Aggressive 6%).
- **Rule Book Integration (`.agents/AGENTS.md`)**:
  - Added project vocabulary definition specifying that any "aggressive" mob/boss specification maps to `doubleHitChance` property in enemy data.
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### âš™ï¸� Milestone 136: Map 4 Stats Calibration [DEPLOYED]
- **Database Calibration (`src/data/enemies.json`)**:
  - Re-calibrated Leveling Map 4 (Pyraxis Crater, Lv. 39-52) statistics to align with new gameplay progression rules:
    - **Infernox**: HP: 70000 â†’ `2059`, ATK: 450 â†’ `3505`, DEF: 280 â†’ `812`.
    - **Flame Fiend**: HP: 100000 â†’ `2220`, ATK: 520 â†’ `5660`, DEF: 330 â†’ `956`.
    - **Lava Beetle**: HP: 140000 â†’ `3386`, ATK: 600 â†’ `6637`, DEF: 380 â†’ `1002`.
    - **Magma Hound**: HP: 200000 â†’ `2313`, ATK: 700 â†’ `7473`, DEF: 450 â†’ `1363`.
    - **Pyraxis Overlord (Boss)**: HP: 50000000 â†’ `9805`, ATK: 850 â†’ `2558`, DEF: 550 â†’ `722`. Added `"doubleHitChance": 10` (Aggressive 10%).
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### âš™ï¸� Milestone 137: Map 5 Mobs & Boss Stats Calibration [DEPLOYED]
- **Database Calibration (`src/data/enemies.json`)**:
  - Re-calibrated Leveling Map 5 (Trinity Nexus, Lv. 53-66) statistics to align with new gameplay progression rules:
    - **Trinity Sentinel**: HP: 300000 â†’ `3855`, ATK: 850 â†’ `13877`, DEF: 550 â†’ `1350`.
    - **Core Phantom**: HP: 450000 â†’ `2621`, ATK: 950 â†’ `19744`, DEF: 650 â†’ `1555`. Added `"doubleHitChance": 8` (Aggressive 8%).
    - **Nexus Harbinger**: HP: 650000 â†’ `2073`, ATK: 1100 â†’ `35104`, DEF: 750 â†’ `2273`.
    - **Flux Avatar**: HP: 900000 â†’ `10600`, ATK: 1250 â†’ `4090`, DEF: 850 â†’ `859`.
    - **Trinity Overlord (Boss)**: HP: 250000000 â†’ `11565`, ATK: 1500 â†’ `7867`, DEF: 900 â†’ `1049`. Added `"doubleHitChance": 15` (Aggressive 15%).
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### âš™ï¸� Milestone 139: EventModal Typography Consistency with Unit.jsx [DEPLOYED]
- **Typography Alignment (`src/components/EventModal.jsx`)**:
  - Replaced all `Oxanium` font references with `Orbitron` to match Unit.jsx platform standard (no italic on headings).
  - Updated `fontSize` values to align with Unit.jsx scale: labels â†’ 10-11px, values â†’ 12-13px, headings â†’ 16-18px.
  - Standardized label colors to `#8a94a3` (matching Unit.jsx inactive/label color).
  - Made all primary/value colors faction-aware via `factionColors` map (`arctron: #ff5222`, `bionex: #ffd600`, `celestra: #00e5ff`).
  - Replaced `Chakra Petch` for reward names â†’ `Orbitron` 12px.
  - Replaced `var(--font-mono)` on LIVE badge â†’ `Orbitron`.
- **Floating Widget Fix (`src/screens/Main.jsx`)**:
  - Replaced `var(--font-mono)` (unverified CSS variable) with `Orbitron` on LIVE badge.
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### âš™ï¸� Milestone 138: T-MINE Guardian Stats Calibration & Floor Reorganization [DEPLOYED]
- **Database Calibration (`src/data/enemies.json`)**:
  - Re-calibrated Trinity Mine (`miningGuardians`) guardian statistics and reorganized floor assignments:
    - **Sentry Dementor (1F)**: HP: 1.000.000 â†’ `11.815`, ATK: 1.350 â†’ `8.959`, DEF: 900 â†’ `1.097`. Dodge updated to `20%`.
    - **Borg Dementor (2F)**: HP: 1.800.000 â†’ `13.105`, ATK: 1.500 â†’ `16.004`, DEF: 1.000 â†’ `1.555`. Added `"doubleHitChance": 20` (Aggressive 20%).
    - **Ork Dementor**: Dipindah dari `4F` â†’ `3F`. HP: 5.000.000 â†’ `14.305`, ATK: 1.950 â†’ `29.769`, DEF: 1.300 â†’ `2.068`. Added `"doubleHitChance": 20` (Aggressive 20%).
    - **Ghost Dementor**: Dipindah dari `5F` â†’ `4F`. HP: 8.000.000 â†’ `14.630`, ATK: 2.200 â†’ `29.769`, DEF: 1.500 â†’ `2.170`. Added `"doubleHitChance": 20` (Aggressive 20%).
    - **Mutation Dementor**: Dipindah ke `5F`. HP: 3.000.000 â†’ `19.676`, ATK: 1.700 â†’ `39.558`, DEF: 1.150 â†’ `1.900`. Added `"doubleHitChance": 20` (Aggressive 20%).
    - **Kaelgorath (6F Boss)**: Tidak berubah.
- **Floor Reorganization (`src/screens/Mine.jsx`)**:
  - Updated `MINE_FLOORS` array to reflect new floor assignments (Ork â†’ 3F, Ghost â†’ 4F, Mutation â†’ 5F).
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### âš™ï¸� Milestone 140: Dungeon Stats Calibration & PitBoss System Removal [DEPLOYED]
- **Database Calibration (`src/data/enemies.json`)**:
  - Hapus seluruh `pitBoss` dari semua dungeon (Dungeon-1, 2, 3) â€” fitur ini tidak digunakan di platform.
  - Hapus seluruh `mobs` array dari semua dungeon â€” dungeon bersifat boss-only.
  - **Dungeon-1 (Echo Burrow)**: `minLevel` tetap `30`. Boss Burrow King: HP: 2.000.000 â†’ `9.330`, ATK: 400 â†’ `1.910`, DEF: 250 â†’ `636`. Ditambah `doubleHitChance: 10` (Aggressive 10%).
  - **Dungeon-2 (Infernal Forge)**: `minLevel`: 50 â†’ `40`. Boss Inferno Colossus: HP: 10.000.000 â†’ `12.255`, ATK: 800 â†’ `11.107`, DEF: 500 â†’ `1.197`. Ditambah `doubleHitChance: 15` (Aggressive 15%) dan `dodge: 15`.
  - **Dungeon-3 (Trinity Core Chamber)**: `minLevel`: 65 â†’ `55`. Boss Trinity Guardian: HP: 50.000.000 â†’ `17.772`, ATK: 1.500 â†’ `40.052`, DEF: 900 â†’ `1.818`. Ditambah `dodge: 15` dan `stun: 10`.
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.

---

### âš™ï¸� Milestone 141: T-MINE Guardian Ability Overhaul & Global Passive Combat Mechanics [DEPLOYED]
- **Database Calibration (`src/data/enemies.json` â€” `miningGuardians`)**:
  - Semua guardian 1Fâ€“5F disamakan base stats: HP: `11.815`, ATK: `8.959`, DEF: `1.100`.
  - Setiap floor memiliki ability unik:
    - **1F Sentry Dementor**: `dodge: 11` â€” ada peluang 11% player miss menyerang.
    - **2F Borg Dementor**: `stun: 11` â€” ada peluang 11% guardian skip serangan player.
    - **3F Ork Dementor**: `selfHeal: 11` â€” guardian recover 11% max HP saat HP < 50%.
    - **4F Ghost Dementor**: `doubleHitChance: 11` â€” ada peluang 11% guardian serang 2x.
    - **5F Mutation Dementor**: Gabungan semua ability (dodge + stun + selfHeal + doubleHitChance masing-masing 11%).
- **Global Passive Combat Mechanics (`src/store/gameStore.js` â€” `computeRewards`)**:
  - Ditambahkan pembacaan 4 passive ability dari data musuh (berlaku untuk World Map, Dungeon, dan Mining Guardian):
    - **`dodge`** (enemy dodge %): Mengurangi effective DPS player terhadap musuh. `playerDps *= (1 - dodge/100)`.
    - **`stun`** (stun chance %): Mengurangi effective DPS player karena ada probabilitas serangan player di-skip. `playerDps *= (1 - stun/100)`.
    - **`selfHeal`** (self heal %): Menambah effective HP musuh (model: musuh recover 11% HP 1x saat HP < 50%). `effectiveHp = hp * (1 + selfHeal/200)`.
    - **`doubleHitChance`** (double hit %): Menambah effective DPS musuh terhadap player. `enemyDps *= (1 + doubleHitChance/100)`.

- **Mining Encounter Simulation (`src/screens/Mine.jsx` — `handleStartMining`)**:
  - Simulasi encounter mining diperbarui untuk memperhitungkan keempat passive ability guardian di atas pada kalkulasi `ttkPlayer` dan `ttkEnemy`.
- **Verification**: Verified React build (`npm run build`) compiles clean with no warnings.


---

### 🚀 Milestone 142: Arctron ARES Siege Multiplier & Celestra Shrine Layout Calibration [DEPLOYED]
- **Arctron ARES Siege Kit Multiplier (`src/data/ascensionArms.json` & `src/store/gameStore.js`)**:
  - Implemented **Opsi B (Percentage-based Siege Kit Multipliers)** matching RF Online Accretia Siege Kit progression:
    - **ARES Lv.32 (`ares_x`)**: `+20% Attack Power Booster` (`atkPercent: 20`).
    - **ARES Lv.42 (`ares_nemesis`)**: `+40% Attack Power Booster` (`atkPercent: 40`).
    - **ARES Lv.55 (`ares_dominator`)**: `+55% Attack Power Booster` (`atkPercent: 55`).
    - **ARES Lv.65 (`ares_apocalypse`)**: `+65% Attack Power Booster` (`atkPercent: 65`).
  - Updated `craftAscensionArms()` to store `atkPercent` and `defPercent` in crafted equipment `bonus` objects.
  - Added global passive checking in `totalAtk` computation to apply the active `atkPercent` multiplier dynamically whenever an ARES weapon is equipped.
- **Celestra Shrine & Sanctuary Layout Optimization (`src/components/AscensionSpiritShopModal.jsx` & `src/screens/Ascension.jsx`)**:
  - Resolved the right-clipping (`ketrim / kepotong kanan`) issue of **Seraphys** and **Noctyrna** sprites in the `SHRINE OF SPIRITS` modal and `SANCTUARY` showcase.
  - Replaced the rigid `gridTemplateColumns: 120px 1fr` layout with a responsive, stacked vertical structure featuring a centered horizontal selection pill bar (`AVAILABLE SPIRITS`) above the main container (`MAIN PANEL`).
  - Updated `Seraphys` & `Noctyrna` sprite rendering style to `width: '100%', maxWidth: 320, height: 320, margin: '0 auto', display: block` across both `AscensionSpiritShopModal.jsx` and `Ascension.jsx`, guaranteeing 100% centered, frameless 2.5D display on all mobile viewport widths without clipping.
- **Verification**: Verified React build (`npm run build`) compiles cleanly with zero syntax or layout errors.


---

### 🎨 Milestone 145: UI Aesthetics Tweaks & Live Event Badge Relocation [DEPLOYED]
- **Aesthetic Refinements (`src/index.css`)**:
  - Maintained original font-sizes (`13px` for `.focus-pill` and `16px` for `.deploy-btn`) to preserve legibility, but strictly reduced padding attributes to remove bulkiness and save screen space.
  - Applied padding reduction sweeps across `.hud-pill`, `.location-pill`, and `.promo-glass-btn` to ensure all UI elements look sleeker and less intrusive.
- **Bottom Navigation Layout (`src/components/BottomNav.jsx`)**:
  - Reduced top and bottom padding (`padding: 5px 4px 6px`) to compress the bottom navigation panel's vertical footprint.
- **HUD Optimization (`src/screens/Main.jsx`)**:
  - Relocated the floating `[🏆 EVENT LIVE]` widget from the top-right to the top-left (`top: 68px, left: 16px`) to prevent it from overlapping with the location pill and clean up the aesthetic view of the dashboard.
- **Verification**: Verified React build compiles clean with no warnings and UI is properly spaced.


---

### ðŸš€ Milestone 146: Mission Control Terminal Refactor [DEPLOYED]
- **HUD Restructuring (`src/screens/Main.jsx`)**:
  - Consolidated the floating `Location Pill`, `Event Live Badge`, and `Deploy Unit Row` directly into the `Focus Session` panel.
  - This unifies all mission-related activities (Location info, Duration, Target Zone, and Deploy action) into a single cohesive "Mission Control Terminal" to enhance the adventure roleplay immersion and declutter the main HUD.



---

### =Ø€ï¿½ Milestone 147: M.E.U. Data Migration & Blueprint Hangar UI [DEPLOYED]
- **RFDB Data Migration (src/data/ascensionArms.json)**:
  - Extracted M.E.U data and mapped Attacker/Defender parts.
- **Ascension UI Overhaul (src/screens/Ascension.jsx)**:
  - Rebuilt Bionex evolution tree into tabbed layout with Blueprint Loadouts.
  - Fixed CSS filtering and restored uncropped Defender Lv42 image.


---

### ðŸš€ Milestone 148: Bionex Dynamic Stats & Data Cleanup [DEPLOYED]
- **Data Cleanup**: Cleaned up M.E.U. parsing script to correctly isolate Goliath and Catapult parts, removing glitchy ghost parts.
- **Dynamic MEU Stats UI**: Removed hardcoded ATK/HP/CRIT and implemented real-time calculation of all equipped spare parts (PT, Def, Min-Max Atk, Masteries, Elemental Res, Boost).
- **Blueprint Accordion**: Redesigned the spare parts list into a clean, collapsible accordion layout per user specification.
- - - 
 
 
 
 # # #   =Ø.Ý  M i l e s t o n e   1 4 9 :   C e l e s t r a   A s c e n s i o n   S p i r i t   S y s t e m 
 
 -   * * A n i m u s   R e a v e r   M e c h a n i c s * * :   I m p l e m e n t e d   ' S h r i n e   o f   S p i r i t s '   w h e r e   p l a y e r s   b u y   S p i r i t   R e a v e r s   t o   s u m m o n   S e r a p h y s   o r   N o c t y r n a . 
 
 -   * * G r o w t h   S y s t e m * * :   A s c e n s i o n   S p i r i t s   l e v e l   u p   l i n e a r l y   u s i n g   C R D .   S t a t s   d y n a m i c a l l y   s c a l e   p e r   l e v e l   i n s t e a d   o f   b u y i n g   i n d i v i d u a l   p a r t s . 
 
 -   * * B a l a n c i n g * * :   L e v e l   s c a l i n g   a d j u s t e d   s o   L e v e l   5 5   S p i r i t   s t a t s   m i r r o r   R F   O n l i n e ' s   L e v e l   4 0 - 4 5   A n i m u s .   M a x   l e v e l   s e t   t o   6 5 . 
 
 -   * * U I   &   L o r e   C l e a n u p * * :   A d j u s t e d   A s c e n s i o n   U I   f o r   C e l e s t r a   ( S a n c t u a r y   t a b )   a n d   p u r g e d   a l l   r e f e r e n c e s   t o   ' A n i m u s '   i n   f a v o r   o f   ' A s c e n s i o n   S p i r i t ' . 
 
 - - - 
 
 
 
 # # #   =Ø.Ý  M i l e s t o n e   1 5 0 :   C e l e s t r a   S h o w c a s e   &   U n s e a l   M e c h a n i c s   [ D E P L O Y E D ] 
 
 -   * * S a n c t u a r y   S h o w c a s e * * :   R e s t o r e d   t a r g e t   s t a t u s   p r e v i e w   c a r d s   f o r   L v   3 2 ,   4 2 ,   5 5 ,   a n d   6 5   i n   t h e   S a n c t u a r y   t a b . 
 
 -   * * S h r i n e   U n s e a l   S y s t e m * * :   A d d e d   l e v e l   c a p s   t o   A s c e n s i o n   S p i r i t s .   P l a y e r s   m u s t   n o w   p u r c h a s e   U n s e a l   C r y s t a l s   ( V e t e r a n ,   M a s t e r ,   A s c e n s i o n )   t o   b r e a k   t h r o u g h   L v   3 2 ,   4 2 ,   a n d   5 5   c a p s . 
 
 

---

### ⚙️ Milestone 151: Arctron ARES Siege Kit Shop & Assembly Mechanics [DEPLOYED]
- **A.R.E.S. Siege Kit Material Purchasing (`src/store/gameStore.js` & `src/screens/Ascension.jsx`)**:
  - Implemented the actual in-game purchasing of the individual **Siege Kit items** per level in the A.R.E.S. ASSEMBLY SHOP tab:
    - **Lv.32** — **Siege Kit** (`5,000,000 CRD`)
    - **Lv.42** — **Advanced Siege Kit** (`100,000,000 CRD`)
    - **Lv.55** — **Shining Siege Kit** (`500,000,000 CRD`)
    - **Lv.65** — **Adv. Shining Siege Kit** (`2,000,000,000 CRD` - Locked)
  - Created `buySiegeKit()` store action to deduct the corresponding CRD cost and store the acquired item ID into the player's new persistent inventory state: `player.ownedSiegeKits`.
- **Hangar Assembly Requirements check (`src/store/gameStore.js` & `src/screens/Ascension.jsx`)**:
  - Refactored ARES upgrade check in `craftAscensionArms()`: evolution upgrades now cost **0 CRD** (free assembly) but strictly require the corresponding Siege Kit item to be owned in `player.ownedSiegeKits`.
  - Re-labeled and updated upgrade buttons on the Hangar tab: if the material is not owned, it displays `BUTUH MATERIAL: [Siege Kit Name]` and disabled upgrade.
- **Verification**: Verified React build (`npm run build`) compiles cleanly with zero warnings or runtime bugs.

---

### ⚙️ Milestone 152: Faction Crafting Drop Items Refactor & Asset Sync [DEPLOYED]
- **Monster Drop Items Database Update (`src/data/items.json`)**:
  - Renamed drop items `mat_drop_f` through `mat_drop_l` to represent specific mecha components based on their visual designs:
    - `mat_drop_f` -> **Plasma Ignition Core** (Rare, Power Source)
    - `mat_drop_g` -> **Zero-Flux Encryption Chip** (Epic, Accessories)
    - `mat_drop_h` -> **Kinetic Rotor Core** (Epic, Boosters/Capes)
    - `mat_drop_i` -> **Gravity Nullifier Base** (Legendary, Flight Boosters)
    - `mat_drop_j` -> **Singularity Core Matrix** (Legendary, Heavy Armor/Shield)
    - `mat_drop_k` -> **Tear of Nexus Catalyst** (Mythic, Amulets/Rings)
    - `mat_drop_l` -> **Nova Star Catalyst** (Mythic, Ultimate Weapons)
  - Updated all associated item descriptions to reflect their specific roles in faction crafting.
- **Physical Assets Renaming (`public/assets/items/`)**:
  - Renamed the PNG assets on disk to match the clean naming standard (e.g. `drop_item_f.png` -> `plasma_ignition_core.png`, etc.) and synchronized the `image` fields in `items.json` accordingly.
- **Verification**: Verified React build (`npm run build`) compiles cleanly with no missing asset warnings.

---

### 🔧 Milestone 142: M.E.U. RFDB Stats Integration & Spirit Showcase UI Redesign [DEPLOYED]
- **`src/data/ascensionArms.json` — Bionex M.E.U. Per-Part RFDB Stats**:
  - **Goliath (defender)**: Full RFDB stats per all 6 parts (Head/Upper/Lower/Arms/Arms2/Options), Lv.30–Lv.80, Beelzebub/Baphomet tiers included. Fields: `def`, `attM`, `defM`, elemental resists (`fire`, `water`, `soil`, `wind`), `minAtk`, `maxAtk`, `boostCharge`, `boostSpeed`.
  - **Catapult (attacker)**: Added missing high-level entries (Lv.71/72/73/74/75/76/77/78/80 — Beelzebub + Baphomet tiers) to all 6 parts.
  - **Evolutions**: Added `Lv.75 Attacker` and `Lv.75 Defender` tiers (`meu_atk_75`, `meu_def_75`) with RFDB-sourced ATK/HP values.
- **`src/screens/Ascension.jsx` — Celestra Spirit Showcase UI Redesign**:
  - Replaced static grid layout with interactive glass-card + neon-glow design.
  - Added spirit type tabs (Seraphys / Noctyrna) with active glow state.
  - Added level selector tabs (Lv.32 / 42 / 55 / 65) — only one level shown at a time.
  - Spirit card uses gradient neon border, `backdrop-filter: blur`, radial background glow behind sprite.
  - Stats values displayed with `text-shadow` fluorescent glow effect.
  - Locked spirit levels show dimmed sprite + lock message.
  - Quick-compare bottom cards for both spirits with current level.
- **Build**: Verified `npm run build` compiles cleanly.
---

### ?? Milestone 153: Nginx SSL, Lazy Loading, and NPC UI Overhaul [DEPLOYED]
- **Nginx SSL Configuration (ix_nginx.conf)**:
  - Configured SSL for the 
ip.io domain to ensure secure connections and avoid routing errors on the server.
- **AuditorRoom Lazy Loading (AuditorRoom.jsx)**:
  - Implemented lazy loading for image assets in the Auditor Room and filtered map data to prevent memory overload during rapid rendering.
- **Agent Communication Rules (AGENTS.md)**:
  - Added strict rules forbidding agents from forcing the user to read .md files directly. Agents must summarize all plans in the chat explicitly.
- **Enhancement Master NPC UI Overhaul (NpcModal.jsx)**:
  - Removed Rate and Level floating text from the orbital ring, moving them to a dedicated stats preview section.
  - Refactored the enhancement orbit to use a perfect 3-slot triangular layout for Arcanite, Divine Crest, and Lucky Relic.
- **Master Artisan Crafting NPC Overhaul (NpcModal.jsx)**:
  - Removed all separate tabs (Weapon Smith, Ore Refinement, Arcanite Synthesis, Legendary Forge).
  - Implemented a unified 5-slot circular UI with a single dropdown recipe/blueprint selector.
  - Re-mapped the existing gameStore.js logic seamlessly so that unused material slots intelligently hide depending on the recipe requirements.

---

### ?? Milestone 154: Auditor Room Crafting Simulator Layout [DEPLOYED]
- **Responsive UI Fixes (AuditorRoom.jsx)**:
  - Implemented horizontal swipe layouts (overflowX: 'auto' and 
owrap) to the tabs and sub-tabs.
  - Implemented .no-scrollbar across all browsers via index.css.
  - Re-architected grid columns to use dynamic minimum width scaling minmax(min(100%, 280px), 1fr).
- **Crafting Simulator Clone (AuditorRoom.jsx)**:
  - Completely rewrote the 	ab === 'crafting' interface to perfectly replicate the 
fdatabase.net/crafting/ 3-column UI layout.
  - **Left Filter Panel**: Added search, mock mastery slider, and race icons.
  - **Center Grid Panel**: Transformed into a 5x4 slot grid (20 items per page). Selected items highlight automatically. "Operation" button securely triggers the openDefModal JSON Editor for admin configuration.
  - **Right Details Panel**: Added detailed item rendering, mock materials placeholders, and a success rate formula table matching the classic RF visual aesthetic.

---

### ?? Milestone 155: Hotfix Auditor Crafting UI [DEPLOYED]
- **Bug Fixes (AuditorRoom.jsx)**:
  - Fixed broken image paths for Race logos by using direct imports (rctronLogo, ionexLogo, celestraLogo).
  - Added a visual fallback for materials without images (displays the first 8 characters of the item's name inside the box).
  - Removed the "Operation" button.
  - Refactored the grid item onClick to immediately invoke openDefModal and setSimItem, streamlining the admin workflow (one-click edit).

### ?? Milestone 35: Material Database Overhaul & Auditor Room Consistency [DEPLOYED]
- **Auditor Room Consistency**: Re-aligned the Enhancement tab layout to match the Crafting tab logic precisely (3 slots, specific target selection, accurate Arcanite filtering, and dynamically changing titles). Purged UI remnants of RF Online Talics.
- **Material DB Scrub**: Removed legacy Favor Talic and Ignorance Talic from items.json to fully finalize the proprietary material base.
- **Local Material Assets Generation**: Replaced external RF Online hotlinks with AI-generated, high-fidelity 2.5D Mecha Anime style images for all Ore and Shard grades (Ignis, Virel, Kryos, Zephra, Umbrix) across Common, Rare, and Epic tiers. Tinted systematically via Python color matrix. Data structure updated to strictly use local /assets/materials/... paths.

### ?? Hotfix: Material Background & Tint Calibration [DEPLOYED]
- **Background Removal**: The previous AI-generated material assets contained a fake checkerboard background which caused the Python script to tint them as solid color blocks. Ran 
embg on the user's reference sprite sheet (	opisshard-bottomisore.png) to extract pure alpha shard and ore.
- **Re-Generation**: Re-applied the element color tint matrix and grade glow to the true alpha sprites, resolving the opaque square issue and restoring the intended transparent crystal aesthetic for all 30 materials.

### ? Milestone 36: Neon Sprite Preservation System [DEPLOYED]
- **Vite Build Optimization**: Updated ite.config.js to set ssetsInlineLimit: 0, completely preventing Vite from downscaling or converting high-res sprite images into base64 blobs, which was destroying thin 1-2px neon details.
- **CSS Image Rendering Policies**: Applied image-rendering: pixelated and crisp-edges onto the Noctyrna sprite in Ascension.jsx to force the browser to maintain pixel sharpness when scaling down the 700px image to the 120px container bounds.
- **Custom Glow Injection**: Built custom nested drop-shadow CSS filters (#a855f7 and #7c3aed) specifically for Noctyrna, and paired it with a deep-black (#0a0014) container background to amplify the glow and contrast. This prevents the semi-transparent neon from being washed out by surrounding bright UI elements.

### ?? Hotfix: Noctyrna Lv.65 Sprite Bounding Box [DEPLOYED]
- **Issue**: The spirit_noctyrna_65.png image felt too small in the UI compared to Seraphys because it had a 702x702 square canvas with massive transparent padding on the left and right. This caused it to hit the maxWidth: 85% CSS constraint before filling the container height.
- **Fix**: Wrote a Python script to scan the alpha channel and tightly crop the image to the actual pixel bounds (401x674). It now scales correctly and fills the vertical height of the container just like Seraphys.

### ?? Hotfix: Noctyrna Visual Scaling [DEPLOYED]
- **Issue**: After cropping the bounding box, Noctyrna still felt visually smaller than Seraphys on the main Ascension display card. This is because Noctyrna's character design is more slender, so even when it hits the same 320px bounding limits, it has less 'visual bulk' than Seraphys.
- **Fix**: Applied a CSS 	ransform: scale(1.2) specifically to the Noctyrna sprite on the main display card. This artificially boosts its size by 20% so it feels just as imposing as Seraphys without altering the underlying grid layout or image file.

### ?? Hotfix: Target Specificity for Noctyrna Neon Glow [DEPLOYED]
- **Issue**: The previous CSS update indiscriminately targeted all instances of 
octyrna, causing lower-level versions (Lv.32, 42, 55) to receive the intense drop-shadow glow and the scale(1.2) transform, resulting in bloated / swollen sprites ("gajah bengkak").
- **Fix**: Restricted the .game-sprite-noctyrna CSS class, 	ransform: scale(1.15), and dark background injection strictly to  nimusKey === 'noctyrna' && lv === 65. Removed the heavy brightness/contrast filters from index.css to make the glow much thinner ("tuipis") as requested.


---

### 🔧 Milestone 156: Fix Missing Sprite Paths for Ascension & Spirit Modals [DEPLOYED]
- **Image Path Corrections (`src/screens/Ascension.jsx` & `src/components/AscensionSpiritShopModal.jsx`)**:
  - Restored broken image path references for ARES (Arctron), M.E.U. (Bionex), and Spirit (Celestra) assets to their correct organized subfolders (`/assets/arctron/`, `/assets/bionex/`, and `/assets/celestra/`).
  - Fixed fallback path mappings to prevent broken image placeholders on compiled builds.
- **Verification**: Verified React build compiles cleanly (`npm run build`).


---

### 🔧 Milestone 157: Fix Missing Gear Images, Reorganize Faction Accessories, Filter Duplicates & Fix Staff Matching Bug [DEPLOYED]
- **Auditor Room Image Mappings (`src/screens/AuditorRoom.jsx`)**:
   - Fixed a logic bug where generic path resolution (`genericPath`) for weapons, shields, armors, and accessories was never assigned to `preview`.
   - Added assignment `if (genericPath) preview = genericPath;` at the end of the image resolution block to restore all missing gear images.
- **Faction Accessories Reorganization (`src/screens/AuditorRoom.jsx` & `server.js` & `src/store/gameStore.js`)**:
   - Automatically filters out faction-specific amulets and rings from the faction-specific sub-tabs under the Gears tab, merging them into the unified `Accessories` sub-tab.
   - Implemented `resolveGearFile` in the backend (`server.js`) to parse mecha item IDs dynamically and write direct saves (`/api/audit/save_item_direct`) or draft publishes (`/api/audit/publish_draft`) to their respective faction gear database JSON files (`arctron.json`, `bionex.json`, `celestra.json`, `accessories.json`), regardless of which tab they are saved from.
- **Duplicate Gear Filtering (`src/screens/AuditorRoom.jsx`)**:
   - Added name-based duplicate filtering in `getActiveArray()` for all mecha equipment categories (weapons, shields, accessories, and armor pieces) in the crafting and enhancement database pickers, preventing items with identical names/levels (like shared staves or bows) from showing up multiple times.
- **Celestra Arcanist Staff Matching Fix (`src/screens/AuditorRoom.jsx` & `server.js` & `src/store/gameStore.js`)**:
   - Fixed a bug where Celestra Arcanist staves (containing `_cor_arc_` in their IDs) were matched as Arctron weapons (due to the presence of `_arc_` in `_cor_arc_`).
   - Added exclusion rules `!idStr.includes('_cor_arc_')` and `!idLower.includes('_cor_arc_')` to all Arctron `_arc_` matching logic in the frontend filter, backend file resolver, and accessory resolver.
- **Armor Sets Lineage Expansion (`src/screens/AuditorRoom.jsx` & `server.js`)**:
   - Expanded `flattenGears` to split each mecha armor set piece (Helmet, Armor, Pants, Gloves, Boots) into separate entries for each of the faction job class paths:
     - **Celestra** (4 paths * 5 tiers = 20 of each piece): `sentinel` (Warrior), `pathfinder` (Ranger), `oracle` (Mage), and `arcanist` (Mage).
     - **Bionex** (4 paths * 5 tiers = 20 of each piece): `guardian` (Warrior), `marksman` (Ranger), `engineer` (Ranger/Marksman), and `psion` (Mage).
     - **Arctron** (3 paths * 4 tiers = 12 of each piece): `warrior` (Warrior), `ranger` (Ranger), and `technician` (Technician).
   - This correctly exposes all unique sets (52 sets, 260 pieces) in the Auditor Room with their corresponding unique sprite images (e.g. mapping Bionex Engineer to Marksman asset path, and Celestra Arcanist to Mage asset path).
   - Added support in `server.js` (`save_item_direct` and `publish_draft` endpoints) to map updates to these job-specific items back to their parent set's `stats` object in the database JSON files.
- **Mythic Level 65 Gears Cleanup (`src/data/gears/arctron.json` & `bionex.json` & `celestra.json`)**:
   - Deleted all mythic level 65 (suffix `_5`) mecha weapons and shields from the faction JSON databases since they do not have sprite assets implemented yet.
   - Kept/restored level 66 armor sets (`set_cor_5` for Celestra and `set_bio_5` for Bionex) since their corresponding helmet, armor, pants, gloves, and boots sprites are fully present on disk.
- **Game Store Weapon Mappings Hotfix (`src/store/gameStore.js`)**:
   - Fixed a bug in the in-game weapon image resolver where Bionex Engineer (`engineer`) and Celestra Arcanist (`arcanist`) mecha weapons resolved to generic sword sprites instead of their respective gun/staff sprites.
   - Updated `isCaster` and `isRanger` checks in `resolveItemImage` to look at both `playerJob` and item ID patterns (`_eng_`, `_mar_`, `_ran_`, `_pat_` for guns/bows, and `_psi_`, `_ora_`, `_cor_arc_` for staves).
- **Verification**: Verified React build compiles cleanly (`npm run build`).

---

### 🔧 Milestone 158: Fix Auditor Room Gear Pagination Clamping & Implement Live Game Data Sync [DEPLOYED]
- **Auditor Room Gear Pagination Fix (`src/screens/AuditorRoom.jsx`)**:
   - Increased the `PAGE_SIZE` specifically for the `Gears` tab in the Master Console / Auditor Room to `250` (up from `100`).
   - This ensures all 128 mecha gear items (including weapons, shields, and the 100 job-specific armor pieces) for Bionex and Celestra fit entirely on the first page, preventing the level 66 sets (Genesis and Elysian) and parts of level 55 sets from being cut off or hidden on Page 2.
- **Mecha Gear Stats Sync (`server.js`)**:
   - Implemented `syncGearToGameGears(gearPieceId, stats)` which translates metadata gear IDs (e.g. `set_cor_1_helmet_sentinel`) to active character game item IDs (e.g. `helmet_armorset_celestra_lv1`) and updates the `bonus` property directly inside `celestra_gears.json`, `bionex_gears.json`, or `arctron_gears.json`.
   - Integrated this sync call into both the direct save route (`/api/audit/save_item_direct`) and the draft publishing route (`/api/audit/publish_draft`) for category `gears`.
- **Items Tab Armor Set Image Path Fix (`src/screens/AuditorRoom.jsx`)**:
   - Fixed broken mecha armor images in the Items tab by adding string replacement rules in `formatRows` to map `/assets/armor_celestra/` and `/assets/armor_bionex/` to their active locations (`/assets/celestra/` and `/assets/bionex/`).
- **Database Enhance/Crafting Editors Picker Fix (`src/screens/AuditorRoom.jsx`)**:
   - Disabled the name-based duplicate filtering check `split(' (')[0]` for armor pieces (helmet, armor, pants, gloves, boots) in `getActiveArray()`.
   - This ensures that class-specific variants (e.g. Guardian, Marksman, Psion) that share the same base name are not filtered out, allowing all 75 Bionex pieces, 75 Celestra pieces, and 60 Arctron pieces to be selectable in the Enhancement and Crafting database editors.
- **Bionex Specialist/Engineer Job Tree Alignment (`src/data/bionex_gears.json` & `server.js`)**:
   - Fixed a bug where the newly created Bionex Engineer mecha armor sets were missing the `techmaster` (Tier 3) and `overseer` (Tier 4) job classes in their restrictions, which caused high-level Bionex Specialist players to not see their armor sets.
   - Updated all 100 Bionex mecha items' job arrays in `bionex_gears.json` to exactly match their path subclasses: Guardian (`["guardian", "centurion", "protector", "imperator"]`), Marksman (`["marksman", "revenant", "deadeye", "predator"]`), Engineer (`["engineer", "mechanist", "techmaster", "overseer"]`), and Psion (`["psion", "esper", "ascendant", "transcendent"]`).
- **Verification**: Verified React build compiles cleanly (`npm run build`).

---

### 🔧 Milestone 159: Remove Celestra Ascension Panel Frame & Align Spirit Cards with Character View [DEPLOYED]
- **Celestra Faction Ascension Frame Removal (`src/screens/Ascension.jsx`)**:
  - Removed the outer container classes (`glass-panel cyber-panel panel-celestra`), border, and box-shadow styles specifically when the active player's faction is Celestra.
  - Adjusted the outer container side padding from 16px to 8px for Celestra, providing a cleaner look while maximizing horizontal screen space.
  - Injected custom horizontal offsets (left/right padding/margin of 8px) into internal text elements (headers, tabs, active spirit stats block) to align cleanly without touching the screen edges.
- **Celestra Tone Color Matching (`src/screens/Ascension.jsx` & `src/components/AscensionSpiritShopModal.jsx`)**:
  - Updated Celestra's accent and border colors from Indigo (`#8b00ff`) to Orchid Purple (`#a855f7`) to match the color theme used for character portraits in the unit stats view.
- **Spirit Card Sprite Bounding, Rune & 3D Grid Alignment (`src/screens/Ascension.jsx` & `src/components/AscensionSpiritShopModal.jsx`)**:
  - Remapped the milestone cards and shop details panels to use a `1px solid ${colors.border}24` border and `radial-gradient` background.
  - Injected the rotating SVG rune and a 3D floor perspective grid underneath the spirit characters.
  - Sized the spirit image element to `height: 298px` (width `auto`) and wrapped it in a floating animation container (`heroFloat 5.4s ease-in-out infinite`) with drop-shadow filters matching the character stats view exactly.
- **Verification**: Verified React build compiles cleanly (`npm run build`).

---

### 🎨 Milestone 160: Celestra Faction Design Unification (All Screens) [DEPLOYED]
- **Problem**: Three conflicting "Celestra" color palettes existed in the codebase, causing visual inconsistency across screens:
  - `index.css` CSS vars used `#d000ff` (harsh electric magenta) + gold secondary (`#e8c07a`)
  - `Main.jsx` WorldMapModal used `#00e5ff` (cyan — completely wrong faction color)
  - `EventModal.jsx` used `#00e5ff` (cyan)
  - `NpcModal.jsx` used `#9b4dff` + `#c9aeff` (different purple variant)
  - `CharacterCreate.jsx` used `#9b4dff` + gold secondary gradient
  - `Battle.jsx` RACE_COLORS used `#d000ff`
  - Only `Unit.jsx` and `Inventory.jsx` already used the correct tokens (`#a855f7`, `#d9acff`)
- **Fix**: Unified all Celestra faction colors to match `Unit.jsx`'s established design language:
  - **`src/index.css`** `[data-faction="celestra"]`: `--neon-glow` → `#a855f7`, `--neon-secondary-1` → `#d9acff` (lavender), `--neon-secondary-2` → `#8188c2` (muted indigo), `--bg-color` → `#07061a`, updated border/grid colors to match.
  - **`src/screens/Main.jsx`**: Fixed `activeColor.celestra` from `#00e5ff` → `#a855f7` (WorldMapModal node selection, deploy button, sector badge).
  - **`src/screens/Battle.jsx`**: Fixed `RACE_COLORS.celestra` from `#d000ff` → `#a855f7` (war leaderboard faction bar).
  - **`src/components/NpcModal.jsx`**: `primary` → `#a855f7`, `light` → `#d9acff`, glow/border RGBA updated to match.
  - **`src/components/CharacterCreate.jsx`**: `primary` → `#a855f7`, `dark` → `#7e22ce`, `light` → `#d9acff`, `secondary` gradient → purple (`#a855f7` → `#7e22ce`), `onSecondary` → `#f5e8ff`.
  - **`src/components/EventModal.jsx`**: `celestra.primary` → `#a855f7`, glow RGBA updated.
- **Cascade effect**: All screens using `var(--neon-glow)` under `data-faction="celestra"` automatically update — including EXP bar, timer glow, combat stats, battle log border, focus card ring, `--neon-secondary-1` timer ring stroke (from gold to lavender).
- **Also included in this batch** — `AuditorRoom.jsx` armor dedup fix: Restored name-based deduplication for armor categories (helmet/armor/pants/gloves/boots) in `getActiveArray()`, stripping `(Lineage)` suffix before seen-set check. This was removed in commit `cdfc339` and caused 3 identical-looking armor cards per piece (Warrior/Ranger/Technician variants all sharing the same image).
- **Verification**: CSS variables confirmed live in browser (`--neon-glow: #a855f7`, `--neon-secondary-1: #d9acff`, `--neon-secondary-2: #8188c2`, `--bg-color: #07061a`).

- **Additional files fixed (second scan)**: `Unit.jsx` rune gold→`${fp}38`; `Ascension.jsx` + `AscensionSpiritShopModal.jsx` rune gold→`${colors.border}38`; `PrologueModal.jsx` celestra `#d000ff`→`#a855f7`; `PilotSprites.jsx` CelestraSprite glow `#d000ff`→`#a855f7`. Total 11 files unified.

---

### 🛠️ Milestone 161: Inventory Tooltip Clipping Fix & Header Spacing [DEPLOYED]
- **Problem**: On the GEARS screen, tooltip popup from the (i) indicator on top-row equip slots (helmet, amulet1, amulet2, ascension_arms) was clipped by `game-container`'s `overflow: hidden`. Tooltip used `bottom: '110%'` (opens upward) but top-row slots had no room above → visually truncated.
- **Fix (`src/screens/Inventory.jsx`)**:
  - Added `TOP_ROW_SLOTS = new Set(['helmet', 'amulet1', 'amulet2', 'ascension_arms'])` constant.
  - Tooltip positioning now flips direction: top-row slots use `top: '110%'` (opens downward, clears container), all other slots keep `bottom: '110%'` (opens upward).
  - Header `padding` adjusted from `'12px 16px'` → `'16px 16px 12px'` — extra 4px top breathing room so "GEAR & INVENTORY" title is no longer cramped against the top edge.

---

### 🛠️ Milestone 162: Arctron Technician Armor Sets Normalization [DEPLOYED]
- **Problem**: Arctron technician gear sprites (`defarctrontechnicianlv*` armor, helmet, pants, boots) were rendering very small in-game and in the auditroom. This occurred because multiple files were saved with horizontal border guides and multiple mecha components (width 576), causing `objectFit: contain` to shrink them down to a fraction of the gear slot size.
- **Fix**:
  - Processed all 20 `defarctrontechnician` asset files in `public/assets/arctron/`.
  - Wrote a python normalization script that zeroed out the top and bottom 8 rows of the alpha channel (stripping horizontal line guides), cropped the mecha parts to their combined bounding box, padded them to square with a 10% safety margin, and resized them to 320x320 using LANCZOS.
  - Bumped the Arctron armor sprite cache-busting version from `?v=5` to `?v=6` in `src/store/gameStore.js` to force client browsers and PWAs to fetch the updated, clean square-padded sprites immediately.
- **Verification**: Verified all 20 assets are transparent, centered, and exactly 320x320. Local client build succeeds.

---

### 🛠️ Milestone 163: Celestra Bow Weapon Sprites Normalization [DEPLOYED]
- **Problem**: Celestra bow weapon sprites (`defallfactionslv*bow.png`) were rendering very small (kecil) in the gear slots and had an ugly black background inside their bounding boxes. This was because the original assets were drawn on solid black blocks, which caused `objectFit: contain` to scale the entire black block down inside the slot, making the bows look tiny and dark.
- **Fix**:
  - Reverted the bows to their original, unique mecha shapes (preserving design identity).
  - Wrote and executed `scratch/clean_bows_threshold.py` to process the 4 original bow assets in `public/assets/weapons/`:
    - Applied a color threshold filter (`max(R,G,B) < 28`) to set the black background pixels (both the outer border and the enclosed space between the bow string and limbs) to fully transparent.
    - Tight-cropped the image to the actual mecha bow boundaries.
    - Enhanced contrast by **1.5x** (making colors like the Level 32 red look incredibly vibrant / "cetar").
    - Enhanced sharpness by **2.0x** to make outlines and textures pop out clearly.
    - Padded the cropped content to a square canvas with a **6%** safety margin (matching other weapon styles) and resized to 320x320 using LANCZOS.
  - Bumped the bow asset cache-busting query parameter in `src/store/gameStore.js` to `?v=3` to force client browsers and PWAs to load the clean transparent assets immediately.
- **Verification**: Verified all 4 bow files have transparent backgrounds (dark pixels reduced by ~85% on Level 55), are centered, fill the slot correctly, and exactly 320x320. Local client build succeeds.


---

### 🛠️ Milestone 165: Material Ore Icon Redesign — Slim Elegant Crystal Ore Style
- **Problem**: The raw ore icons in `public/assets/materials/` (used in Database Craft Editor, Cargo, and crafting UIs) had a fat, noisy rock pile shape ("ginuk2 mbladrah") that did not match the sleek, elegant aesthetic of the newly redesigned shards.
- **Fix**:
  - Regenerated 5 base rarity ore images (Common, Uncommon, Rare, Legendary, Mythic) using OpenRouter (google/gemini-3.1-flash-image) with a new **slender crystal cluster** design featuring:
    - **Slender crystal structure** — tall diamond-faceted crystals embedded inside a rock matrix
    - **Thin black outline** — clean outlines defining all facet edges
    - **Minimalist premium aesthetic** — flat stylized 2D game icon style matching the shards
    - **Rarity badge** — small circular badge with letter (C/U/R/E/L/M) in the top-left corner
  - Epic ore created programmatically by hue-shifting the Rare ore (blue) to deep violet (280 degrees hue) due to a safety filter block on the "epic" prompt.
  - Processed all raw images through `rembg` background removal, tight-crop, pad to square (6% margin), and resize to 320×320.
  - Replicated each base rarity ore to all 5 element variants (ignis, virel, kryos, zephra, umbrix) — **36 files total** updated.
  - Bumped ore cache-busting version in `src/data/items.json` from `?v=7` to `?v=8` (45 references updated).
- **Verification**: Verified all 36 ore files are 320×320 transparent PNGs. Local client build succeeds.




### Milestone 166: AuditorRoom Material Card Bottom Strip Fix [DEPLOYED]
- **Problem**: Shard/ore material cards in the AuditorRoom Crafting tab showed a blank bottom strip because `_level` is only computed for items without a preview image (the level resolution block is skipped when `item.image` is set). Both the LV label and the right-side path label were empty for all material-type items.
- **Fix** (`src/screens/AuditorRoom.jsx`):
  - LV label now falls through to `item.level` as final fallback, showing e.g. `LV.1`, `LV.30`, `LV.50` for Common/Rare/Epic shards & ores.
  - Right-side label: when no path badge exists, renders `item.rarity` abbreviated (COMM, RARE, EPIC, LEGE, MYTH) in gray instead of nothing.


### Milestone 167: Excel Import/Export System di AuditorRoom [DEPLOYED]
- **Fitur baru**: AuditorRoom sekarang punya dua tombol di toolbar atas:
  - **Download Template** - generate file .xlsx berisi 5 sheet (ITEMS, GEARS, MOBS, DROPS, SELL_PRICES) pre-filled dengan data eksisting
  - **Import Excel** - upload file .xlsx yang sudah diisi, otomatis merge/update ke semua JSON tanpa redeploy
- **server.js**: tambah xlsx import, dua endpoint GET /api/audit/excel_template dan POST /api/audit/import_excel
- **AuditorRoom.jsx**: state xlsxStatus, handler download+import, toolbar strip Excel I/O di bawah tab buttons
- **Drop table baru**: Sheet DROPS menambah field mob.drops[] ke enemies.json (struktur baru)
- **Dependency baru**: xlsx@0.18.5

### Milestone 168: main.jsx BASE Tab Design Alignment ke unit.jsx Style [DEPLOYED]
- **Tujuan**: BASE tab (main.jsx) terlihat inconsistent vs CHAR tab (unit.jsx) yang lebih elegant
- **Perubahan main.jsx**:
  - Tambah color tokens: activeColor (faction primary), accentColor (faction lighter), screenBg (per-race radial gradient)
  - Bionex color fix: #ffd600 -> #3b82f6 (sama dengan unit.jsx)
  - Semua label warna #7ab0d0 teal -> #8a94a3 neutral grey
  - Screen background: pakai screenBg radial gradient per race
  - avatarRing: border faction-colored
  - Title badge + job subtitle: pakai accentColor
  - ATK value: activeColor; HP value: accentColor
  - Arena grid overlay: cyan -> white opacity rendah

### Milestone 169: NpcModal Sprite Fix + Unit.jsx Temporal Dead Zone Bug Fix [DEPLOYED]
- **Bug ditemukan**: Unit.jsx punya useEffect (paper doll calibration) yang referensi player?.race/job/gender di dependency array SEBELUM const player = useGameStore() dideklarasi. Ini ReferenceError temporal dead zone (TDZ) yang bikin Vite HMR failed to reload Unit.jsx dan PilotSprites.jsx.
- **Fix Unit.jsx**: Pindah const player = useGameStore() (dan useGameStore hooks lainnya) ke ATAS sebelum useEffect — sehingga player sudah ada ketika dependency array dievaluasi.
- **Fix NpcModal.jsx**: Hero sprite di class tree view (specialist subView) sebelumnya selalu render tier1 job sprite dari lane yang aktif. Sekarang: kalau player tier > 0 dan sedang di lane yang sama, tampilkan player.job sprite (tier-appropriate — Bionex tier3+ otomatis tampil titan_pilot/railgun_elite). Lane lain: tetap tampil tier1 sprite sebagai preview.

### Milestone 170: SPRITE_CALIBRATIONS Refactor ke File Terpisah [DEPLOYED]
- **Masalah**: SPRITE_CALIBRATIONS (plain object constant) di-export dari PilotSprites.jsx yang juga export React components — bikin Vite Fast Refresh incompatible warning, menyebabkan setiap edit PilotSprites.jsx trigger full page reload bukan hot update.
- **Fix**: Pindah SPRITE_CALIBRATIONS ke src/data/spriteCalibrations.js (file data murni, bukan component). PilotSprites.jsx sekarang hanya export React components + hooks -> Fast Refresh berjalan normal. Unit.jsx diupdate import SPRITE_CALIBRATIONS langsung dari src/data/spriteCalibrations.js.

### Milestone 171: Unit.jsx Celestra Mage Path Tab Overflow Fix [DEPLOYED]
- **Bug**: Tab MAGE PATH tidak muncul di Job Tree (Unit.jsx) pada layar mobile. Celestra punya 4 lane tabs (Warrior/Pathfinder/Summoner/Mage), tapi container flex dengan `minWidth: 100` per tab menyebabkan 4×100=400px melebihi lebar layar 375px. Tab MAGE tersembunyi di luar viewport (scrollable tapi tanpa scrollbar visible karena `no-scrollbar` class).
- **Fix** (`src/screens/Unit.jsx`): `minWidth: 100` → `minWidth: 70` dan `padding: '8px 6px'` → `padding: '8px 4px'`. Hasil: 4×70=280px, muat di layar mobile 375px — semua 4 tab terlihat.

### Milestone 172: Main.jsx APK Blank Screen — ReferenceError screenBg/activeColor/accentColor [HOTFIX — DEPLOYED IMMEDIATELY]
- **Bug kritis**: APK blank screen setelah login. Root cause: Antigravity's commit (a1dd28b) memindahkan deklarasi `screenBg`, `activeColor`, `accentColor` ke dalam `WorldMapModal()` (line 103-105) tapi LUPA mendeklarasikan ulang variabel-variabel ini di dalam `Main()`. Main() tetap menggunakan ketiga variabel tersebut (line 832, 863, 870, 875, 926, 930) tapi tanpa deklarasi lokal. Di desktop Chrome (non-strict bundle), undeclared variable = `undefined` (silent, background jadi transparan). Di Android WebView (strict mode), undeclared variable = `ReferenceError` → React tree unmount → blank screen.
- **Fix** (`src/screens/Main.jsx`): Tambah deklarasi `activeColor`, `accentColor`, `screenBg` di dalam `Main()` setelah `const race = ...` (line 431).

### Milestone 174: Material Ore & Shard Background Removal + Cache Bump [DEPLOYED]
- **Problem**: Semua ore images (`*_ore.png`) punya background **hitam pekat** — rembg dari sesi sebelumnya gagal karena background gelap. Shard images (`*_shard.png`) punya background **putih** opak. Keduanya tampil sebagai kotak berwarna di game UI.
- **Fix** (`public/assets/materials/`): Python PIL script — replace near-black pixels (R/G/B < 30) → alpha 0 untuk ores; replace near-white pixels (R/G/B > 228) → alpha 0 untuk shards. Crop ke bounding box konten, pad 6%, resize ke 320×320, compress PNG. File size turun drastis: 1–3MB → 95–150KB per file. Original files di-backup ke `_backup_orig/` (tidak di-commit).
- **Cache bust** (`src/data/items.json`): `?v=8` → `?v=9`, 90 referensi diupdate.
- **Note**: Shard processing ditemukan masalah setelah deploy — frost/glow effect terhapus. Diperbaiki di M175.

### Milestone 175: Shard Frost Preservation Fix [DEPLOYED]
- **Problem**: M174 shard processing pakai global threshold `R>228 AND G>228 AND B>228 → alpha=0` yang juga menghapus semi-transparent frost/glow pixels (alpha 1–254) karena RGB-nya juga terang (white).
- **Root Cause**: Backup shard files sudah punya alpha channel dari rembg (frost = semi-transparent, bukan fully opaque). Script lama tidak membedakan alpha=255 (background) vs alpha<255 (frost) saat apply threshold.
- **Fix** (`public/assets/materials/*_shard.png`): BFS flood-fill dari seed opaque pixels yang bright — hanya menghapus fully opaque (alpha=255) background pixels yang connected. Semi-transparent frost (alpha 1–254) tidak disentuh sama sekali. Common shard kini preserves 470K frost pixels vs 111K background removed.
- **Cache bust** (`src/data/items.json`): `?v=9` → `?v=10`, 90 referensi diupdate.

### Milestone 176: Shard Aspect Ratio Fix — Anti-Gendut [DEPLOYED]
- **Problem**: Semua shard portrait (ratio 0.73–0.80, lebih tinggi dari lebar) dipaksa resize ke 320×320 square → horizontal stretch → tampil melebar/gendut di AuditorRoom.
- **Root Cause**: `out.resize((320, 320), Image.LANCZOS)` tidak mempertahankan aspect ratio. Shard portrait + forced square = melebar.
- **Fix** (`public/assets/materials/*_shard.png`, kecuali `common_shard` — user sudah ganti sendiri): Resize dengan fit-within 320×320 maintaining aspect ratio, lalu pad ke 320×320 canvas transparan (center-aligned). Content kini 238–256px wide × 320px tall.
- **Cache bust** (`src/data/items.json`): `?v=10` → `?v=11`, 90 referensi diupdate.

### Milestone 177: Common Shard — Black BG Removal dari Backup User [DEPLOYED]
- **Source**: `_backup_orig/common_shard.png` (1184×896, fully opaque, background hitam) — user mengganti file ini sebagai referensi art baru.
- **Fix**: BFS flood-fill dari edge hapus background hitam (R+G+B < 35), crop ke content bbox (817×807, ratio=1.01 nearly square), fit-within 320×320 maintaining aspect ratio → 320×316.
- **Note**: Gem shape asli user adalah nearly square (bukan portrait seperti shard lain). Jika tetap terlihat "gendut" relatif terhadap shard lain, itu karena art-nya memang square — perlu artwork dengan diamond lebih tinggi/ramping.
- **Cache bust** (`src/data/items.json`): `?v=11` → `?v=12`.

### Milestone 178: Common Shard — rembg + Fit-Center [DEPLOYED]
- **Fix**: Backup `_backup_orig/common_shard.png` diproses dengan rembg (AI background removal) terlebih dahulu, menghasilkan alpha channel yang proper (frost 164K semi-transparent pixels). Setelah rembg, crop → content 538×716 (ratio=0.75, portrait — slim seperti shard lain), fit-within 320×320 → 240×320 centered.
- **Cache bust** (`src/data/items.json`): `?v=12` → `?v=13`.

### Milestone 173: Paper Doll Broken Image & Scaling Fixes + APK Hydration Safety [DEPLOYED]
- **Bug 1 (Broken Image)**: Weapon and Shield sprites on the Paper Doll threw 404 broken image icons because \PilotSprites.jsx\ incorrectly used a hardcoded fallback string if \item.image\ was null. 
- **Fix 1 (\PilotSprites.jsx\)**: Imported \
esolveItemImage\ from \gameStore.js\ to dynamically resolve accurate weapon/shield URLs, fixing the broken image bug.
- **Bug 2 (Misaligned/Scaled Armor)**: The user reported armor/pants/boots were "pating pecototan" (messy/out of place) on the Celestra Warrior.
- **Fix 2 (\spriteCalibrations.js\)**: Deleted erroneous random coordinates for \helmet, armor, pants, boots, gloves\ for \celestra_warrior_male\ which were causing extreme downscaling.
- **Fix 3 (\PilotSprites.jsx\)**: Updated \
enderLayer()\ to automatically assign \	op: 0, left: 0, width: 100%\ default style to all body composite layers to perfectly overlay the base sprite.
- **Fix 4 (\PilotSprites.jsx\)**: Segregated styling rules using an \isStandalone\ flag to ensure weapons and shields (which are not composites) still receive center-weighted default coordinates.
- **Fix 5 (\App.jsx\)**: Hardened \player.inventory\ hydration mapping with a null/truthy check (\i && raceMap[i.race]\) to prevent silent sparse-array TypeErrors that crash the Android WebView (blank screen) upon login.


### Milestone 174: Old Save Migration Crash Fix (Main.jsx) [DEPLOYED]
- **Bug**: Older accounts (like \cel-war\) experienced a blank screen on login, while new accounts (\celes-war-m\) worked fine.
- **Root Cause**: The transition from a 10-Sector structure to the new 5-Sector map (Milestone 5) caused old saves with out-of-bounds \selectedMapIdx\ or \sector\ values to crash when \Main.jsx\ tried to access \enemies.sectors[sectorIdx].name\. The \enemy\ object became \undefined\, triggering a \TypeError\ that unmounted the React tree.
- **Fix**: Added bounds-checking \Math.max(0, ...)\ and a fallback mechanism (\if (!enemy) enemy = enemies.sectors[0]\) in \Main.jsx\ to ensure the UI always gracefully defaults to Map 1 (Lumora Fields) if the save data contains invalid/stale map indexes.


### Milestone 180: Ore Image Processing — Solid Texture, Legendary Size, Common Gray [DEPLOYED]
- **Problem 1 (holes)**: Previous ore processing (M174 global threshold, then rembg/BFS attempts) created transparent holes in ore interior texture — crevice pixels were being mistakenly removed.
- **Root Cause**: Ore art uses pure #000000 for background AND for interior dark shadows/crevices that form connected paths to the edge. BFS with any non-zero tolerance floods through crevices into interior. rembg also misclassifies dark interior as background.
- **Fix**: Ultra-tight BFS (`sum==0`, only remove exact [0,0,0] pixels from edges). Interior crevice pixels like [2,2,0], [0,2,1] (sum≥1) act as natural flood blockers, keeping them opaque. Interior isolated black patches (630 px total, orphaned from bg) stay opaque. All 6 ores now show solid crystalline texture without transparent gaps.
- **Problem 2 (legendary size + hidden text)**: Legendary ore backup (2263×1446) had "Legendary / L" text watermark baked into the right side of the image (gold text on black bg). BFS kept text opaque (gold ≠ black), extending bounding box width → fit-within-320 only scaled to 320×206. Text also remained visible as floating gold letters.
- **Fix**: After BFS, apply connected-component filter (`scipy.ndimage.label`): keep only the largest opaque component (ore body = 1,730,624 px = 99%), remove isolated components (text letters: 14,944 px + 3,161 px + tiny orphans). Without text bloating bbox, ore rescales to 320×257 — same height range as other ores. No cropping needed.
- **Problem 3 (common ore too white)**: Common ore backup is bright white/silver (avg lum=195.2). User wants "abu metalik" — dirty gray metallic like rough stone.
- **Fix**: Strong grayscale blend (80% desaturate) + cool gray tint (slight blue channel) + 65% brightness reduction + 1.2x contrast. White highlights → medium blue-gray (148,152,165); shadows → dark blue-gray (74,76,83). Now looks like rough metallic stone.
- **Cache bust** (`src/data/items.json`): `?v=13` → `?v=14`, 90 references updated.

### Milestone 181: AuditorRoom Arcanite Badge — Show Type Name Instead of Rarity [DEPLOYED]
- **Problem**: Enhance tab Arcanites subtab menampilkan "RARE" untuk semua arcanite — tidak informatif karena semua arcanite rarity-nya rare.
- **Fix** (`src/screens/AuditorRoom.jsx` badge strip): Detect arcanite (`item.name.includes('Arcanite')`), extract type prefix ("Fury Arcanite" → "FURY"), map ke warna khas per tipe: Fury=#f59e0b, Ruin=#ef4444, Spirit=#a855f7, Vital=#22c55e, Guard=#3b82f6, Precision=#e5e7eb, Agility=#06b6d4, Focus=#f97316. Ore/shard/core lainnya tetap tampilkan rarity name (COMMON/UNCOMMON/etc.).

### Milestone 179: AuditorRoom Material Badge — Rarity Label Fix [DEPLOYED]
- **Problem**: Badge strip di bawah setiap item card di craft editor menampilkan LV.X COMM/RARE/EPIC/... untuk semua items termasuk materials (shards/ores) yang tidak punya konsep level bermakna.
- **Fix** (src/screens/AuditorRoom.jsx line ~1286): Tambah branch if (isMat) — material items kini tampilkan rarity name lengkap (COMMON, UNCOMMON, RARE, EPIC, LEGENDARY, MYTHIC) dengan rarity color (gray/green/blue/purple/gold/red), centered. Gear items tetap LV.X + PATH seperti semula.

### Milestone 175: Profile Pic Fix (Main.jsx) [DEPLOYED]
- **Bug**: The avatar ring in the BASE tab was stacking all equipped gears (Paper Doll) into a 36x36 bubble, resulting in a squished/broken image icon if gears were missing or too detailed.
- **Fix**: Added \showGears={false}\ and \upperBodyOnly={true}\ to the \PilotSprite\ call inside \Main.jsx\ so the profile pic only shows the clean base character headshot across all factions.


### Milestone 176: Male-Specific Gear AI Generation [DEPLOYED]
- **Generation**: Utilized AI Image Generator to create 5 hyperrealistic 2.5D anime mecha gear assets (Helmet, Armor, Pants, Boots, Gloves) specifically for the Celestra Male Warrior Lv1.
- **Processing**: Used a new Python script (\process_composite.py\) to strip backgrounds without cropping the bounding box, preserving perfect 320x320 alignment.
- **Integration**: Updated \gameStore.js\ (\
esolveItemImage\ & \
esolveArmorSetImage\) and \PilotSprites.jsx\ to intelligently detect \playerGender\ and route Male Celestra Warriors to a new isolated asset directory: \public/assets/celestra/male/\ using the \_male.png\ suffix, ensuring the original default assets remain 100% untouched.

### Milestone 182: DragonBones Integration & Legacy Paper Doll Cleanup [DEPLOYED]
- **Legacy Cleanup**:
  - Deleted the legacy [spriteCalibrations.js](file:///c:/projects/focus-rpg/src/data/spriteCalibrations.js) containing old absolute coordinate offsets.
  - Removed `PaperDollStack` rendering logic and calibrations import from [PilotSprites.jsx](file:///c:/projects/focus-rpg/src/components/PilotSprites.jsx), simplifying character displays to return the clean base mecha/character sprites.
  - Cleared unused/dangling `SPRITE_CALIBRATIONS` imports from [Unit.jsx](file:///c:/projects/focus-rpg/src/screens/Unit.jsx).
- **Core Library Integration**:
  - Added PixiJS (v5) and DragonBones-Pixi runtimes to [index.html](file:///c:/projects/focus-rpg/index.html) via CDN script tags to avoid bundling or dependency mismatches under Vite.
- **Sample Assets**:
  - Downloaded official DragonBones `mecha_1502b` skeleton JSON (`mecha_1502b_ske.json`), texture atlas config (`mecha_1502b_tex.json`), and texture sheet (`mecha_1502b_tex.png`) into `public/assets/dragonbones/`.
- **DragonBones Prototype**:
  - Created [DragonBonesTest.jsx](file:///c:/projects/focus-rpg/src/components/DragonBonesTest.jsx), an interactive canvas component displaying the animated `mecha_1502b` character.
  - Supports switching animations (`idle`, `walk`, `attack_01`, `aim`, `death`, etc.) and testing slot swaps (`replaceSlotDisplay`) via runtime texture replacements.
  - Mounted the prototype in a new dedicated tab under [SettingsModal.jsx](file:///c:/projects/focus-rpg/src/components/SettingsModal.jsx) for local testing.
- **ReferenceError Hotfix**: Fixed a console crash in [Unit.jsx](file:///c:/projects/focus-rpg/src/screens/Unit.jsx) where a lingering reference to `SPRITE_CALIBRATIONS` threw an `Uncaught ReferenceError`. Replaced it with static default values.
- **Obsolete UI Cleanup**: Removed the obsolete `CALIBRATE` and `GEAR ON/OFF` buttons, state variables (`calOpen`, `calSlot`, etc.), `useEffect` hook, and the bottom calibration range sliders overlay panel from [Unit.jsx](file:///c:/projects/focus-rpg/src/screens/Unit.jsx).

### 🎨 Milestone 184: Arctron Warrior Front-View Sprite & Gear Asset Prep (CSS overlay experiment reverted) [DEPLOYED]
- **New Front-View Sprite** (`public/assets/arctron_warrior.png`):
  - Replaced old 3/4-angle sprite (515×1316) with symmetric fully front-facing version (394×702, rembg'd by user). Old sprite backed up to `trial-rakit-arctron-war/arctron_warrior_OLD.png`.
- **CSS Gear Overlay — built, tested, then reverted**:
  - Built a `GearOverlay.jsx` paper-doll component and wired it into `Unit.jsx` (⚙️ calibration toggle, per-slot `x/y/ax/ay/size/rot` positioning).
  - Root-caused persistent fit issues (boots pinch, floating pants) to a fundamental mismatch: gear art was small standalone crops requiring runtime math, not full-canvas pre-aligned layers (the actual pattern real dress-up implementations use).
  - Reverted `Unit.jsx` to its original plain `PilotSprite` rendering — **no dressing overlay is active in production**. `GearOverlay.jsx` remains in the repo, unused, for future reference.
  - **Correction to prior log entry**: the 60-path fix to `src/data/arctron_gears.json` (`/assets/armor/` → `/assets/arctron/`) described here previously was never actually committed — the file still uses the old `/assets/armor/` paths as of this entry. Not corrected, since no current code path depends on it.
- **Gear Asset Cleanup** (`public/assets/arctron/defarctronwarriorlv1*.png`, mirrored to `src/assets/arctron/`):
  - Ran `process_gears.py` (rembg + center-crop + square pad) on 5 Arctron Warrior Lv.1 gear pieces: `helmet`, `armor`, `gloves`, `pants`, `boots`. All now 400×400 transparent PNGs (was: opaque grey background).
  - Split paired `boots.png` and `gloves.png` into `_l`/`_r` variants (`defarctronwarriorlv1boots_l/r.png`, `defarctronwarriorlv1gloves_l/r.png`), sourced from a cleaner front-facing boots asset (`canva-clean-arc-war-front-boots.png`).
  - Baked validated `pants`/`boots` positioning into full-canvas (394×702) pre-aligned layer PNGs at `public/assets/arctron/layers/` — proof-of-concept for the "correct" full-canvas dress-up pattern, not yet wired into any component.
- **Local experiment sandbox** (`public/dressing-lab.html`, gitignored, never deployed):
  - Standalone canvas tool for calibrating gear-layer position/scale/rotation against the sprite outside of the game/VPS — drag-to-position, live coordinate readout, bake-to-PNG export. Kept purely local per `.gitignore`.

---

### 📁 Milestone 185: Arctron Armor Set Asset Reorganization — Per-Lineage/Tier Folders [DEPLOYED]
- **Folder Restructure** (`public/assets/arctron/`):
  - Moved 65 flat-named armor-set files (`defarctron{lineage}lv{tier}{slot}.png`) into 12 dedicated folders: `def_{warrior|ranger|technician}_armor_set_lv{1|32|42|55}/`, each containing simple slot-named files (`armor.png`, `helmet.png`, `gloves.png`, `gloves_l/r.png`, `boots.png`, `boots_l/r.png`, `pants.png`, `mantle.png` for lv1 only).
  - `public/assets/arctron/layers/` (full-canvas baked pants/boots from Milestone 184) and `arctron_warrior_mannequin.png` left untouched — separate concept, not part of this reorg.
- **Path Fix** (`src/data/arctron_gears.json`):
  - Updated all 60 `image` field references to point at the new folder structure (`/assets/arctron/def_{lineage}_armor_set_lv{tier}/{slot}.png`).
  - **Also fixes a pre-existing bug**: these 60 paths previously pointed at stale `/assets/armor/defarctron...` (a prefix that never matched the real `/assets/arctron/` file location), meaning these item icons were likely already 404'ing in the Gears tab inventory grid before this fix — unrelated to the folder move itself.
- **Scope**: Arctron only. Bionex/Celestra armor sets (101 image refs each) intentionally left untouched for a future pass.
- **DragonBones Character Component**: Created [DragonBonesCharacter.jsx](file:///c:/projects/focus-rpg/src/components/DragonBonesCharacter.jsx) to display animated mecha characters and handle dynamic right-hand weapon and left-hand shield texture swapping based on active player store states (`useGameStore`). Resolves paths dynamically using `resolveItemImage`.
- **Conditional Routing**: Modified [PilotSprites.jsx](file:///c:/projects/focus-rpg/src/components/PilotSprites.jsx) to route large rendering requests (height >= 200px or `isLarge={true}`) for `arctron` race characters through the DragonBones component, while keeping thumbnails and other races (Bionex/Celestra) safe on their original flat rendering logic to avoid WebGL resource limit issues.
- **Enabled Character Detail Portrait**: Modified [Unit.jsx](file:///c:/projects/focus-rpg/src/screens/Unit.jsx) to explicitly pass `isLarge={true}` to the main `PilotSprite` component.
- **WebGL/Mesh Polyfill**: Added a compatibility polyfill in [index.html](file:///c:/projects/focus-rpg/index.html) to map `PIXI.mesh.Mesh.DRAW_MODES` to `PIXI.DRAW_MODES` (with `TRIANGLES: 4`), resolving a runtime `Uncaught TypeError` in `dragonBones.js` under PixiJS v5.
- **2D Paper Doll System Revert**: Reverted active pilot character rendering in [PilotSprites.jsx](file:///c:/projects/focus-rpg/src/components/PilotSprites.jsx) from DragonBones back to the flat 2D `PaperDollStack` overlay system. Added `RACE_DEFAULTS` directly in the component file to cleanly align weapons and shields (e.g. for `arctron` at `top: 38%, left: 5%` for weapon and `top: 32%, left: 55%` for shield) without requiring external calibration files.
- **Arctron Layer Filtering**: Restricted `PaperDollStack` to only render `weapon` and `shield` slots when the player's race is `arctron`, preventing standalone mecha item icons (such as helmet or chest plates) from rendering as stretched, oversized full-body overlays on top of the base mecha portrait.
- **DragonBones In-Place Texture Swap**: Re-enabled DragonBones character rendering for large Arctron previews on the main screen, but completely redesigned the gear attachment system. Instead of overriding `slot.display` with a new `PIXI.Sprite` (which breaks bone coordinates/rotation/scaling), it directly overwrites `slot.display.texture` with the resolved item texture, keeping the sword and shield perfectly aligned in the mecha's hands according to the skeletal rig metadata.
- **2D Mecha Weapon Alignment**: Restored the original red/orange `ArctronSprite` as the active character portrait, removing the `DragonBonesCharacter` conditional check. Adjusted default weapon/shield offsets in `RACE_DEFAULTS` to match the exact coordinates of the hands on the static 2D Arctron mecha body.

---

### 📝 Milestone 186: Dressing Room Coordinate System & Architecture Integration Plan [DESIGN]
- **Dressing Room Sandbox Coordinate Math**:
  - The standalone sandbox tool (`public/dressing-room.html`) calibrates coordinate points against a standard `780 x 936` canvas.
  - The mecha base sprite has a calibrated width `SPRITE_W = 523.33` and is centered on the canvas (offset by `128.33` pixels from the left border).
  - All offset coordinates (`x`, `y`), anchors (`ax`, `ay`), and sizing factors (`size`) are expressed as fractions relative to the canvas height (`936`).
- **Percentage-Based Responsive Layout Mapping**:
  - To bridge the dressing room coordinate presets into React's responsive layout (`GearOverlay.jsx`), the absolute pixel coordinates are converted into responsive percentages (%):
    - `left` = `50% + x * (936 / 523.33) * 100%` = `50% + x * 178.853%`. (This positions the gear relative to the center of the mecha image, scaling width-wise).
    - `top` = `y * 100%`. (Positions the gear relative to the top of the mecha container).
    - `height` = `size * 100%` and `width` = `auto`. (Scales the height proportionally to the mecha image, maintaining original image aspect ratio).
    - `transform` = `translate(-ax * 100%, -ay * 100%) rotate(rot deg) scale(scaleX, scaleY)`. (Applies the anchor point offsets, rotations, and custom stretching parameters).
- **Interface with GameStore Asset Resolution**:
  - All mecha gear assets are structured in standardized lineage/tier folders.
  - In `gameStore.js`, `resolveArmorSetImage` maps player race/job/level attributes directly to these standard directories: `/assets/arctron/def_${lineage}_armor_set_lv${tier}/${slot}.png`.
  - Added a global fallback cache-buster parameter `?v=9` inside `resolveItemImage` to ensure newly modified assets (such as the promoted masterpiece `pants.png` or weapon/shield replacements) are force-loaded by browsers and Capacitor APKs immediately, bypassing any HTTP cache policies.
- **Current Integration Status**:
  - The active character preview in the game's Character Tab (`PilotSprites.jsx`) is currently disconnected from the gear overlay rendering (`return baseSprite` directly) to keep it clean and display only the mecha base chassis, while the Dressing Room sandbox remains fully functional for coordinate tweaking and preset exporting.



### ?? Milestone 188: Real-Time Dynamic Calibration Bridge [DEPLOYED]
- **Centralized Coordinate Storage**: Extracted all hardcoded gear points into src/data/LOCK-GEARS-CALIBRATION.json.
- **Live Reload Prevention (Anti-Refresh)**: Updated AGENTS.md to protect LOCK-GEARS-CALIBRATION.json and Dressing Room HTML files. AI is restricted to READ-only for the calibration file and WRITE-only for script changes upon explicit permission, ensuring users retain sole ownership of their unsaved calibrations.
- **Backend API**: Added POST /api/audit/save_gear_coords in server.js with SSE broadcast to push live updates.
- **Game Client Live Updates**: Modified App.jsx, gameStore.js, and saveSync.js to fetch new coords instantly upon receiving coord_update SSE event, decoupling the game from Vite build requirements for calibration data.
- **Dressing Room Trigger**: Updated all rctron-*.html files so that clicking 'Save to Kitab Sakti' posts data directly to the server, instantly syncing it across all active Game clients without a PM2 restart.

---

### 🎭 Milestone 214: Diaochan ARKit 52 Face Rigging — Eyebrow Mirror, Cheek & Nose Suites, and CheekPuff Calibration [COMPLETED]
- **Architecture & Sacred Constraints**:
  - **Bone-Driven ARKit Pipeline**: "Diaochanrigged blendshape shapekeys wajib kanggo bones" — zero raw vertex shapekeys on Diaochan; all 52 ARKit facial expressions are driven by mathematical scripted drivers reading from MetaHuman (`head_lod0_ORIGINAL.data.shape_keys["Key"]`) and deforming Diaochan via Face Armature `DEF-*` pose bones.
  - **Asset Integrity Protected**: Diaochan base head mesh and textures kept 100% intact.
- **Part 1: Eyebrow Suite & Right Eyebrow 3D Mirroring**:
  - **3D Mesh Mirroring**: `DiaochanRigged_EyeBraw` originally only had the left eyebrow (24 vertices, 28 faces). Mirrored across nasal symmetry plane $X = 0.250000$, resulting in 48 vertices and 56 faces with reversed polygon winding for outward face normals and preserved UV texture flow.
  - **Vertex Groups Retargeting**: Retargeted mirrored vertices to `.R` bone vertex groups (`DEF-brow.B.R`, `DEF-brow.B.R.001`, `DEF-brow.B.R.002`, `DEF-brow.B.R.003`, `DEF-brow.B.R.004`).
  - **Eyebrow Drivers (20 Drivers)**: Mapped `browInnerUp`, `browOuterUpLeft/Right`, `browDownLeft/Right` across 12 `DEF-brow` bones with natural arc curvature.
- **Part 2: Cheek, Rear Jaw, Chin & Lip Seal Calibration (`cheekPuff` Suite)**:
  - **Root Cause of Uneven Puff & Jaw Shelf**:
    - Previously, `DEF-jaw.L.001/R.001` (429 vertices each along mandibular angle / rear jawline) and `DEF-chin.*` were 100% static, leaving the jawline behind the cheek anchored stiff like a wall while the front cheek bulged, creating a noticeable cliff/dent.
    - Furthermore, `DEF-lip.T.L.001` (238 vertices extending into anterior cheek) only moved 4.7mm, creating a 7mm deep valley/crease between mouth corner and cheek.
  - **Unified Rubber Balloon Solution (89 Drivers Total)**:
    - **Buccal Center**: `DEF-cheek.B.L/R` ($X=\pm 0.042, Y=-0.022$).
    - **Masseter & Rear Cheek**: `DEF-cheek.B.L/R.001` ($X=\pm 0.055$).
    - **Mid/Upper Spherical Fill**: `DEF-cheek.T.L/R.001` ($Z=-0.065, X=\mp 0.015, Y=-0.015$).
    - **Rear Jawline (Jaw Belakang Cheek)**: `DEF-jaw.L/R.001` ($X=\pm 0.035, Z=-0.030$), inflating the mandibular angle by $+6.4\text{mm}$ lateral and $-5.1\text{mm}$ forward to eliminate the rear shelf.
    - **Upper Mandible Near Ear**: `DEF-jaw.L/R` ($X=\pm 0.015, Z=-0.008$) for smooth transition to ears.
    - **Chin Forward & Lateral**: `DEF-chin.L/R` ($X=\pm 0.015, Z=+0.012$) and `DEF-chin` ($Z=+0.015$) preserving delicate anime chin taper while matching MetaHuman's oral cavity forward expansion.
    - **Anterior Cheek & Lips Smooth Blend**: `DEF-lip.T.L/R.001` ($X=\pm 0.035, Y=-0.020$) and `DEF-lip.B.L/R.001` ($X=\pm 0.030, Y=-0.016$), completely eliminating the 7mm trench.
    - **Mid Lips Pucker & Seal**: `DEF-lip.T.L/R` and `DEF-lip.B.L/R` ($X=\pm 0.018$) with vertical closure assist.
  - **Results**: Complete continuous rubber balloon curvature from rear jawline through cheeks to chin, matching MetaHuman's 1:1 inflation shape. Zero residual deviation ($0.0001\text{mm}$) at Rest Pose.
- **Part 3: MetaHuman `cheekSquint` vs `eyeSquint` Dissection**:
  - Verified on MetaHuman that `cheekSquintLeft/Right` moves 9,557 vertices by $+5.31\text{mm}$ Z exclusively on the upper cheek cushion (infraorbital fat pad). It **does not narrow the eye aperture** (eyelid gap moves $< 0.2\text{mm}$).
  - The actual eyelid narrowing in ARKit belongs to **`eyeSquintLeft/Right`** (+3.92mm lower eyelid elevation), explaining why `cheekSquint` on MetaHuman looked like it was not squinting.
- **Artifacts**:
  - `blender-workshop/mirror_diaochan_eyebrow.py`
  - `blender-workshop/wire_diaochan_eyebrow_drivers.py`
  - `blender-workshop/wire_diaochan_cheek_nose_drivers.py` (updated with full balloon suite; 89 total drivers on rig).

---

### 🎭 Milestone 215: Boneless Anatomy Pure Blendshape (`cheekPuff`) & Orthographic Camera Alignment [COMPLETED]
- **Architectural Shift (Option A Approval)**:
  - User rule clarification: Soft-tissue anatomy without underlying skeletal bone joints (such as the elastic cheek tissue, buccal fat pads, and oral pressure vestibule) is decoupled from multi-bone Linear Blend Skinning (LBS) and handled via **Pure Vertex Shape Keys (Blendshapes)** directly on `DiaochanRigged_Head`.
  - Skeletal/rigid bone structures (mandible jaw opening, brow ridge, eyeball pivots) remain on bone drivers.
- **Bone Driver Neutralization (Zero Bone Interference)**:
  - Purged all 32 conflicting `puff` bone drivers from `DiaochanRigged_Rig` (`DEF-cheek.*`, `DEF-jaw.*`, `DEF-chin.*`, `DEF-lip.*`).
  - Total drivers on `DiaochanRigged_Rig` cleanly reduced from 89 back to 57 non-conflicting skeletal drivers (handling `mouthClose`, `squint`, `smile`, `shrug`, `funnel`, `sneer`).
- **Unified Rubber Balloon Shape Key (`DiaochanRigged_Head.data.shape_keys["cheekPuff"]`)**:
  - **3D Air Pressure Field**: Models the true physical expansion of trapped air inside the oral vestibule across 2,080 active vertices with peak world displacement of **$17.06\text{mm}$**:
    - **Buccal Cheeks**: Lateral outward expansion ($16.0 - 17.0\text{mm}$) + forward dome protrusion.
    - **Rear Jawline (Mandibular Angle)**: Outward ballooning ($10.8\text{mm}$) completely eliminating the previous sharp step/ledge.
    - **Chin Body & Submental Flange**: Smooth forward ($6.5\text{mm}$) and lateral expansion smoothly blending with the jawline.
    - **Lips & Mouth Seal**: Forward protrusion ($6.5\text{mm}$) preventing the lips from stretching flat or creasing at the commissures.
  - **10-Pass Topological Laplacian Relaxation**: Applied over vertex adjacency graph to eliminate faceting, surface pinching, and normal wrinkles, guaranteeing $C^2$ continuous, silky-smooth "balon karet" curvature.
  - **Strict $X=0$ Bilateral Symmetry**: Symmetrized across all left/right vertex pairs ($3,065$ pairs) for identical bilateral expansion.
  - **Direct Driver Wiring**: Wired 1:1 float driver (`val`) from `head_lod0_ORIGINAL.data.shape_keys["cheekPuff"]` directly into `DiaochanRigged_Head.data.shape_keys["cheekPuff"]`.
- **Viewport Camera Alignment (Pure Front Orthographic View)**:
  - Resolved the 3/4 perspective convergence issue caused by close camera proximity on side-by-side models.
  - Switched camera to **Orthographic Mode** (`ortho_scale = 0.45`, Location: `(0.0283, -1.0, 1.525)`, Rotation: `(90°, 0°, 0°)`), guaranteeing 100% parallel dead-on front view for both MetaHuman and Diaochan simultaneously without any perspective distortion or parallax angle.
- **Artifacts**:
  - `blender-workshop/create_diaochan_pure_cheek_blendshape.py` (updated standalone generator).
  - `blender-workshop/wire_diaochan_cheek_nose_drivers.py` (decoupled from puff).

---

### 🎭 Milestone 216: MetaHuman 3D Eyeballs & Diaochan Complete ARKit Eye Suite (`eyeLook*`, `eyeWide`, `eyeSquint`) [COMPLETED]
- **MetaHuman 3D Eyeball Assembly & Realistic Shader**:
  - Unhid `eyeLeft_ORIGINAL` and `eyeRight_ORIGINAL`, restored identity parent inverse to `head_lod0_ORIGINAL` ensuring 1:1 world alignment into the eye sockets.
  - Created procedural multi-layer cornea/iris/sclera shader (`MetaHuman_Eye_Shader`) with deep black pupil, amber-brown iris, dark limbal ring, and crisp white sclera.
  - Verified MetaHuman native eyeball rotation: `eyeLook*` sliders rotate the eyeballs dynamically.
- **Diaochan Eyeball Gaze Suite (`eyeLookUp`, `eyeLookDown`, `eyeLookIn`, `eyeLookOut`)**:
  - **Eyeball Pivot Bones (`MCH-eye.L` & `MCH-eye.R`)**: Switched rotation mode to Euler XYZ and wired 8 scripted drivers tracking MetaHuman:
    - **Pitch (X)**: `0.35 * lookUp - 0.35 * lookDown` ($+20^\circ$ Up / $-20^\circ$ Down).
    - **Yaw (Z)**: `0.35 * lookOut - 0.35 * lookIn` ($+20^\circ$ Lateral Out / $-20^\circ$ Medial In).
- **Diaochan Eyelid Suite Expansion & Lid-Gaze Tracking**:
  - **Upper Eyelids (`DEF-lid.T.L` / `DEF-lid.T.R`)**: Added `eyeWide` and `lid-gaze tracking` into driver expressions (`0.1263 * blink - 0.055 * wide + 0.045 * lookDown - 0.025 * lookUp`), lifting both upper eyelid skin (`DiaochanRigged_Head`) and 3D eyelashes (`DiaochanRigged_EyeLashesTop`) in unison along the eyeball spherical curvature without clipping or tearing.
  - **Lower Eyelids (`DEF-lid.B.L` / `DEF-lid.B.R`)**: Wired `eyeSquint` drivers (`0.022 * squintL` / `-0.022 * squintR`), raising the lower eyelids for focused anime squint.
  - Harmonious integration: All 14 ARKit eye controls operate concurrently with zero deviation at rest pose ($0.000\text{mm}$).
- **Artifacts**:
  - `blender-workshop/wire_diaochan_eyelid_drivers.py` (standalone full eye suite driver manager).
  - `blender-workshop/backups/diaochan-riggedblend-0652Arkit.blend` (Milestone 217 golden snapshot).

---

### 💾 Milestone 217: Golden ARKit 52 Milestone Snapshot (`0652Arkit`) [COMPLETED]
- **Verification of 90% ARKit Sync Completion**:
  - Pure soft-tissue blendshapes (`cheekPuff`) fully decoupled from skeletal drivers and behaving with smooth rubber balloon elasticity ($C^2$ continuity, 10-pass Laplacian relaxation).
  - Eyeball Gaze Suite (`MCH-eye.L` & `MCH-eye.R`) calibrated with bilateral symmetry:
    - **`lookOut`**: Increased to `0.68 rad` ($\sim 39^\circ$) so the iris tucks right into the outer almond canthus corner.
    - **`lookIn`**: Calibrated to `0.45 rad` ($\sim 26^\circ$) for cross-eyed medial gaze.
    - **Pitch (`lookUp` / `lookDown`)**: Symmetrical $\pm 0.35\text{ rad}$ ($\sim 20^\circ$).
  - Full Eyelid Suite (`eyeBlink`, `eyeWide`, `eyeSquint`, lid-gaze tracking) operating harmoniously on both `DiaochanRigged_Head` and `DiaochanRigged_EyeLashesTop`.
- **Golden Backup Created**:
  - Source: `c:\projects\focus-rpg\blender-workshop\diaochan-rigged-blendshape.blend` (51,255,329 bytes, saved at 09:27:32).
  - Destination: `c:\projects\focus-rpg\blender-workshop\backups\diaochan-riggedblend-0652Arkit.blend`
  - SHA256 Verification: `d89686d92dcf1c4be1d378c7a76f36e4fd12ec1d8bcced06227c8c352a0ad6d4` (100% Bit-for-bit identical).

---

### 👄 Milestone 218: Diaochan Neutral Rest Pose Basis Mingkem Calibration [COMPLETED]
- **Root Cause of Visible Teeth at Rest**:
  - Original 3D sculpt had an aesthetic parted-lip gap of $\approx 3.6\text{mm}$ in `Basis`, allowing the upper teeth (`DiaochanRigged_Jaw_Top`) to show through even at neutral `0.0`.
- **Mingkem Baking directly into `Basis`**:
  - Evaluated the natural, soft lip closure deformation ($0.65\times$ closure) onto `DiaochanRigged_Head`.
  - Applied vertex displacement $\delta_i$ directly to `Basis` and propagated the exact offset to all relative shape keys (`mouthSmileLeft`, `mouthSmileRight`, `cheekPuff`, `eyeBlinkLeft`, `eyeBlinkRight`) so their relative delta shapes remain 100% preserved.
- **Verification**:
  - **At Rest Pose (`0.000` on all sliders)**: Lips are softly, elegantly closed together; teeth are 100% hidden.
  - **Mouth Opening (`jawOpen = 1.0`)**: Opens cleanly and widely to expose teeth and oral cavity without distortion.
  - **Smile (`mouthSmile = 1.0`)**: Corners lift naturally into an appealing, cheerful anime smile.
- **Artifacts**:
  - `blender-workshop/apply_diaochan_mingkem_basis.py` (standalone generator script).
  - `blender-workshop/backups/diaochan-riggedblend-0652Arkit.blend` (Updated & Protected with +R, SHA-256: `CA879B0DF7CFE395E0229577F0E8F521F2D9307A9C46FD3A5D6501E84409D4AA`).
- **Disk Cleanup**:
  - Purged obsolete legacy backups `diaochan-rigged-blendshape-backup03.blend` (51 MB) and `diaochan-riggedblend-mouth04.blend` (78 MB), freeing ~130 MB of disk space.

---

### 👅 Milestone 219: Full 52nd ARKit `tongueOut` (Melet Ilat) Implementation [COMPLETED]
- **Apple ARKit 52 Completion on MetaHuman Master**:
  - Added the 52nd official ARKit standard shape key: `tongueOut` (0.0 to 1.0) to `head_lod0_ORIGINAL`, completing the full 52-slider ARKit master console.
- **Diaochan Tongue Architecture**:
  - **PBR Shader Upgrade**: Converted flat white clay shader `Tongue` into a lively anime organic strawberry pink (Base Color: `0.86, 0.28, 0.36`, Roughness: `0.22`, Subsurface Weight: `0.25`).
  - **Tongue Shape Key (Compact Anime Melet)**: Recalibrated `tongueOut` on `DiaochanRigged_Tongue` with smooth monotonic plump curve (+0.22 forward, +0.048 lift over lower teeth, -0.025 slight tip curve, -0.10 taper) completely eliminating the overlong ("kedawan") flaccid spade look.
  - **Melet Anime Preset (`😜 Melet`)**: Updated N-panel preset to composite `tongueOut: 1.0` with `jawOpen: 0.32`, `mouthSmileLeft/Right: 0.70`, and `cheekSquintLeft/Right: 0.25`, achieving an authentic cheerful teasing anime smile.
  - **Rest Pose Reversion**: At `tongueOut = 0.000` (or `Reset Netral`), mouth returns 100% to clean mingkem rest pose with zero teeth showing.
- **Artifacts**:
  - `blender-workshop/wire_diaochan_tongue_out.py` (standalone generator script).
  - `blender-workshop/arkit_helper_panel.py` (updated UI panel with 52 sliders and Melet combo presets).
  - `blender-workshop/backups/diaochan-riggedblend-07rigblendtongue.blend` (Milestone 07 Backup, Protected +R, 51,317,944 bytes, SHA-256: `5EBFA13293A4AFFCEFA2A0CD363C21859F7E2150398BFE18D3E11EE338BA47CC`).

### 🦴 Milestone 220: Facial Rig Bone Efficiency & Top-to-Bottom Anatomical Validation [COMPLETED]
- **Vertex Group Hygiene & De-Bloat (Zero Mesh Damage)**:
  - Eliminated 467 empty (0-weight) vertex groups from `DiaochanRigged_Head`, slimming from 557 down to exactly 90 active functional `DEF-` groups.
  - Cleaned peripheral facial meshes:
    - `DiaochanRigged_EyeBraw`: 557 -> 10 VGs (547 empty removed).
    - `DiaochanRigged_EyeLashesTop`: 557 -> 18 VGs (539 empty removed).
    - `DiaochanRigged_EyeLashesDown`: 557 -> 8 VGs (549 empty removed).
    - `DiaochanRigged_Tongue`: 557 -> 5 VGs (552 empty removed).
- **Armature Deform Flag Correction**:
  - Out of 557 bones in `DiaochanRigged_Rig`, set `use_deform = False` on all 450 non-DEF bones (`MCH-*`, `ORG-*`, tweak controls), locking `use_deform = True` strictly on the 107 `DEF-*` bones.
- **Top-to-Bottom Sequential Zone Validation (No Short-Circuits)**:
  - **Zone 1 (Forehead & Eyebrows - Top)**: Tested `browInnerUp` and `browDownLeft/Right` -> 3D eyebrow mesh & forehead skin deform smoothly.
  - **Zone 2 (Eyes & Eyelids)**: Tested `eyeBlinkRight/Left` -> Eyelids and eyelashes close with full light-seal without cornea clipping.
  - **Zone 3 (Cheeks & Nose)**: Tested `cheekPuff` -> Pure blendshape rubber balloon curvature without faceting.
  - **Zone 4 (Mouth, Lips, Tongue)**: Tested `meletflat01` combo (`mouthFunnel: 1.0` + `tongueOut: 1.0`) -> Symmetrical flat melet centered over lower lip.
  - **Zone 5 (Jaw & Chin - Bottom)**: Tested `jawOpen: 1.0` -> Lower lip and jaw drop 25.3mm via skeletal hinge articulation.
  - **Rest Pose Reversion**: Single-click `Reset Netral (0.0)` returns 100% to natural mingkem with zero teeth showing.

### 👗 Milestone 221: Dedicated Fullbody Dressing Project Creation (`diaochan-dressing-fullbody.blend`) [COMPLETED]
- **Target File**: `blender-workshop/diaochan-dressing-fullbody.blend` (22,191,999 bytes, ~22 MB - trimmed from 51 MB, a 56% size reduction!).
- **De-Clutter & Isolation**:
  - Removed all obsolete/temporary meshes: `Diaochan_Head`, `Diaochan_Eyes`, `eyeLeft_ORIGINAL`, `eyeRight_ORIGINAL`, `teeth_ORIGINAL`, `Icosphere`.
  - Removed all empty object hierarchies: `grp_blendShapes_01*`, `grp_eye_*`, `grp_head*`, `grp_mouth`.
- **Pure Diaochan Component Retention**:
  - Preserved active parts: `DiaochanRigged_Head`, `DiaochanRigged_Eye.L/R`, `DiaochanRigged_EyeBraw`, `DiaochanRigged_EyeLashesTop/Down`, `DiaochanRigged_Hair/HairBand`, `DiaochanRigged_Jaw_Bottom/Top`, `DiaochanRigged_Tongue`, `DiaochanRigged_Rig`, and `WGT-*` controls.
- **World Origin Centering**:
  - Set `DiaochanRigged_Rig.location.x = 0.0` (and camera/camfocus at `X=0.0`), placing Diaochan right at the World Origin for optimal bilateral symmetry, mirroring, and fullbody modeling.
- **Embedded ARKit Face Helper**:
  - `arkit_helper_panel.py` embedded inside `bpy.data.texts` with `use_module = True`.
  - `head_lod0_ORIGINAL` hidden inside `ARKit_Controller_Hidden` collection so the 52 ARKit drivers and presets keep working in the background without visual viewport clutter.

### 🧹 Milestone 222: DiaochanRigged_Head.glb Update & Blender Workshop Tidy-Up [COMPLETED]
- **Updated `DiaochanRigged_Head.glb`**:
  - Exported fresh from `diaochan-dressing-fullbody.blend` with all components: `Head`, `Eye.L/R`, `EyeBraw`, `EyeLashesTop/Down`, `Hair`, `HairBand`, `Jaw_Bottom/Top`, `Tongue`, and `Rig`.
  - File size dropped from 8.9 MB to **2.2 MB (2,208,156 bytes)** — a 75% reduction due to bone efficiency and 467 zero-weight vertex groups stripped.
  - Full ARKit blendshapes (`cheekPuff`, `tongueOut`, `mouthSmileLeft/Right`, `eyeBlinkLeft/Right`) packaged and ready for Godot 4 / WebGL.
  - Centered at World Origin $(0, 0, 0)$.
- **Blender-Workshop Directory Cleanup**:
  - Purged 18 debug screenshot images (`_debug_*.png`) freeing ~30 MB.
  - Purged 4 temporary scratch scripts (`step1681_code.py`, `setup_dressing_fullbody.py`, `apply_diaochan_mingkem_basis.py`, `mirror_diaochan_eyebrow.py`).
  - Organized active generator scripts into `blender-workshop/scripts/`.
  - Root workspace now strictly contains the core blend files, textures, the updated GLB, and the active UI panel script.

### 💇‍♀️ Milestone 223: 8 Modular Female Hairstyles Extraction & Rigging into Diaochan Dressing [COMPLETED]
- **Source Archive**: Extracted `female-hairs.zip` into `blender-workshop/hairs/` containing `source/Sketchfab_2020_04_15_12_16_04.blend` and 8 PBR textures (`01.png` - `08.png`).
- **Imported to `diaochan-dressing-fullbody.blend`**:
  - Appended all 8 hair models into a dedicated collection: `"Diaochan_Hairs"`.
  - Replaced the previous single untextured static hair mesh.
  - Converted scale from centimeters (0.01x) to Blender meters.
  - Centered X-offsets to $(X=0.0000)$.
  - Set up PBR materials with matching diffuse textures (`01.png` .. `08.png`).
  - Added `DEF-head` vertex group (weight 1.0) and `Armature` modifier pointing to `DiaochanRigged_Rig` so all hair styles move, turn, and tilt perfectly with Diaochan's head.
- **Modular Switcher Ready**:
  - `Hair_Style_01` (2,930 verts) active by default.
  - `Hair_Style_02` (3,298 verts), `03` (2,036 verts), `04` (6,663 verts), `05` (4,179 verts), `06` (4,281 verts + ribbon), `07` (9,384 verts), `08` (3,382 verts) togglable in the Outliner.

### 📐 Milestone 224: Hairstyle Bilateral Symmetry & Roll Tilt Correction [COMPLETED]
- **Symmetry Centering**:
  - Detected $+7.04\text{mm}$ rightward shift in `Hair_Style_01` and offset misalignment in styles 02-08.
  - Mathematically re-centered all 8 hair models so the bilateral midpoint sits squarely at $X=0.0000$ (sub-millimeter tolerance $<0.2\text{mm}$).
- **Rotation Calibration**:
  - Detected and corrected a $+2.74^\circ$ roll tilt around the skull center $(X=0, Y=0.02, Z=1.55)$, aligning the ear-level locks to be perfectly level on both sides.
- **Scale Preserved**:
  - Zero scaling or distortion applied ("ojo disscaling atau sizing"); preserved 1:1 original proportion.
- **Dedicated Dressing Tab Addon**:
  - Installed `diaochan_dressing_panel.py` into `%APPDATA%\Blender Foundation\Blender\5.2\scripts\addons\`.
  - Provides a dedicated `Dressing` tab in the 3D Viewport Sidebar with 1-click selectors for all 8 styles, plus botak toggle and expression presets.










### Godot Diaochan dressing gestures [PENDING DEPLOYMENT] (2026-09-24)

- Local Godot work only. Added seven dressing gestures (Soft Idle, Elegant Inspect, Confident Armor, Cute Wave, Hair Touch, Cheek Touch, Blown Kiss) with one body/facial timeline, deferred equipment reactions, interruption fade, and gear-aware final hand clearance.
- Added dressing_pose_director.gd, dressing_pose_modifier.gd and dressing_pose_panel.gd. Updated dressing_stage.gd, breath_modifier.gd and dressing_expression_director.gd. Stage owns runtime modifiers and UI; cleanup restores mission processing. Mesh, rig rest transforms, Blender assets and original proto scene were not edited.
- GESTURES button opens preview, hold/scrub, strength, speed, head motion, left/right hand, target offsets in centimetres, markers, Save/Reset/Stop. Calibration is per gesture in user://diaochan_dressing_gestures.cfg. Automatic idle waits 10–18 seconds; equipment events use a single coalesced reaction.
- Backup initially created in TscnGd/_MASTER, then found relocated externally to TscnGd_MASTER/anim01eoprodiaochan/_MASTER: proto2.5diaochan_facialanimated.tscn, original .scn.bak and 212 original scripts with SHA256 manifest and .gdignore. Original proto scene still matches its binary backup.
- Validation: Godot 4.7.2 runtime exercised both hands across seven gestures and six timeline positions, finite transforms and preserved bone rests, facial kiss/release, existing Strip All tongue values, calibration file round-trip, safe/expressive profiles, interruption, completion, mission exit and reentry. No gesture-check failures. Rendered front/side views with gloves/bracers and bare-hand examples; UI sliders changed actual targets. Contact offsets remain configurable for other outfit variants; not every hairstyle/armor combination has been visually checked. Engine shutdown still reports ObjectDB/resource cleanup warnings, also seen during the pre-change scene inspection.
- Test scripts, logs and preview captures are outside the Godot project in the Codex visualization task directory under dressing_gestures.


### Diaochan dressing arm transition smoothing [PENDING DEPLOYMENT] (2026-09-24)

- Fixed the visible one-frame kink while Hair Touch/Cheek Touch raised a hand toward the head. The arm solver now blends from the animation's current elbow plane, lets the shoulder lead a small share of the lift, follows a curved wrist approach around the torso, and preserves the current elbow branch.
- Godot 4.7.2 validation replayed all seven gestures on both hands and all timeline checkpoints, Strip All facial/tongue behavior, calibration persistence, interruption, mission exit and dressing reentry with zero failures. A 60 fps motion probe measured Hair/Cheek wrist, elbow and shoulder steps below one millimeter per frame; final front and side renders were visually checked with armor and bracers.


### Diaochan arm smoothing correction [PENDING DEPLOYMENT] (2026-09-24)

- Reverted the experimental shoulder lead, curved wrist path and animated elbow-plane blend after an external-angle play check showed the upper arm bending behind the torso. The final geometry again uses the previously approved arm IK and fixed side-aware elbow pole.
- The hitch fix now lives only in the gesture clock: a delayed render frame advances the gesture by at most 1/30 second, so the hand briefly slows instead of skipping several positions. This does not modify shoulder orientation or mesh deformation.
- Re-ran all gesture checkpoints and inspected Hair Touch from front and side. Seven gestures, Strip All facial/tongue behavior, calibration, interruption, mission cleanup and reentry passed with zero failures.


### Diaochan hand-on-hip transition boundary correction [PENDING DEPLOYMENT] (2026-09-24)

- Fixed the remaining discontinuity at both boundaries between the dressing idle hand-on-hip pose and raised-hand gestures. The two-bone arm solve now captures the exact local upper-arm, lower-arm and hand rotations from the current `dress_pose_02` frame, solves the final IK target, then blends those local rotations from the captured base pose. At zero gesture weight the result is therefore exactly the authored hand-on-hip pose.
- Removed the second easing pass inside the modifier. The director now owns a single wider 38% rise / 24% hold / 38% return envelope, giving Hair Touch about 1.4 seconds to rise and 1.4 seconds to return at normal speed instead of lingering at the hip and accelerating abruptly.
- Boundary probes sampled Hair Touch, Cheek Touch and Blown Kiss at four points of the underlying dressing idle clip. Maximum discontinuity was 0.03956 degrees and all checks passed. A nine-frame front-view sequence was inspected through lift, hold and return; no outward arm twist or visible snap remained. Full gesture regression completed successfully.

### 2026-10-05 [PENDING DEPLOYMENT] — Diaochan Mesh2Motion rig artifact
- Prepared `artifacts/diaochan-mesh2motion/` GLB, FBX, editable Blender source, QA poses, bone mapping and validation report for the user-supplied Diaochan FBX.
- Transferred the adjacent Mixamo rig using verified identical vertex geometry; normalized skin weights to four influences; verified all 65 official Mesh2Motion Mixamo mappings and Blender GLB/FBX reimports.
- Local asset preparation only: no application integration, deployment or commit in this task. Mesh2Motion desktop playback remains unverified; the supplied FBX contains no textures.

### 2026-10-05 [PENDING DEPLOYMENT] — Diaochan Sword Dash animation
- Downloaded the official Mesh2Motion human-base animation pack; retargeted Sword_Dash_RM to Diaochan's 65-bone Mixamo rig and baked AN_Diaochan_Sword_Dash_RM at 30 fps, frames 1–48.5.
- Preserved root motion through Mixamo Hips, corrected opposite-side lower-leg skinning, and split the fused foot centre seam exposed by the dash pose. Original input and previous rig files remain preserved.
- Added animated Blender/GLB/FBX artifacts, follow camera, preview and per-frame validation in artifacts/diaochan-mesh2motion. Local production work only; no app integration or deployment.

### 2026-10-06 [PENDING DEPLOYMENT] — Diaochan city façade composition pass
- Kept the imported façades continuous after an in-engine capture exposed distracting gaps from an overly broad alley-spacing experiment; instead added subtle per-building depth offsets and a continuous backing volume.
- Added shallow returns from the original GLB side meshes (capped at 0.75 m) and scaled its separate hero-door mesh to 2.25 m while grounding the threshold. The original GLB was read-only; no Blender import or source-asset edits.
- Extended the city floor collision toward the foreground road, moved only this stage's front boundary, and widened Diaochan/mecha depth limits to 4.4 m. Horizontal bounds, attack/hit logic and knockback animations remain unchanged.
- Captured and inspected the actual gameplay scene in Godot 4.7.2. Player remained grounded at z=3.8; runtime checks confirmed the 2.25 m door, 0.75 m façade return, mecha lane limit and front boundary. Local only; no commit or deployment.

