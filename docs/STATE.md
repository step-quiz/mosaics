# Project 3 — Mosaics de Barcelona: living state

Agent-facing memory between sessions. English. Update it in the same commit as any change.
Spec: [`SPEC.md`](SPEC.md). Where they disagree, this file wins.

## Status (2026-10-22): v1 built, not yet published

| Part | Status |
|---|---|
| Engines `isometries.js`, `grups.js`, `deteccio.js`, `arbre.js`, `motiu.js`, `llicons.js` (pure, Node-tested) | DONE |
| Aprèn (4 lessons × 2 challenges), Taller (editor, 7 friezes, overlay, PNG, A4 colouring sheet), Classifica (3 testers + tree) | DONE, browser-checked under `file://` |
| Photo pipeline: `tools/prepara-fotos.py`, `data/fotos.js` (empty), `tests/fotos.test.js` | DONE (no photos yet) |
| Tests (`node tests/run-all.js`) | DONE, all green |
| «Omple el pla» (`pla.html`): vertex challenges V1–V6 + 5 sample tilings; Escher tile in 3 modes (lot 4, 2026-11-29) | DONE, Node-tested; see the section below |
| 17 wallpaper groups (3r–4t ESO) | PHASE 2 (user, 2026-10-22; still out of scope after lot 4) |
| ≥ 12 real photos with a confirmed key; Classifica on photos | PENDING (user supplies photos) |
| Student photo submission via the department's Google Form | NOT IN v1 (user) |
| GitHub bootstrap (`unzip-upload.yml`, `tests.yml`, `_uploads/`), Cloudflare `mosaics.step-quiz.net` | PENDING (user) |
| Card in `ins/index.html`, link from `m/florence-cb.html` «Sanefes» | PENDING (after first public release) |

## Decisions approved by the user (2026-10-22)

1. v1 = friezes only (7 groups). Wallpaper groups in phase 2.
2. No photos yet: Classifica uses generated friezes (safe key). Pipeline ready for the user's photos.
3. No Google Form link in v1.

## Technical and pedagogical decisions (agent)

- **Frieze model.** Strip horizontal, central axis `y = 0`. The motif lives in the unit square, which is placed as
  a **fundamental domain** (`domini`), so copies never overlap. Hence the lattice period is 1 or 2 and the strip
  height 1 or 2 depending on the group (`GRUPS[id].periode`, `.franja`, `.domini`). Generators: `V` (mirror x = 0),
  `H` (mirror y = 0), `G1` (glide on y = 0 by 1), `R` (half-turn at the origin); p2mg = ⟨V, G1⟩, p2mm = ⟨V, H⟩.
- **Closure** by BFS over `generator ∘ representative`, translation x reduced mod the period, ε = 1e-9. Orders
  asserted against the spec table. Symmetry elements extracted from each representative as in spec §8.3.
  Mirror/glide angles are kept exact (rounding them to 1e-6 broke the "element leaves the pattern invariant"
  test far from the origin).
- **Independent detector** (`deteccio.js`) works on coloured point sets (vertices and edge midpoints of the motif)
  with a hash on a 1e-6 grid; it never imports `grups.js`. Candidates come from pairs of same-coloured points.
  Used by tests and at runtime: Classifica rejects random motifs that add symmetry; Taller warns
  («El teu motiu ja és simètric…») when the student's motif gives more symmetry than the chosen group.
- **Random motifs** (Classifica): a family (F, blob, fish, leaf, quarter-flower), one of the 8 D4 placements,
  shuffled palette, plus a small off-centre dot of another colour to break any self-symmetry.
- **Decision tree** (data in `arbre.js`): horizontal mirror → vertical mirror → half-turn → glide, ≤ 4 questions,
  each with a one-line explanation and its tester tool. A wrong leaf names the **first** wrong answer (compared
  with the detector's answers) and the tool to check it, and rewinds to that question.
- **Testers**: overlay = the same frieze re-drawn with the tested isometry at 55 % opacity (vector, exact).
  Taps snap to a 0.25 grid (all frieze elements lie on it). Rotation offers 180/120/90/60°. Glide: two taps for
  the axis, then drag or slider for the offset. Keyboard: arrows move a cursor, Enter taps. When photos arrive,
  the tester needs a bitmap source drawn with `B ∘ g ∘ B⁻¹` instead of the vector re-draw.
- **Aprèn**: F scaled ×2 at [−1, 1]²; window [−6, 6] × [−4, 4]. Challenge 1 with sliders (steps 0.5 / 15°),
  challenge 2 with handles (grid 0.5; the mirror axis through two grid points may have any angle). Success =
  same isometry (the F has no symmetry). «Prefereixo els controls» restores sliders for keyboard users.
- **Taller**: freehand (pointer, ≤ 600 points per stroke) and polygons (vertices on a 0.025 grid; tap the first
  vertex to close); keyboard cursor. Undo stack of whole motifs (50). Colouring sheet: outline-only render to a
  PNG data URL shown in a print-only section (5 strips, or 3 for 2-high groups).
- **Photos**: `prepara-fotos.py` applies EXIF orientation, re-creates the image (no metadata), long side ≤ 1600
  (then 1400, 1200 if needed), quality 80 → 60, < 400 KB; refuses and deletes otherwise. `fotos.test.js` parses JPEG
  segments directly (APP1 Exif → IFD0 tag 0x8825) and requires no Exif at all; it was checked against a
  hand-made JPEG with GPS and against a real Pillow JPEG with GPS.
- **Storage**: `mosaics:v1:motiu`, `mosaics:v1:grup`, `mosaics:v1:apren` (plus the two keys of «Omple el pla»), all in try/catch; stored motifs go
  through `Motiu.neteja`. No codes.
- **CSP** in `_headers`: `connect-src 'none'`, no inline scripts or styles (sizes set through CSSOM).

## «Omple el pla» (lot 4, Polypad review M5, 2026-11-29)

Approved by the user in the Polypad review artifact: M5 = tessellations and Escher deformation, **without** the
17 wallpaper groups. Engines are pure and Node-tested (`tests/pla.test.js`).

- **Common files** (from `step-quiz-commons/fitxers/`, synced by `sincronitza.py mosaics .`; listed in
  `comuns.json` and in `.prettierignore`): `js/motor/peces.js` (engine, y up), `js/ui/peces-svg.js` (board),
  `css/peces.css`. Never edit them here. Piece colours come from `mosaics.css` (`.peca.n3 … .n8`).
- **Vertex** (`js/motor/pla.js`). `regular(n, V, θ)` builds a unit-side regular n-gon with one vertex at `V` and its
  first edge at angle θ. `vertex(pols, V)` keeps the pieces that have a vertex at `V` (the others are `soltes`),
  computes each interior sector, detects overlaps (sector intersections, tolerance 1e-6 rad) and gaps, and returns
  the canonical vertex configuration (cyclic and mirror minimum, e.g. `3.6.3.6`). `avalua(id, pols, V)` →
  `estat ∈ {fet, buit, paleta, soltes, solapen, forat}` or a named wrong configuration from the challenge's
  `altres` (e.g. V6 `3.3.3.3.6` → `xato`: it closes a vertex but does not repeat to the whole plane). Challenges:
  V1 triangles, V2 squares, V3 hexagons, V4 pentagons (impossible: the student must press «No es pot fer», only
  after trying at least once, `sv.provat`), V5 {4, 8} → 4.8.8, V6 {3, 6} → 3.6.3.6. Verdict D3: «Fet!» + one
  sentence, never numbers.
- **Board**: PecesSVG with `xarxa: 0`, `gir: 15`, `ancoratges: [[0, 0]]` (new commons option: snap targets for
  vertices, used here so pieces snap to the red vertex), `marcaSolapaments: true`. The «Afegeix» buttons place the
  next piece at the next free angle (`seguentAngle`), so the task works with buttons only (keyboard, phone).
- **Sample tilings** (`MOSAICS` in `pla.js`): the 3 regular ones and 4.8.8, 3.6.3.6, each as a cell + two lattice
  vectors; `mosaic(id, finestra)` lists the polygons in a window. Tests check exact cover by sampling (no gap, no
  double cover) away from the window border.
- **Escher** (`js/motor/escher.js`, uses `Isometries`). The tile is the unit square with two free edges A (left)
  and B (bottom; top in `gir`), each with K = 3 free interior points; the opposite edges are their images under
  the pairing isometries: `translacio` τ(1,0), τ(0,1); `gir` rotations about (0,0) by −90° and (1,1) by +90°;
  `lliscament` glide `crea(1,0,0,−1,1,1)` (x ↦ x+1 mirrored) and τ(0,1). `simple(pol)` rejects self-crossing and
  clockwise outlines (the editor then marks the tile `.e-mal` and does not tile). `copies(mode, finestra)` builds
  the isometries of the tiling; in `lliscament` flipped columns need a row range symmetric about 0 (bug found
  by the random test, fixed). 300 random deformations per mode tile without gaps or overlaps.
- **Editor**: handles `.e-nansa` with pointer drag and arrow keys (±0.02, Shift ±0.1), clamped to [−0.6, 1.6].
- **Storage**: `mosaics:v1:pla` `{fets: [ids]}`, `mosaics:v1:escher` `{mode, lliures}`, both in try/catch and
  validated on read.

## Acceptance criteria (spec §8.7, v1 scope)

- [x] All 7 frieze groups generate correctly, with overlays (wallpaper: phase 2).
- [x] Classifier with the three tester tools.
- [ ] At least 12 real photos with a confirmed key (waiting for photos).
- [x] Print and PNG export.
