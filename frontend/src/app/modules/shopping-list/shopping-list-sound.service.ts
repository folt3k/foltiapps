import { Service } from '@angular/core';

@Service()
export class ShoppingListSoundService {
  private context: AudioContext | null = null;

  playCheck(): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    gain.connect(ctx.destination);

    const tone = (frequency: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, now + start);
      osc.connect(gain);
      osc.start(now + start);
      osc.stop(now + start + duration);
    };

    tone(330, 0, 0.14);
    tone(440, 0.07, 0.18);
  }

  private ensureContext(): AudioContext | null {
    if (this.context) {
      return this.context;
    }
    if (typeof AudioContext === 'undefined') {
      return null;
    }
    this.context = new AudioContext();
    return this.context;
  }
}
