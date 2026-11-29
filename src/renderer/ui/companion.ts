// The pet's companions on screen: the chat button's badge and the small "bring me back" face.
import type { MochiApi, PetAssets } from '../../core/ipc';
import type { PetViewState } from '../../core/types';
import { byId, setText } from './dom';

export function createCompanion(api: MochiApi, onChange: () => void) {
  const chatButton = byId('chat-button');
  const count = byId('chat-badge');
  const peek = byId<HTMLButtonElement>('peek');
  const face = byId<HTMLCanvasElement>('peek-face');
  const dot = byId('peek-dot');

  peek.addEventListener('click', () => void api.command({ cmd: 'wake' }));

  api.onChatBadge(({ open, docked, unread, busy }) => {
    count.hidden = unread === 0;
    setText(count, unread > 9 ? '9+' : String(unread));
    chatButton.classList.toggle('busy', busy && !open);
    chatButton.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('chat-open', open && docked);
    onChange();
  });

  return {
    peek,
    /** Draws the pet's resting face on the small button. */
    setPet({ manifest, sheet }: PetAssets): void {
      const image = new Image();
      image.onload = () => {
        const context = face.getContext('2d');
        if (!context) return;
        const { width, height } = manifest.frame;
        const row = manifest.animations['idle']?.row ?? 0;
        context.imageSmoothingEnabled = !manifest.pixelArt;
        context.clearRect(0, 0, face.width, face.height);
        context.drawImage(image, 0, row * height, width, height, 0, 0, face.width, face.height);
      };
      image.src = sheet;
    },
    update(view: PetViewState): void {
      peek.hidden = !view.tucked;
      dot.hidden = view.activity !== 'waiting';
      document.body.classList.toggle('tucked', view.tucked);
    },
  };
}
