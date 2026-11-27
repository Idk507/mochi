---
name: hatch-pet
description: Hatch a new Mochi desktop pet from a description, with original pixel art, a personality and its own speech lines. Use when the user asks to create, design, hatch or customise a Mochi pet.
argument-hint: "[description of the pet]"
disable-model-invocation: true
---

# Hatch a Mochi pet

Request: $ARGUMENTS

If the request is empty, ask for one sentence describing the pet, then continue.

## Rules

- **Original designs only.** Never recreate or closely imitate an existing character, mascot,
  logo or another product's pet, even when asked by name. Say so, and offer an original creature
  with a similar mood (colours, temperament, theme).
- **Packs are data only.** The pet folder holds `pet.json`, `spritesheet.png`, `preview.png` and
  `lines.en.json`. Never put scripts or anything executable in it.
- **Kind pet.** No lines that guilt, blame, beg or pressure. Failures are teamwork.
- No `npm install` and no downloads: the library in this skill needs only Node.

## Steps

1. Decide a name, an id (`^[a-z0-9][a-z0-9-]{0,31}$`), a one-line description (200 characters
   at most) and a personality (`cheer`, `energy`, `chattiness`, `curiosity`, each 0 to 1) that fits
   the request. Do not use a built-in id: `mochi`, `bolt`, `sprout`, `pebble`, `nimbus`, `ember`.
2. Read `${CLAUDE_SKILL_DIR}/template.cjs`. Write your own version to a temporary folder outside
   `~/.mochi/pets`, for example `<temp>/hatch-<id>.cjs`.
3. Replace the meta, palette, shapes, hands and every speech line. The result must not look like
   the template.
4. Run it:

   ```
   node "<temp>/hatch-<id>.cjs" --lib "${CLAUDE_SKILL_DIR}/lib" --review "<temp>/<id>-review.png"
   ```

   It writes `~/.mochi/pets/<id>/`. It refuses to replace an existing pet without `--force`; use
   that only for the pet you are making now, or after the user agrees.
5. Open the review image with the Read tool. Rows, top to bottom: idle, blink, think, work, wave,
   happy, celebrate, worried, sad, sleep, startled, loved, dragged, dance. Fix and rerun
   (with `--force`) until:
   - the silhouette is recognisable and reads on both the light and the dark half;
   - the face is never hidden by parts, hands or the laptop in `work`;
   - nothing is cut off at a frame edge, especially in jumps (`happy`, `celebrate`, `startled`);
   - something moves with `accent` (leaf, ear, antenna, tuft), so moods differ at a glance.
6. Validate, then switch:

   ```
   node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" doctor --pet <id>
   node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" switch <id>
   ```

   Fix anything `doctor` reports before switching. If `switch` says Mochi is not running, tell the
   user how to start it; the pet is already saved.
7. Tell the user the pet's name, personality and folder.

## Drawing reference

The library already handles all animations: poses, squash and stretch, expressions, particles
(hearts, sparkles, sweat, Z's, question marks, confetti), the laptop and the ground shadow. You
only draw the creature.

**Coordinates.** Frames are 64x64. Draw around x = 32, standing on y = 58. Keep the body within
x 11..53 and y 20..58, so that jumps and particles have room.

**Pet definition**

| Field | Meaning |
|---|---|
| `meta` | `id`, `name`, `description`, `personality`, optional `author`, `version`, `scale` |
| `draw(stage)` | paint one frame, back to front, then call `stage.face(...)` |
| `hand(stage, side, x, y, active)` | optional limb; `x`, `y` are canvas pixels, `side` is -1 or 1 |
| `adjust(pose)` | optional: return a changed pose (float, droop, different eyes) |
| `handAt` | `[distance from centre, y]` of a resting hand |
| `reach` | minimum distance from centre for raised hands (wide heads) |
| `faceY` | eye height, default 45 |
| `shadow` | half-width of the ground shadow |

**Stage**

- `stage.paint(shape, { fill, outline, shade, light })` paints a shape in local coordinates.
- `stage.face({ y, gap, mouthDy, ink, shine, mouthFill, blush, blushDx })` draws eyes and mouth
  for the current pose. Use a light `ink` on dark bodies. Keep eyes above y 49 so the work laptop
  (top edge y 52) does not cover the mouth.
- `stage.detail(rows, x, y, colors)` stamps small bitmaps, e.g. `['W.', '.W']`.
- `stage.at(x, y)` converts local to canvas coordinates.
- `stage.pose`: `anim`, `frame`, `accent` (-1..1), `typing`, `eyes`, `mouth`, `x`, `y`, `squash`.

**Shapes** (`lib.*`): `ellipse(cx, cy, rx, ry)`, `superellipse(cx, cy, rx, ry, n)`,
`box(left, top, w, h, radius)`, `capsule(x1, y1, x2, y2, r)`, `polygon([[x, y], ...])`,
`union`, `intersect`, `subtract`. `ramp('#rrggbb')` makes a shading palette; `mix(a, b, t)`
blends colours. In `hand`, use `lib.paint(stage.canvas, shape, style)` (canvas coordinates).

**Lines.** `lines.en.json` maps a key to bond levels (`new`, `buddy`, `partner`, `best`) to a
list of strings. Keys: the emotions (`content`, `focused`, `curious`, `excited`, `happy`, `proud`,
`relieved`, `worried`, `sad`, `alert`, `sleepy`, `startled`, `loved`) and the occasions (`done`,
`milestone`, `recap`, `morning`, `lateNight`, `welcomeBack`, `weekend`). Write at least `new` for
every key, ideally all four levels, otherwise default lines mix in. Placeholders: `{project}`,
`{tool}`; give each key at least one line without them. Aim for under 60 characters (limit 80).
