// Short chirps synthesized on the spot: no audio files, nothing copied.
import type { SoundName } from '../logic/cues';

/** Frequencies in Hz, played one after another. */
const TUNES: Record<SoundName, number[]> = {
  needs: [660, 880, 660, 880],
  done: [784, 1047],
  cheer: [523, 659, 784, 1047],
  timer: [880, 784, 880, 1175],
};
const NOTE_SECONDS = 0.11;
const VOLUME = 0.07;

export function createSounds() {
  let audio: AudioContext | null = null;
  return {
    play(name: SoundName): void {
      try {
        audio ??= new AudioContext();
        void audio.resume();
        const start = audio.currentTime;
        TUNES[name].forEach((frequency, i) => {
          const oscillator = audio!.createOscillator();
          const gain = audio!.createGain();
          const at = start + i * NOTE_SECONDS;
          oscillator.type = 'triangle';
          oscillator.frequency.value = frequency;
          gain.gain.setValueAtTime(VOLUME, at);
          gain.gain.exponentialRampToValueAtTime(0.001, at + NOTE_SECONDS);
          oscillator.connect(gain).connect(audio!.destination);
          oscillator.start(at);
          oscillator.stop(at + NOTE_SECONDS);
        });
      } catch (error) {
        console.warn('Mochi could not play a sound', error);
      }
    },
  };
}
