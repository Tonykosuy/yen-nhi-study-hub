export type ChimeType = 'water' | 'break' | 'success' | 'message';
export type AmbientSoundType = 'rain' | 'cafe' | 'waves' | 'chimes';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx) sharedCtx = new AudioCtx();
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function playChime(type: ChimeType): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (
    freq: number,
    startOffset: number,
    duration: number,
    gainPeak = 0.08,
    oscType: OscillatorType = 'sine'
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = oscType;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.05);
  };

  if (type === 'water') {
    playTone(587.33, 0, 0.22, 0.07);
    playTone(880, 0.12, 0.3, 0.06);
  } else if (type === 'break') {
    playTone(523.25, 0, 0.35, 0.08);
    playTone(659.25, 0.18, 0.35, 0.08);
    playTone(783.99, 0.36, 0.55, 0.09);
  } else if (type === 'success') {
    playTone(659.25, 0, 0.2, 0.07);
    playTone(783.99, 0.12, 0.22, 0.07);
    playTone(1046.5, 0.24, 0.45, 0.08);
  } else {
    playTone(740, 0, 0.16, 0.045);
    playTone(987.77, 0.08, 0.22, 0.04);
  }
}

export class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private intervalId: number | null = null;
  public currentType: AmbientSoundType | null = null;

  public start(type: AmbientSoundType, volume = 0.45): void {
    this.stop();
    const ctx = getAudioContext();
    if (!ctx) return;
    this.ctx = ctx;
    this.currentType = type;

    const master = ctx.createGain();
    master.gain.setValueAtTime(Math.max(0.01, Math.min(1, volume)) * 0.25, ctx.currentTime);
    master.connect(ctx.destination);
    this.masterGain = master;

    if (type === 'chimes') {
      const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      const strike = () => {
        if (!this.ctx || !this.masterGain) return;
        const freq = notes[Math.floor(Math.random() * notes.length)];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        g.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.25, this.ctx.currentTime + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 2.2);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 2.3);
      };
      strike();
      this.intervalId = window.setInterval(strike, 2200);
      return;
    }

    // Create looping soft noise buffer for rain / cafe / waves
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Pink/brown-ish filtered noise
      output[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = output[i];
      output[i] *= 3.2;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    if (type === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.7;
    } else if (type === 'cafe') {
      filter.type = 'lowpass';
      filter.frequency.value = 480;
    } else {
      // waves
      filter.type = 'lowpass';
      filter.frequency.value = 380;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 220;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);
    }

    noise.connect(filter);
    filter.connect(master);
    noise.start();
    this.activeNodes.push(noise, filter);
  }

  public setVolume(volume: number): void {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        Math.max(0.01, Math.min(1, volume)) * 0.25,
        this.ctx.currentTime,
        0.05
      );
    }
  }

  public stop(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    }
    this.activeNodes = [];
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // ignore
      }
      this.masterGain = null;
    }
    this.currentType = null;
  }
}
