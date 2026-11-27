// Template for a new Mochi pet. Copy it somewhere temporary, then redraw everything below.
// usage: node my-pet.cjs --lib "<skill folder>/lib" [--review sheet.png] [--force]
// Writes ~/.mochi/pets/<id>/ (MOCHI_HOME replaces ~/.mochi). No npm packages needed.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const option = (name) => {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? undefined : process.argv[at + 1];
};
const libDir = path.resolve(option('lib') ?? path.join(__dirname, 'lib'));
const lib = require(path.join(libDir, 'index.cjs'));
const { ellipse, polygon, union, ramp } = lib;

// 1. Who is this pet?
const meta = {
  id: 'dewdrop',
  name: 'Dewdrop',
  author: 'me',
  description: 'A round little water droplet who beams at every green run.',
  // Each trait is 0..1.
  personality: { cheer: 0.75, energy: 0.55, chattiness: 0.4, curiosity: 0.7 },
};

// 2. Palette: ramp() gives { fill, shade, light, outline } from one colour.
const BODY = ramp('#8fd8f0');

// 3. Shapes use local coordinates: 64x64, centred on x = 32, standing on y = 58.
const body = union(
  ellipse(32, 46, 17, 12),
  polygon([
    [17.5, 41],
    [25, 31],
    [31, 24],
    [33, 24],
    [39, 31],
    [46.5, 41],
  ]),
);

const def = {
  meta,
  shadow: 17, // half-width of the ground shadow
  handAt: [19, 49], // resting hand position: [distance from centre, y]
  faceY: 45, // eye height, so tears fall from the right place
  draw(stage) {
    const { accent } = stage.pose; // -1 droopy .. +1 perky: move something with it
    stage.paint(body, BODY);
    stage.paint(ellipse(32 + accent * 4, 23 - accent * 3, 2.6, 2.6), BODY);
    stage.detail(['.WW', 'WW.', 'W..'], 23, 38, { W: '#ffffff' });
    stage.face({ y: 45, gap: 5, mouthDy: 4 });
  },
  // Called for both hands; `active` is true while a pose is using them.
  hand(stage, _side, x, y, active) {
    if (active) lib.paint(stage.canvas, ellipse(x, y, 3.6, 3.4), BODY);
  },
};

// 4. Speech, in the pet's own voice. Keep lines short (80 characters at most) and kind.
//    Levels: new, buddy, partner, best. Higher levels add to the lower ones.
//    Placeholders: {project} and {tool}.
const first = (...lines) => ({ new: lines });
const lines = {
  content: first('Cool and calm.', 'Right here with you.'),
  focused: first('Flowing along with {tool}.', 'Drip by drip, nicely done.'),
  curious: first('Ooh, what is this?', 'Let me soak that in.'),
  excited: first('Splash! New session!', 'Hello, {project}!'),
  happy: first('That sparkles!', 'Fresh and lovely.'),
  proud: first('Saved! What a splash.', 'That one shines.'),
  relieved: first('Clear water again.', 'Phew, all better.'),
  worried: first('A ripple. Let us look.', 'We can sort this out.'),
  sad: first('A murky one. No rush.', 'Maybe a sip of water?'),
  alert: first('{project} needs you.', 'Your turn in {project}!'),
  sleepy: first('zzz... drifting...', 'A quiet little puddle.'),
  startled: first('Oh! Splish!', 'Check that one twice?'),
  loved: first('So warm. Thank you.', 'I am bubbling over.'),
  done: first('{project} is ready.', 'All done, come see!'),
  milestone: first('A first to remember!', 'Look how far we have come!'),
  recap: first('A good day of work.', 'We got lovely things done.'),
  morning: first('Good morning!', 'A fresh new day.'),
  lateNight: first('It is late. Tomorrow works too.', 'Rest is good for ideas.'),
  welcomeBack: first('Welcome back!', 'Lovely to see you.'),
  weekend: first('Weekend tinkering!', 'No rush today.'),
};

// 5. Write the pack.
const root = process.env.MOCHI_HOME || path.join(os.homedir(), '.mochi');
const target = path.join(root, 'pets', meta.id);
if (fs.existsSync(path.join(target, 'pet.json')) && !process.argv.includes('--force')) {
  console.error(`${target} already holds a pet. Pick another id, or pass --force to replace it.`);
  process.exit(1);
}
lib.writePack(target, def, lines);
console.log(`Hatched ${meta.name} in ${target}`);
const review = option('review');
if (review) {
  lib.writeReview(path.resolve(review), def);
  console.log(`Review sheet: ${path.resolve(review)}`);
}
