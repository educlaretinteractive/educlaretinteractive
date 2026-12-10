# Honda Claret: Halcón, imp skins, terrain, singed Bomba + games ↔ EduClaret wallet/eagle sync (both DEPLOYED)

**Date:** 2026-12-10
**Status:** COMPLETED (both sites live in production; a few follow-ups listed under "Where We're Going")
**Bead(s):** none
**Epic:** Juegos EduClaret (games hub at educlaret-juegos.vercel.app) + integration with the main platform educlaret.vercel.app
**Chain:** `standalone-611e3f32` seq `1`
**Parent:** `none — first in chain`
**Prior chain:** none — first in chain

---

## Related Handoffs

- `HANDOFF_standalone-dcc5d559_dashboard-redesign-darkmode_2026-12-03.md` — the Dec 3 dashboard light/dark redesign of the OLD main-site design, separate work stream. NOTE: that design is no longer what production runs (see "Where We Are" → the v2 redesign).

## Reference Documents

- `AGENTS.md` (root of both Next repos) — "This is NOT the Next.js you know": read `node_modules/next/dist/docs/` before writing Next code. Rewritten by `next dev`.
- `C:\Users\Joan\.claude\CLAUDE.md` — global user instructions (never send/publish without approval, push hard, concise).
- Memory notes (`C:\Users\Joan\.claude\projects\C--Users-Joan-educlaret\memory\`):
  - `url-produccion-educlaret.md` — production URL is educlaret.vercel.app, never educlaret-educlaret.vercel.app.
  - `disenos-carpeta-aparte.md` — /taste output goes to `C:\Users\Joan\disenos`.
  - `recordar-captcha-supabase.md` — Supabase captcha is OFF temporarily: remind the user to re-enable it and clean up the test account.
- Skills used this session: `/game-engine`, `/game-detail-bar` (quality bar for games), `/anti-ui-slop`.

## The Goal

The user asked (in Spanish, via `/game-engine /game-detail-bar /anti-ui-slop`) for five improvements on Honda Claret (`/jugar/honda`, an original slingshot-at-forts English-practice game in the games hub) and on the integration between the main platform and the games domain. All earlier fairness rules had to be kept:
- no lethal bounce toward other options on armour;
- the earthquake never selects an option;
- an option is selected only by direct contact of the eagle;
- exercise variety without repeats in all games;
- do NOT reopen Enlace Relámpago or the lives system.

The five items:
1. Replace Águila Búmeran with a precise, controlled-trajectory power.
2. Many more enemy (imp) skins.
3. Terrain that clearly stands out from the background, with more varied relief.
4. The Bomb eagle must not disappear after exploding; while singed it can still select by body contact; the blast never selects.
5. Cross-domain sync of diamanticos and the equipped eagle:
   - account users via Supabase, refreshed when entering or returning to each domain;
   - guests via state passing in navigation both ways plus a localStorage fallback;
   - a Games access on educlaret.vercel.app.

Verification asked: typecheck/build clean, and everything works for account users and guests. The user then said "Deploy both", then "Yes, remove it" (the temp worktree).

## Where We Are

### Live state
- **Games site LIVE:** https://educlaret-juegos.vercel.app, last production deployment `educlaret-juegos-leu3wnwhz` (the previous one this session was `educlaret-juegos-cxz5qem8x`; the previous round's was `kyj9s9rtl`).
- **Main site LIVE:** https://educlaret.vercel.app, built from GitHub `main` commit **`c04cddd`** ("Juegos: acceso al sitio de juegos con saldo y águila compartidos …"). Vercel deployment `dpl_FCHPEpem4U6kdqBpTx9sbMt3YnXX` (`educlaret-9r0l3c5mj-educlaret.vercel.app`), state READY, target production.
- **Production of the main site is the v2 REDESIGN**, not the design in `C:\Users\Joan\educlaret`. GitHub `origin/main` was 54 commits ahead of the local `educlaret` checkout (latest upstream before my commit: `9de5369` "Audio: grabaciones reales…", 2026-12-07). The redesign lives in `C:\Users\Joan\v2` (clean checkout of the same GitHub repo, packages Next 16.5.0 / React 19.3.1 / ESLint 10).
- **`C:\Users\Joan\v2` does NOT yet have `c04cddd`** — it needs `git pull`.

### Leftovers in the local checkouts
- **`C:\Users\Joan\educlaret` (this repo) is STALE and DIVERGED:** branch `main` at `8f6471a`, 3 commits ahead / 54 behind origin (the Turnstile login work exists upstream as `2070c75`). It still holds my now-obsolete uncommitted OLD-design integration:
  - modified: `src/app/dashboard/PanelLateral.tsx`, `src/app/landing/Hero.tsx`, `src/app/layout.tsx`, `src/components/Header.tsx`, `src/lib/usePerfil.ts`;
  - untracked: `src/components/Juegos.tsx`, `src/lib/juegos.ts`, `supabase/juegos_sincronizacion.sql`.

  These were ported into v2 and shipped in `c04cddd`. Do not push this checkout.
- **Games repo `C:\Users\Joan\educlaret-juegos` has NO git history** (everything untracked). Deployed with the Vercel CLI only.

### Vercel and Supabase state
- **Vercel env on games project** (`educlaret-juegos`, projectId `prj_EMpLlgja54Ad8KXFUW0R0GeBfJPX`, team `team_OVUudxx477zO6m9upFAOLCL0`): added `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for production (values copied from `.env.local`, never printed). Without them the site silently works guest-only.
- **Supabase** (project `zvnglompbqyqnivbihep`): migrations `juegos_sincronizacion` and `juegos_sincronizacion_permisos` applied earlier this session. They create tables `juegos_pases`, `juegos_vinculos`, `juegos_movimientos` and RPCs `juegos_crear_pase`, `juegos_canjear_pase`, `juegos_estado`, `juegos_mover`, `juegos_equipar`, `juegos_desvincular`, `juegos_reclamar_invitado`.
- **Test account `62efcd9f-5880-40f1-a45b-fd2f441d3b0e` restored:**
  - diamanticos 0;
  - its `progreso_juegos` row deleted (it did not exist before the test — `avatar` is NOT NULL, so the original "avatar null" reading meant "no row");
  - 0 movements, 0 passes, 0 links.
- Temp worktree `C:\Users\Joan\educlaret-deploy-juegos` and local branch `juegos-integracion` were REMOVED (user approved). The leftover `next start -p 3201` process (PID 11928) that locked `next-swc.win32-x64-msvc.node` was stopped.
- Games dev server: background task `bletfn713` (`npx next dev -p 3102` in `educlaret-juegos`) was still running at handoff time. It was started by me; stop it if not needed.

### Honda Claret (`educlaret-juegos/src/lib/arcade/games/honda.ts`)
- **Halcón** replaces Búmeran: EagleKind `"halcon"`, joins at level 14, tap a point → flies straight there with no gravity/wind; Space keeps the current heading.
- **Imp skins:** `ImpLook` with 8 palettes + accessories; drawn via `drawImpMarks`, `drawImpFace`, `drawImpHat` + new mouths.
- **Terrain:** reliefs `valle`, `lomas`, `cumbre`; per-skyline `CAP` top layer; ground shadow halo; strata/topsoil/outline in `drawGroundEdge`; optional back hill.
- **Bomba:** after the blast `singe(s)` keeps the eagle (scorch state, smoke, droopy, stars); it can still select by direct body contact.
- **Badge/toast overlap fix:**
  - `drawEagleBadge` drops its description while `a.getState().toast` is set;
  - it hides entirely when the canvas width `w < 1000`.
- **Claret eagle skin follows the equipped avatar:** `EAGLES.claret.skin` is set from `personajePorId(avatarEquipado())` at game creation.

### Games-site sync
- `src/lib/cuenta.ts` (new):
  - pass/link flow, guest package `#ec=`, pending queue, refresh on `visibilitychange`/`online`;
  - `hashchange` handling via `leerFragmento()`;
  - `SALDO_BIENVENIDA = 10`.
- `src/components/CuentaJuegos.tsx` (new): `useCuenta`, `SincronizarCuenta` (in layout), `AguilaEquipada`, `CuentaJuegos` header widget (balance, eagle picker, Ir a EduClaret, Desconectar).
- `engine.ts` reports spends/earnings through `anotarMovimiento`, and listens for wallet events.

### Main-site sync (v2, commit `c04cddd`)
- `src/lib/juegos.ts`, `src/components/Juegos.tsx` (`EnlaceJuegos`, `RecibirJuegos`);
- Juegos item in the desktop side column (`Estructura.tsx`, students only);
- Juegos chip on the mobile path page (`camino/VistaCamino.tsx`);
- Juegos link in the landing header (`src/app/page.tsx`);
- `<RecibirJuegos />` in `src/app/layout.tsx`;
- visibility refresh in `src/lib/usePerfil.ts`;
- `supabase/juegos_sincronizacion.sql` as a reference copy (NOT under `supabase/migrations/`).

## What We Tried (Chronological)

1. **Previous round (before this session's request), deployed as `educlaret-juegos-kyj9s9rtl`.** Three fairness rules:
   - only a direct eagle touch picks an answer: `hurtBody(b, dmg, crush, direct)`, where only `direct` can kill an imp;
   - the eagle loses speed after a helmet holds (`spent` flag damping);
   - the earthquake is gentler and never selects.

   Verified live.
2. **Halcón design.** Replaced Búmeran's curve/bounce fields with `guide`, `gdx`, `gdy`.
   - `triggerPower(tx?, ty?)`: speed `clamp(max(sp,640u),640u,900u)`, guide time `clamp(d/v+0.3, 0.25, 1.4)` s (0.9 s with Space).
   - `s.guide = 0` on any body/ground/rock hit.
   - All springy bounce code removed.

   Result: accurate (see Evidence).
3. **First Halcón test failed with `Cannot read properties of undefined (reading 'x')`.** The test called `__hondaShots()` 80 ms after `A.start(L)`, before the level was ready. Fix: wait 160 ms, start the level scan at 14. Not a game bug.
4. **Halcón "Space" check, first attempt.** A shallow shot drifted 0.098 rad and `guided:false`. It had hit something, so the measurement was invalid. Re-tested with a steep upward shot (`__hondaFire(-1.0, 0.6)`): drift 0 over six 0.1 s samples.
5. **Bomb test v1 reported 18/18 "picks without contact".** That was a test bug:
   - contact was tracked only after the blast;
   - it used a nonexistent `q.r` field (the Shot has no radius);
   - it counted any imp with `state !== 'idle'` as a pick (dizzy imps change state).

   Test v2 (contact tracked from firing with the hit box `b.w*0.575 + 18u`, counting only dead imps): 0 violations.
6. **Area-damage rerun crashed** with "Execution context was destroyed": my edit to `cuenta.ts` hot-reloaded the dev page mid-run. Re-ran cleanly (110 runs, 0 violations).
7. **Guest e2e v1: `newerWins` / `olderIgnored` = false.** Navigating `/` → `/#ec=…` on the same page is a same-document hash change, so `arrancar()` (guarded by `arrancado`) never re-read the hash.
   - Fix: `leerFragmento()` plus a `hashchange` listener in games `cuenta.ts`, and a `hashchange` listener in the main `RecibirJuegos`.
   - Re-run: all true.
8. **Account e2e** with a pass inserted directly via SQL (no password available for the browser login).
   - Phase 1: link + header. The first power spend used `st.powers`, which does not exist (powers live in `def.powers`), so nothing was spent.
   - Phase 2: `A.usePower("mira")` at level 14 → 20 → 18, server 18.
   - Then I set the server to 30 → refreshed on enter (30), equipped `basica-azul`, Desconectar → guest balance 7 restored.
9. **Cleanup SQL first failed:** `update progreso_juegos set avatar = null` violates NOT NULL, so the row had been created by `juegos_equipar` during the test. The whole statement rolled back; re-ran deleting the row (guarded by `rp=0, victorias=0, derrotas=0, etapa=1`).
10. **Screenshots revealed a UI overlap:**
    - the canvas eagle badge (name + long description) collided with the DOM bottom toast (`ToastView` in `GameShell.tsx`, centered, `bottom-5`);
    - fix 1: drop the description while a toast shows; desktop OK, but on phone 844×390 the chip cleared the card by about 2 px;
    - fix 2: hide the badge entirely while a toast shows when `w < 1000`.
11. **Deploying the main site.** I discovered production is git-built from `main`, which is 54 commits ahead (a redesign).
    - Rejected: deploying the stale local checkout via CLI, which would roll back 54 commits.
    - Created a worktree from `origin/main`. `git apply -3` failed: `PanelLateral.tsx`, `Hero.tsx` and `Header.tsx` no longer exist upstream (redesign) and `layout.tsx` conflicted.
    - Re-implemented the integration by hand in the v2 structure.
12. **Worktree build.**
    - `tsc` error `Cannot find name 'LayoutProps'`: a type generated by `next build`, pre-existing on a fresh checkout. Gone after the build.
    - Junction `node_modules` → `v2\node_modules` failed in Turbopack ("Could not find the Next.js package") because Turbopack does not follow junctions outside the root.
    - Replaced with a robocopy local copy → build OK (24/24 pages).
13. **Hub vs game balance mismatch found live.** The hub showed 0 for a first-time visitor while games gave the 10-diamantico gift (`loadWallet` writes `WALLET_WELCOME` only when a game loads).
    - Fix: `saldoLocal()` writes the shared `SALDO_BIENVENIDA = 10` on a first read; `engine.ts` uses `WALLET_WELCOME = SALDO_BIENVENIDA`.
    - Redeployed (`leu3wnwhz`); the live first-visit header shows 10.
14. **Removing the worktree.**
    - `git worktree remove --force` failed: "failed to delete … Invalid argument" (long paths, plus a locked file).
    - robocopy /MIR from an empty dir, then `rmdir /s /q`, still left `next-swc.win32-x64-msvc.node` "Access is denied": PID 11928 (my port-3201 `next start`) was still running even though TaskStop reported success on its background task.
    - Stopped that PID → folder gone; branch deleted.

### Earlier in this session (before the context compaction): details worth keeping
15. **Area-damage test, first run:** 6 of 80 kills appeared to have no contact. Replay showed a test artifact (the touch check skipped imps already dead). After fixing the test, 260 runs gave 0 violations.
16. **Quake tuning:**
    - indirect helmet dents lost armour in 18 of 60 runs; fixed by the `!direct && !crush` guard in `hurtBody` → 1 of 60;
    - "Sacudida" velocities softened to `vy -= range(80,120)u/m` and `vx` ±45u;
    - quake makes imps dizzy only (never kills/selects);
    - out-of-bounds imps return to the scene.
17. **Terrain contrast approach:**
    - ground fill is a gradient from `topY`;
    - `shadowColor` dark, `shadowBlur` 16u, `offsetY` -3u, making a halo that separates it from the far mountains;
    - plus a 10u topsoil band, strata, underline, highlight and a dark outline in `drawGroundEdge`;
    - lava cracks made irregular.

    The terrain montage (`montage_terrain.png`) confirmed every biome separates from the background.
18. **Back hill:** 55% chance, never with `techo` or `crater` reliefs, using its own `Rng` seeded from G0/L/R so levels stay deterministic.
19. **SQL authoring gotchas:**
    - `perfiles` has no `creado_en` column (a query failed; adjusted);
    - Supabase default privileges auto-granted anon EXECUTE on the new functions, so a second migration revoked it for `juegos_crear_pase` and `juegos_reclamar_invitado`;
    - all three tables have RLS on with no policies and access revoked; only SECURITY DEFINER RPCs touch them.
20. **TS gotchas in honda.ts:**
    - `"bumeran"` strings remained in level eagle lists (fixed with sed);
    - `drawStar` was called with 5 args (set `fillStyle` first instead);
    - `nuevoId()` in `cuenta.ts` narrowed `crypto` to `never` after `"randomUUID" in crypto`. Fixed with `const c: Crypto = globalThis.crypto; if (typeof c.randomUUID === "function") …`.

### Environment quirks met this session
- **Fact-Forcing Gate hook:**
  - blocks the first Write of every new file until you state the callers, that no existing file serves the purpose, the data read/written and the user's verbatim instruction; then retry;
  - also blocks "destructive" Bash/PowerShell (`git checkout -- .`, `git worktree remove`, `rmdir`, `Stop-Process`) until you list what is modified/deleted, a one-line rollback and the user's verbatim instruction.
- **context-mode hook** truncates large tool output (Vercel list_deployments, long `sed`). Use `ctx_search` with the returned source id, or write to a scratch file and Read with offset/limit.
- **Shell:** every Bash call resets cwd to `C:\Users\Joan\educlaret`, so always `cd` inside the command.
- **Vercel CLI** is not installed globally; `npx -y vercel …` works and is authenticated (team `educlaret`). Env added with `printf '%s' "$v" | npx -y vercel env add NAME production`.
- **Turnstile/Supabase login** can't be automated (passwords are off-limits); account tests used a pass inserted with SQL instead.

## Key Decisions

- **Halcón = guided straight flight to the tapped point** (not "auto-aim to nearest imp"). Keeps player skill and precision; selection is still only by direct contact. Rejected: keeping Búmeran with a gentler curve (still erratic).
- **Singed Bomba keeps normal collision.** That is how "can select if its body touches an imp while falling/rolling" works. The blast itself never kills imps (`direct` false).
- **Imp skin colours avoid the correct-answer green and the wrong-answer red** so answer feedback stays unambiguous. The look uses its own `Rng` so level layouts don't change.
- **Cross-domain auth = one-time pass in the URL fragment** (`#pase=<uuid>`) exchanged for a scoped link token (`ec-vinculo`).
  - Fragments never reach servers or logs.
  - The token only touches the games wallet/eagle and expires after 60 days unused.
  - Rejected: sharing the Supabase session/JWT across domains (too much power), and cookies (different domains).
- **Guests = state in the fragment** (`#ec=<base64url {i,d,a,v}>`), newest version wins, localStorage fallback. One-time claim into an account capped at 40 (`juegos_reclamar_invitado`, once per account and per guest id).
- **Server-side limits on earnings:** 1..30 per call, 80 per day; spends -10..-1; never below zero; idempotent by `p_id`. Rationale: the client is untrusted.
- **Games site calls PostgREST with plain fetch** (no supabase-js dependency), to avoid downloading packages (the user wants to be asked before downloads).
- **Main site deploy = port onto GitHub `main` (v2) and push one commit**, NOT a CLI deploy of the stale checkout. Did NOT push the 3 local commits (the Turnstile one is already upstream as `2070c75`).
- **Phone bottom nav already has 7 items**, so the games access on mobile is a chip on the path page instead of an 8th nav item. Desktop gets a side-column item.
- **SQL kept as a reference file `supabase/juegos_sincronizacion.sql`, not under `supabase/migrations/`.** The DB already has it under MCP-assigned versions; a new migration file with a different version could make a future `supabase db push` re-apply it.
- **Badge/toast overlap:** hide the canvas badge's text rather than move the DOM toast, because the toast position is shared by all 8 games.

## Evidence & Data

### Test results this session (headless Edge via Playwright, localhost:3102 dev unless noted)

| Test | Runs | Result |
|---|---:|---|
| Halcón tap into open air: closest approach to the tapped point | 1 | 1.14 u |
| Halcón tap an imp's head from the arc top: first imp knocked out = tapped one | 18 | 16 / 18 (1 blocked/missed, 1 other-first) |
| Halcón tap imp from a low arc (L14 aldea/llano) | 3 | target 2 hit; targets 0/1 hit others first by passing through (direct contact → valid) |
| Halcón Space heading drift (steep shot) | 6 samples | 0, 0, 0, 0, 0, 0 rad |
| Bomba: eagle still present after blast | 60 blasts | 60 / 60 |
| Bomba: imps knocked out / without contact | 60 | 30 kills, 0 without contact |
| Bomba: kills by singed body after the blast | 60 | 15 |
| Area-damage rule (random shots, all eagle kinds, power at random time) | 110 | 30 kills, 24 picks, 0 kills / 0 picks without contact |
| Earthquake (20 plans × L20/100/190) | 60 | impDead 0, picked 0, livesLost 0, armorLost 2, impsThatFell 40, blocks broken 125/852 (15%), worst "100/crater 11/18" |
| Smoke: every game loads and starts (`A.start(1)`) | 8 | vuelo, carrera, bajada, torre, enlace, tren, honda, hoyo: all "playing", wallet 10, 0 errors |

Area test by kind: taladro 26, bomba 14, halcon 12, yunque 18, trio 14, rayo 19, claret 7.

Previous-round numbers (for comparison):
- area test 260 runs: 76 kills, 63 picks, 0 violations;
- earthquake 60 runs: armorLost 1 (now 2), blocks 14% (now 15%).

### Reachability of each imp on the new reliefs
Grid shots that knocked out imp 0, 1, 2:

| relief \ fort | aldea | muralla | zigurat | puente | patio | castillo |
|---|---|---|---|---|---|---|
| valle | 20,13,10 | 20,15,15 | 29,17,8 (rel=llano) | 20,15,18 | 17,27,20 | 17,18,13 |
| lomas | 15,14,16 | 20,13,16 | 27,17,15 (rel=llano) | 27,15,12 | 17,22,25 | 16,20,13 |
| cumbre | 11,9,15 | 14,11,14 | 32,16,13 | 10,11,21 | 16,19,11 | 15,10,11 |

Min 8, max 32: every imp is reachable in all 18 combinations. Zigurat falls back to `llano` for valle/lomas (it forbids those reliefs).

### Guest round trip (e2e_guest.cjs; main on localhost:3200 old design, then on 3201 v2)

| Check | Result |
|---|---|
| Games header balance with ec-diamanticos=9 | "9" |
| "Ir a EduClaret" link | `https://educlaret.vercel.app/#ec=…`, package `{d:9, a:"basica-verde", sameGuestId:true}` |
| Main site after `#ec=` | URL `/` (hash stripped), `educlaret_invitado_juegos` stored |
| Main "Juegos" link carries state | true |
| Fresh browser on games with that link | saldo "9", avatar "basica-verde" |
| Newer package (v=now+60 s, d=15) wins | true (after the hashchange fix) |
| Older package (v=1000, d=2) ignored | true |
| Corrupt `#ec=%%%garbage` | ignored, balance stays 15, 0 errors |

LIVE production round trip (e2e_live.cjs): `firstVisitBalance "10"` → main `https://educlaret.vercel.app/`, stored true → back on games, balance "10", 0 errors.

### Account flow (test account, pass inserted by SQL)

| Step | Result |
|---|---|
| Server before | diamanticos 0, no eagle row, 0 links, 0 movements → set to 20 for the test |
| Open `/#pase=8ff29a87-…` with guest balance 7 | hash stripped, `ec-vinculo` set, header "20", panel "Cuenta de Claude" |
| Reuse the same pass in a new browser | not linked; notice "El enlace caducó. Vuelve a entrar desde EduClaret." |
| Spend power "mira" (cost 2) at L14 | wallet 20 → 18, pending queue `[]`, server 18, movement `{delta:-2, motivo:"poder"}` |
| Server set to 30, reopen | on enter "30"; after `visibilitychange` "30" |
| Eagle picker | 8 locked eagles (rank/shop) for rp 0; equip Águila Azul → local `"basica-azul"`, server `progreso_juegos.avatar = basica-azul` |
| Desconectar | `ec-vinculo` null, balance back to guest 7, header "7", server links 0 |
| Live games site, fake pass `00000000-…` | 400 from RPC (expected) + "El enlace caducó…" notice → Supabase reachable |

SQL logic test from earlier in the session (DO block, rolled back via a raised exception), all as designed:
- pass works, reuse rejected;
- +12 applied, idempotent repeat;
- -4 OK, overdraft rejected, +500 rejected;
- daily cap applied 8 to reach 80;
- equip `basica-verde` OK, `rango-diamante` and `tienda-obsidiana` refused;
- guest claim 40 then 0;
- unlink ends access.

### Deployments / commits

| What | Id | State |
|---|---|---|
| Games prod (previous round) | `educlaret-juegos-kyj9s9rtl` | superseded |
| Games prod (this round, 1st) | `educlaret-juegos-cxz5qem8x` | superseded |
| Games prod (with SALDO_BIENVENIDA fix) | `educlaret-juegos-leu3wnwhz` | LIVE |
| Main GitHub commit | `c04cddd` on `main` (parent `9de5369`) | pushed |
| Main Vercel prod | `dpl_FCHPEpem4U6kdqBpTx9sbMt3YnXX` / `educlaret-9r0l3c5mj-educlaret.vercel.app` | READY |

Builds:
- games: `✓ Compiled successfully in ~1.4–1.7 s`, 12/12 pages;
- main old checkout: 20/20 pages;
- main v2 worktree: 24/24 pages, compiled in 6.6 s.

tsc and eslint clean on all changed files.

### Data / script files (scratchpad, may be cleared on reboot)
`C:\Users\Joan\AppData\Local\Temp\claude\s\203737808676\scratchpad\`:
- harness `shot.cjs` — `node shot.cjs <playwright-core dir> <url> <out.png> <w> <h> "<js>"` prints `{result, errors}`;
- tests: `t_halcon.js`, `t_halcon2.js`, `t_bomb2.js`, `t_area3.js`, `t_quake.js`, `t_reach.js`, `treach.txt`;
- e2e: `e2e_guest.cjs`, `e2e_guest_v2.cjs`, `e2e_acct1.cjs`, `e2e_acct2.cjs`, `e2e_live.cjs`;
- screenshots: `montage_round.png`, `montage_terrain.png`, `montage_sync.png`, `s_intro_phone.png`, `guest_main_v2.png`, `live_games.png`, `live_roundtrip.png`.

Playwright-core path: `C:/Users/Joan/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright-core`, `channel: "msedge"`.

## Code Analysis

### `honda.ts` engine basics
- Fixed step 1/120 s; `u = h/420`; AABB bodies.
- `killImp` resolves the answer.
- `hurtBody(b, dmg, crush, direct)`: imps die only when `direct`. Helmeted imps take no dents from indirect, non-crush damage (`if (imp.armor > 0 && !direct && !crush) { imp.dizzy = max(...,0.8); return; }`).

### QA hooks (`?qa=1`)
- `window.__arcade` with `start(L)`, `qaStep(dt)`, `getState()`, `usePower(id)`;
- `__hondaPlan(pl, rel?, king?)`, `__hondaInfo()` → `{u, next, …}`, `__hondaFire(ang, pow)`;
- `__hondaPower(x?, y?)`, `__honda()` (bodies), `__hondaShots()`.
- Shot fields: `x,y,vx,vy,slow,t,trail,kind,used,child,drill,spent,heavy,fuse,ram,guide,gdx,gdy,scorch,done`.
- Imp fields: `text,correct,state,st,kind,tier,armor,armorMax,ouch,dizzy,flinch,guard,look`.

### Honda data
- Halcón levels: next eagle is `halcon` at L14–16, 25, 26, 28; Bomba levels include 8, 9, 10, 42, 63, 67.
- Honda powers (`def.powers`, not in HUD state): `aguila` 4, `mira` 2, `martillo` 3, `aligerar` 2. `engine.usePower(id)` requires phase `playing`, refuses reuse per level, `saveWallet` then `anotarMovimiento(-cost,"poder")`.
- `EAGLES.halcon`: skin cuerpo #3c5a78, ala #2a405a, pluma #e8eef6, pico #ffd23a, acento #7af0c8; aura #7af0c8; badge #2a6a8a; AFFINITY `{wood:1.3, ice:1.3}`; short "vuelo dirigido".
- `IMP_SKINS`: #86d3a2, #6fc3b2, #9ab8e0, #b8a6e6, #d6c272, #7ab4cc, #a6c47a, #c6a6c8. `pal = seed % 8` with seed `waveSeed + i*7919`. Accessory chance `p = clamp(0.35 + lv.helmet*0.6, …)`.
- `CAP` per skyline: ruins #5fb84a, igloos #fff, quarry #e2a35a, factory #3c3c46, balloons #56cc48, volcano #2c1e1e, spires #3c6a3c.

### Games `cuenta.ts`
- localStorage keys (`K`): `ec-diamanticos`, `ec-vinculo`, `ec-cuenta`, `ec-invitado`, `ec-pendientes`, `ec-monedero-invitado`, `educlaret_personaje_id` (the avatar is stored JSON-encoded, e.g. `"\"basica-verde\""`).
- Events: `ec-monedero`, `ec-cuenta`.
- Exports: `rpc`, `hayServidor`, `saldoLocal`, `invitado`, `paqueteInvitado`, `vinculo`, `estadoCuenta`, `anotarMovimiento`, `refrescar`, `canjear`, `desvincular`, `avatarEquipado`, `equipar`, `avisoInicial`, `arrancar`, `enlaceEducLaret`, `SALDO_BIENVENIDA`.
- Start-up and refresh:
  - `arrancar()` runs once, calls `leerFragmento()` (handles `#pase` and `#ec`, strips the hash) and listens to `hashchange`;
  - refresh on `visibilitychange` is throttled to 4 s;
  - also refreshes on `online`.
- Guest claim is idempotent by guest id; the client marker is `educlaret_invitado_reclamado:<uid>`.

### Main `juegos.ts` (v2)
- `URL_JUEGOS = "https://educlaret-juegos.vercel.app"`; `CLAVE_INVITADO = "educlaret_invitado_juegos"`.
- `enlaceJuegos()` creates a pass when there is a session, else forwards the stored guest package.
- `recibirDeJuegos()` keeps only the newest package.
- `reclamarInvitado()` calls `juegos_reclamar_invitado(p_invitado, p_cantidad)` once per account.

### SQL
- Helper functions `juegos_estado_de(uid)` and `juegos_usuario_de(token)` are not executable by anon/authenticated. `juegos_estado_de` returns diamanticos, avatar, rp, nombre (first word of `nombre_completo`), skins (`inventario_items` starting `tienda-%`), ganado_hoy and tope_diario 80.
- `juegos_equipar`: basics always; `rango-*` by RP 150/350/600/900 or prestigio > 1; `tienda-*` needs `inventario_items`.
- `juegos_crear_pase` deletes used or >10 min old passes and caps at 20 live passes per user.
- `juegos_movimientos` columns: `id, usuario_id, delta, motivo, creado_en` (NOT `cantidad`).

### UI placement
- `GameShell.tsx` `ToastView`: absolute `inset-x-0` centered, `bottom-5` (desktop) / `bottom-2` (compact), max width 30rem, one toast at a time with AnimatePresence. It is shared by all 8 games.

## Files Changed

### Games repo `C:\Users\Joan\educlaret-juegos` (no git; deployed via `npx -y vercel deploy --prod --yes --name educlaret-juegos`)
- `src/lib/arcade/games/honda.ts`:
  - Halcón (EagleKind, `EAGLES.halcon`, `triggerPower(tx,ty)`, `flyShot` guide, `drawHalconGuide`, level lists `"bumeran"`→`"halcon"`);
  - Bomba `singe()`/`drawSinged`;
  - `ImpLook`, `makeLook`, `IMP_SKINS`/`IMP_CLOTH`, `drawImpMarks`/`drawImpFace`/`drawImpHat`;
  - reliefs `valle`/`lomas`/`cumbre` in `shapeGround`, `RELIEF_NAME`, `CAP`, `alongTerra`, `drawGroundEdge`;
  - `drawEagleBadge` toast handling;
  - Claret skin from the equipped avatar (imports `avatarEquipado`, `personajePorId`).
- `src/lib/arcade/engine.ts`: `anotarMovimiento` on spend/earn; `onWallet` listener (`MONEDERO_EVENTO`) added in the constructor and removed in `destroy()`; `WALLET_WELCOME = SALDO_BIENVENIDA`.
- `src/lib/cuenta.ts` (NEW) — the whole sync module.
- `src/components/CuentaJuegos.tsx` (NEW) — `useCuenta`, `SincronizarCuenta`, `AguilaEquipada`, `CuentaJuegos`, `IrAEduClaret`, `Gema`.
- `src/app/layout.tsx` — renders `<SincronizarCuenta />` after children.
- `src/app/page.tsx`:
  - header uses `<CuentaJuegos />` instead of the plain "Ir a EduClaret" anchor;
  - mascots use `AguilaEquipada`;
  - copy "Tu progreso se guarda" mentions the account.
- `src/components/arcade/GameShell.tsx` — in-game wallet tooltip says account vs browser (`useCuenta().vinculado`).
- `.env.local` (NEW, gitignored by `.env*`) — the two public Supabase values copied from the main site.

### Main site, LIVE (GitHub `main` commit `c04cddd`, v2 structure)
- `src/lib/juegos.ts` (NEW), `src/components/Juegos.tsx` (NEW; notice restyled with v2 tokens `bg-tinta text-white shadow-plana`).
- `src/app/layout.tsx` — `<RecibirJuegos />` after children.
- `src/app/page.tsx` — "Juegos" link before "Entrar" in the landing header.
- `src/components/Estructura.tsx` — Juegos item (icon `play`, `text-lima-hondo`) after the student nav items.
- `src/components/camino/VistaCamino.tsx` — Juegos chip in the mobile "Hoy" list (`lg:hidden`).
- `src/lib/usePerfil.ts` — `visibilitychange` refresh throttled to 10 s, only when `estado.perfil` is set.
- `supabase/juegos_sincronizacion.sql` — reference copy.

### Main site, OBSOLETE local copies (uncommitted in `C:\Users\Joan\educlaret`, old design)
- Same idea applied to `Header.tsx`, `landing/Hero.tsx`, `dashboard/PanelLateral.tsx`, `layout.tsx`, `usePerfil.ts`, plus `Juegos.tsx`, `juegos.ts`, the SQL. Superseded by `c04cddd`.

### Supabase (applied earlier this session via MCP migrations)
- `juegos_sincronizacion`, `juegos_sincronizacion_permisos` (revoked anon EXECUTE on `crear_pase` and `reclamar_invitado`, because default privileges granted it).

## User Feedback & Preferences (REQUIRED — never omit)

- Brief (Spanish, verbatim intent): keep all prior rules — "sin rebote letal hacia otras opciones en armaduras, terremoto sin elegir opciones, selección solo por contacto directo del pájaro, variedad de ejercicios sin repeticiones en todos los juegos, y sin reabrir Enlace Relámpago ni el sistema de vidas".
- Wants Búmeran replaced by "una habilidad realmente útil y de trayectoria controlada … sin curvas erráticas".
- Skins: "distintas paletas de piel, sombreros/cascos, gafas, bandanas/bufandas, coronas y expresiones", keeping clear which option and armour level each enemy has.
- Terrain must "destacar con claridad frente al fondo" with more relief that affects falling/rolling/bouncing.
- Bomba must not disappear: "estado … de ligero agotamiento/cansancio (chamuscado/aturdido)"; the blast never selects.
- Sync for accounts AND guests, "evitando que el saldo de diamanticos o el águila equipada se pierdan o desincronicen al saltar entre dominios".
- Verification: "compila (typecheck / build) sin errores y comprueba que todo funcione de forma limpia tanto para usuarios con cuenta como para invitados".
- "Deploy both" (explicit go-ahead to deploy both sites; this covered pushing the single integration commit to GitHub main, since that is how the main site deploys).
- "Yes, remove it" (temp worktree + branch).
- Standing preferences:
  - final answers in English;
  - no commit/push unless asked; no attribution lines;
  - deploy only when asked and end by asking "Deploy to Vercel production?";
  - say testing is headless, not real phones;
  - ask before downloading packages;
  - no permanent deletes without confirmation;
  - send screenshots with SendUserFile;
  - stop only processes I started;
  - never recreate existing games (genre inspiration only).
- Earlier sessions: "Deploy it" many times; asks "is the task still progressing?" when quiet. Give short progress lines.

## Where We're Going

1. **Sync local checkouts:**
   - `git pull` in `C:\Users\Joan\v2` to get `c04cddd`;
   - decide what to do with `C:\Users\Joan\educlaret` (stale, 54 behind). Its uncommitted juegos changes are obsolete; stash or discard them only with the user's OK, then reset/rebase onto `origin/main` or retire this folder in favour of `v2`.
2. **Put the games repo under git** (`C:\Users\Joan\educlaret-juegos` has no commits at all). Ask the user before `git init`/first commit/pushing to any remote.
3. **Test the signed-in path live:** log in on educlaret.vercel.app with a real account (the user must type the password), click Juegos, confirm the pass links, spend/earn sync, and test the guest → account claim (max 40) after signing in. Not testable by me without credentials.
4. **Supabase hygiene:**
   - re-enable the captcha (see memory note `recordar-captcha-supabase.md`);
   - remove the test account `62efcd9f-…` when the user confirms;
   - consider running `get_advisors` (security) for the new juegos tables/functions.
5. **Optional polish:**
   - a Juegos card in the v2 path side panel (`camino/Bitacora.tsx`), since only the side-column item and the mobile chip exist now;
   - record the SQL as a proper migration in the v2 repo if the team uses `supabase db push`.
6. **Optional QA:** earnings sync (`partida` movements) was only tested in SQL, not via a full run end in the browser; a bot run to a level end would confirm `anotarMovimiento(summary.diamanticos,"partida")` reaches the server.

## Risks & Blockers

- **Two local copies of the main site** (`educlaret` stale vs `v2` current). Any future work done in `educlaret` and pushed would conflict with or roll back the redesign. Always check `git status -sb` against origin before deploying.
- **Games repo without version control.** A bad edit can't be reverted except from Vercel deployments.
- **Supabase captcha is OFF** in production auth (bot signups possible) until re-enabled.
- `juegos_movimientos` grows unbounded (no TTL); fine for now.
- The `next start` process launched via `run_in_background` survived TaskStop (PID kept the port). Verify with `Get-NetTCPConnection -LocalPort <port>` after stopping servers.

## Open Questions

- Should `C:\Users\Joan\educlaret` be retired in favour of `C:\Users\Joan\v2`, or reset to `origin/main`? (User decision.)
- Does the user want the games repo pushed to a GitHub remote, and which one?
- Who else commits to `main` (54 upstream commits came from somewhere — another session or person working in `v2`)? Coordinate before future pushes.

## Quick Start for Next Session

```bash
# Prior context
cat plans/handoffs/HANDOFF_honda-halcon-cross-domain-sync_2026-12-10.md

# Key files to read first
#   games: C:\Users\Joan\educlaret-juegos\src\lib\cuenta.ts
#          C:\Users\Joan\educlaret-juegos\src\components\CuentaJuegos.tsx
#          C:\Users\Joan\educlaret-juegos\src\lib\arcade\games\honda.ts  (Halcón: triggerPower / flyShot; Bomba: singe)
#   main (v2): src/lib/juegos.ts, src/components/Juegos.tsx, src/components/Estructura.tsx
#   SQL: supabase/juegos_sincronizacion.sql

# Verify current state
cd /c/Users/Joan/v2 && git fetch && git status -sb      # expect behind 1 (c04cddd) until pulled
cd /c/Users/Joan/educlaret && git status -sb            # stale: ahead 3, behind 55, juegos changes uncommitted
cd /c/Users/Joan/educlaret-juegos && npx tsc --noEmit && npx eslint src
# Live check: https://educlaret-juegos.vercel.app (first visit header shows 10) and the Juegos link on https://educlaret.vercel.app

# Next action
# Ask the user how to reconcile the two main-site checkouts (pull v2; retire or reset educlaret),
# then remind them to re-enable the Supabase captcha.
```

## Session Closed
**Closed at:** 2026-12-10 17:50
**Commit:** the `session: honda-halcon-cross-domain-sync` commit that includes this note (local `main` of the stale checkout, not pushed)
**Session status:** Handed off to next session
