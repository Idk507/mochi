// Panel: pet switcher with previews.
import type { MochiApi } from '../../core/ipc';
import type { Command, PetSummary } from '../../core/protocol';
import { switchCommand } from '../logic/commands';
import { byId, el } from './dom';

function petButton(pet: PetSummary, onPick: () => void): HTMLButtonElement {
  const button = el('button', 'pet-choice');
  button.type = 'button';
  button.dataset['pet'] = pet.id;
  button.title = pet.description;
  if (pet.preview?.startsWith('data:image/')) {
    const image = el('img', 'pet-preview');
    image.src = pet.preview;
    image.alt = '';
    button.append(image);
  } else {
    button.append(el('span', 'pet-preview pet-preview-missing', pet.name.slice(0, 1)));
  }
  button.append(el('span', 'pet-name', pet.name));
  button.addEventListener('click', onPick);
  return button;
}

export function createPanelPets(api: MochiApi, send: (command: Command) => Promise<boolean>) {
  const grid = byId('pets');
  let current = '';

  function mark(): void {
    for (const button of grid.querySelectorAll<HTMLButtonElement>('.pet-choice')) {
      button.setAttribute('aria-pressed', String(button.dataset['pet'] === current));
    }
  }

  return {
    /** Reads the list again, so newly hatched pets appear. */
    async refresh(): Promise<void> {
      try {
        const pets = await api.listPets();
        grid.replaceChildren(
          ...pets.map((pet) => petButton(pet, () => void send(switchCommand(pet.id)))),
        );
        mark();
      } catch {
        grid.replaceChildren(el('p', 'hint', 'The pet list is not available right now.'));
      }
    },
    setCurrent(petId: string): void {
      current = petId;
      mark();
    },
  };
}
