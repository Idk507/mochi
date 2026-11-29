// Reads new replies aloud with the computer's own voice: offline and free.
import type { ChatState } from '../../core/chat';
import { speakable } from '../../core/markdown';
import { newReply } from '../logic/chatView';

export function createVoice() {
  let last: ChatState | null = null;
  const stop = (): void => window.speechSynthesis?.cancel();

  return {
    stop,
    update(state: ChatState): void {
      const text = state.voice ? newReply(last, state) : null;
      last = state;
      if (!text || !window.speechSynthesis) return;
      const words = speakable(text);
      if (!words) return;
      stop();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(words));
    },
  };
}
