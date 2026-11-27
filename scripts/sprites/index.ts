// Every built-in pet, in the order they are listed to the user.
import type { PetDef } from '../../plugin/skills/hatch-pet/lib/index.cjs';
import { bolt } from './pets/bolt';
import { ember } from './pets/ember';
import { mochi } from './pets/mochi';
import { nimbus } from './pets/nimbus';
import { pebble } from './pets/pebble';
import { sprout } from './pets/sprout';

export const BUILT_IN_PETS: PetDef[] = [mochi, bolt, sprout, pebble, nimbus, ember];
