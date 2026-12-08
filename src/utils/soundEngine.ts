import { SoundProfile } from '../types/keyboard';

class MechanicalSoundEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public playKeyPress(profile: SoundProfile, isSpaceOrEnter = false) {
    if (profile === 'silent') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pitchScale = isSpaceOrEnter ? 0.78 : 0.96 + Math.random() * 0.08;

    // Short noise burst for keycap contact
    const bufferSize = Math.floor(ctx.sampleRate * 0.028);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (profile === 'mx-blue') {
      // Crisp high-mid click jacket + bottom-out
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2800 * pitchScale, now);
      filter.Q.setValueAtTime(2.6, now);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

      // Secondary click transient
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1950 * pitchScale, now);
      osc.frequency.exponentialRampToValueAtTime(620 * pitchScale, now + 0.018);
      oscGain.gain.setValueAtTime(0.14, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.022);
    } else if (profile === 'mx-brown') {
      // Soft tactile bump
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450 * pitchScale, now);
      filter.Q.setValueAtTime(1.5, now);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);
    } else if (profile === 'mx-red') {
      // Smooth damped linear bottom-out
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950 * pitchScale, now);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
    } else {
      // topre-thock: deep rounded dome thock
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(640 * pitchScale, now);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

      const thock = ctx.createOscillator();
      const thockGain = ctx.createGain();
      thock.type = 'sine';
      thock.frequency.setValueAtTime(185 * pitchScale, now);
      thock.frequency.exponentialRampToValueAtTime(68 * pitchScale, now + 0.034);
      thockGain.gain.setValueAtTime(0.2, now);
      thockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      thock.connect(thockGain);
      thockGain.connect(ctx.destination);
      thock.start(now);
      thock.stop(now + 0.04);
    }

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }
}

export const soundEngine = new MechanicalSoundEngine();

export function triggerHaptic(enabled: boolean, durationMs = 10) {
  if (!enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    navigator.vibrate(durationMs);
  } catch {
    // Ignore on unsupported browsers
  }
}
