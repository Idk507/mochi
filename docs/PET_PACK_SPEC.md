# Pet Pack Spec — Mochi

A pet pack is a folder with **data only** (JSON + images). Built-in packs live in `pets/`,
user packs in `%USERPROFILE%\.mochi\pets\<id>\` (`~/.mochi/pets/<id>/` on macOS and Linux).
User packs override built-ins with the same id.

```
pets/mochi/
├─ pet.json
├─ spritesheet.png        # or .webp
├─ preview.png            # optional, 128x128, shown in the switch menu
└─ lines.en.json          # optional, overrides/extends default speech lines
```

## 1. `pet.json`

```json
{
  "schemaVersion": 1,
  "id": "mochi",
  "name": "Mochi",
  "author": "your-name",
  "version": "1.0.0",
  "description": "A soft rice-cake blob who loves green tests.",
  "spritesheet": "spritesheet.png",
  "frame": { "width": 64, "height": 64 },
  "scale": 2,
  "pixelArt": true,
  "personality": { "cheer": 0.8, "energy": 0.5, "chattiness": 0.5, "curiosity": 0.7 },
  "animations": {
    "idle":      { "row": 0,  "frames": 4, "fps": 4,  "loop": true },
    "blink":     { "row": 1,  "frames": 3, "fps": 10, "loop": false, "next": "idle" },
    "think":     { "row": 2,  "frames": 4, "fps": 4,  "loop": true },
    "work":      { "row": 3,  "frames": 4, "fps": 8,  "loop": true },
    "wave":      { "row": 4,  "frames": 4, "fps": 6,  "loop": true },
    "happy":     { "row": 5,  "frames": 6, "fps": 10, "loop": false, "next": "idle" },
    "celebrate": { "row": 6,  "frames": 8, "fps": 10, "loop": false, "next": "idle" },
    "worried":   { "row": 7,  "frames": 4, "fps": 6,  "loop": true },
    "sad":       { "row": 8,  "frames": 4, "fps": 4,  "loop": true },
    "sleep":     { "row": 9,  "frames": 4, "fps": 2,  "loop": true },
    "startled":  { "row": 10, "frames": 3, "fps": 9,  "loop": false, "next": "idle" },
    "loved":     { "row": 11, "frames": 6, "fps": 7,  "loop": false, "next": "idle" },
    "dragged":   { "row": 12, "frames": 4, "fps": 6,  "loop": true },
    "dance":     { "row": 13, "frames": 8, "fps": 8,  "loop": false, "next": "idle" }
  },
  "emotionMap": {
    "content": "idle", "focused": "work", "curious": "think", "excited": "happy",
    "happy": "happy", "proud": "celebrate", "relieved": "happy", "worried": "worried",
    "sad": "sad", "alert": "wave", "sleepy": "sleep", "startled": "startled", "loved": "loved"
  }
}
```

`description` is at most 200 characters, `name` at most 40, and `id` matches
`^[a-z0-9][a-z0-9-]{0,31}$` and equals the folder name. The exact schema is
`src/core/petpack.ts`.

## 2. Sprite sheet rules

- Grid: each row = one animation, frames left → right, all frames the same size.
- Transparent background (PNG/WebP with alpha). Max sheet size 2048×2048.
- Required animations: `idle`, `think`, `work`, `wave`, `happy`, `worried`, `sleep`.
  Missing optional ones fall back (`celebrate`, `loved`, `dance` → `happy`; `sad` → `worried`;
  `blink`, `startled`, `dragged` → `idle`).
- `pixelArt: true` → renderer uses `image-rendering: pixelated`.
- Draw the pet standing near the bottom of the frame and leave head room for jumps and particles.

## 3. How the renderer plays a pack

- The animation comes from `emotionMap`. `dragged` replaces it while the pet is being dragged.
- A one-shot (`loop: false`) plays once and moves to `next`. While the same emotion lasts it
  replays up to twice, 1.6 s apart.
- `blink` plays every 3–7 s while the pet is idle.
- `dance` is used now and then for `happy` / `proud`, once bond level *Partner* unlocks it.
- A wait that has become calm shows `idle` with a small "?" badge (no badge in quiet mode).
- Size is `frame × scale × user scale`, snapped to whole device pixels when close.
- With reduced motion one expressive frame is held (the middle frame; the first for `idle`).
- Opaque pixels of the `idle` row form the clickable area on Windows and macOS. Pixels below 50%
  alpha, such as soft shadows, do not count. On Linux the area covers everything any frame draws.

## 4. Validation

- Validate with zod on load; on failure, log the reason and fall back to the default pet.
- Check the sheet's dimensions ≥ `max(row+1) × frame.height` and `max(frames) × frame.width`.
- Never execute anything from a pack; only JSON and images are read.
- `mochi doctor --pet <id>` reports what is wrong with a pack.

## 5. Speech lines (`lines.en.json`)

`key → bond level → string[]`. Keys are the emotion names plus `done`, `milestone`, `recap`,
`morning`, `lateNight`, `welcomeBack` and `weekend`. Levels are `new`, `buddy`, `partner`, `best`;
a higher level adds its lines to the lower ones. A pack's list replaces the default list for the
same key and level, so provide all four levels for a pet that always speaks in its own voice.
Lines are at most 80 characters (built-ins keep to 60), use `{project}` and `{tool}`, and give each
key a line that needs no placeholder. Kind pet: no guilt (see `EMOTION_ENGINE.md` §7).

## 6. Built-in pets (all original designs)

| id | Concept | Personality |
|---|---|---|
| `mochi` | Soft rice-cake blob, pastel pink, tiny leaf on top | cheerful, calm |
| `bolt` | Small tin robot whose antenna lamp changes colour with its mood | energetic, chatty |
| `sprout` | Potted seedling that blooms when celebrating or dancing | curious, quiet |
| `pebble` | Mossy little stone with one tiny flower | calm, steady |
| `nimbus` | Small floating cloud in a nightcap; rains when sad, rainbow when proud | sleepy, gentle |
| `ember` | Tiny friendly flame whose colour follows its mood | warm, lively |

## 7. Generating the art

`npm run sprites` (`scripts/gen-sprites.ts`) draws every built-in pet into `pets/<id>/`
(`pet.json`, `spritesheet.png`, `preview.png`) and writes `build/icon.png` (512×512) and
`build/tray.png` (32×32). Output is deterministic and tests compare it with the committed files, so
run it after changing any drawing code. `lines.en.json` files are written by hand.

- `scripts/sprites/pets/<id>.ts` draws one creature.
- `plugin/skills/hatch-pet/lib/` is the shared dependency-free library: PNG encoder, shapes,
  faces, particles and the choreography for all 14 animations.

## 8. `/mochi:hatch-pet` skill

`plugin/skills/hatch-pet/SKILL.md` guides Claude Code to:
1. Ask for or take a description ("a sleepy cloud who likes Rust"), and insist on original designs.
2. Choose a name, id and personality.
3. Copy `template.cjs` to a temporary folder and redraw it with the library (Node only, no
   `npm install`).
4. Run it to write the pack to `~/.mochi/pets/<id>/`, then look at the enlarged review sheet and
   iterate.
5. Validate with `doctor --pet <id>`, then `switch <id>`, using the plugin's bundled CLI.
