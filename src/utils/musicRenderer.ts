import {
  MusicMoodId,
  detectMusicBpm,
  detectMusicDurationSec,
  detectMusicMood,
  extractShortTitle,
} from './mediaIntent';

export interface RenderedMusicTrack {
  id: string;
  title: string;
  mood: MusicMoodId;
  moodLabel: string;
  bpm: number;
  keyLabel: string;
  durationSec: number;
  instrumentSummary: string;
  lyrics?: string;
  url: string;
  blob: Blob;
  waveform: number[];
}

interface GenrePreset {
  label: string;
  defaultBpm: number;
  progressions: number[][][]; // Multiple distinct chord progressions (MIDI notes)
  leadWave: OscillatorType;
  padWave: OscillatorType;
  bassWave: OscillatorType;
  padGain: number;
  leadGain: number;
  bassGain: number;
  kickGain: number;
  snareGain: number;
  hatGain: number;
  filterCutoff: number;
  drumPattern: 'ambient' | 'lofi' | 'four' | 'rock' | 'dangdut' | 'jazz' | 'pop' | 'retro';
  instrumentHint: string;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function hashPrompt(text: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function makeRng(seed: number): () => number {
  let s = (seed >>> 0) || 1234567;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const GENRE_PRESETS: Record<MusicMoodId, GenrePreset> = {
  glacial: {
    label: 'Glacial Ambient / Es',
    defaultBpm: 72,
    progressions: [
      [[62, 65, 69, 72], [58, 62, 65, 69], [60, 64, 67, 71], [57, 60, 64, 67]],
      [[60, 67, 70, 74], [56, 63, 67, 70], [58, 62, 65, 69], [55, 58, 62, 67]],
      [[64, 67, 71, 74], [60, 64, 67, 71], [62, 66, 69, 72], [59, 62, 66, 69]],
    ],
    leadWave: 'sine',
    padWave: 'sine',
    bassWave: 'sine',
    padGain: 0.17,
    leadGain: 0.13,
    bassGain: 0.22,
    kickGain: 0,
    snareGain: 0,
    hatGain: 0.03,
    filterCutoff: 1900,
    drumPattern: 'ambient',
    instrumentHint: 'Pad Es + Lonceng Kristal',
  },
  lofi: {
    label: 'Lo-Fi Chill / Santai',
    defaultBpm: 80,
    progressions: [
      [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]],
      [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67], [60, 64, 67, 71]],
      [[58, 62, 65, 69], [55, 58, 62, 65], [53, 57, 60, 64], [55, 58, 62, 67]],
    ],
    leadWave: 'triangle',
    padWave: 'triangle',
    bassWave: 'sine',
    padGain: 0.14,
    leadGain: 0.11,
    bassGain: 0.26,
    kickGain: 0.36,
    snareGain: 0.18,
    hatGain: 0.055,
    filterCutoff: 1200,
    drumPattern: 'lofi',
    instrumentHint: 'Electric Piano + Vinyl Drum',
  },
  sad: {
    label: 'Ballad Sedih / Piano',
    defaultBpm: 68,
    progressions: [
      [[57, 60, 64, 69], [53, 57, 60, 65], [60, 64, 67, 72], [55, 59, 62, 67]],
      [[62, 65, 69, 74], [58, 62, 65, 70], [53, 57, 60, 65], [57, 60, 64, 69]],
      [[64, 67, 71, 76], [60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69]],
    ],
    leadWave: 'triangle',
    padWave: 'sine',
    bassWave: 'sine',
    padGain: 0.16,
    leadGain: 0.15,
    bassGain: 0.22,
    kickGain: 0.16,
    snareGain: 0.07,
    hatGain: 0.02,
    filterCutoff: 1550,
    drumPattern: 'ambient',
    instrumentHint: 'Piano Melankolis + String',
  },
  epic: {
    label: 'Sinematik / Anime Epic',
    defaultBpm: 114,
    progressions: [
      [[52, 59, 64, 67], [48, 55, 60, 64], [55, 59, 62, 67], [50, 57, 62, 66]],
      [[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 55, 59, 64]],
      [[50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [55, 58, 62, 67]],
    ],
    leadWave: 'sawtooth',
    padWave: 'sawtooth',
    bassWave: 'sawtooth',
    padGain: 0.13,
    leadGain: 0.14,
    bassGain: 0.24,
    kickGain: 0.48,
    snareGain: 0.28,
    hatGain: 0.08,
    filterCutoff: 2100,
    drumPattern: 'four',
    instrumentHint: 'Brass Synth + Taiko Beat',
  },
  cyber: {
    label: 'Cyber Bass / Synthwave',
    defaultBpm: 122,
    progressions: [
      [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]],
      [[55, 58, 62], [51, 55, 58], [53, 56, 60], [50, 53, 57]],
      [[52, 55, 59], [48, 52, 55], [50, 54, 57], [55, 59, 62]],
    ],
    leadWave: 'sawtooth',
    padWave: 'square',
    bassWave: 'sawtooth',
    padGain: 0.1,
    leadGain: 0.16,
    bassGain: 0.3,
    kickGain: 0.55,
    snareGain: 0.3,
    hatGain: 0.11,
    filterCutoff: 2400,
    drumPattern: 'four',
    instrumentHint: 'Sub 808 + Synthwave Lead',
  },
  dj: {
    label: 'DJ / Jedag-Jedug EDM',
    defaultBpm: 132,
    progressions: [
      [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]],
      [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]],
      [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 60, 64]],
    ],
    leadWave: 'sawtooth',
    padWave: 'sawtooth',
    bassWave: 'square',
    padGain: 0.12,
    leadGain: 0.18,
    bassGain: 0.36,
    kickGain: 0.68,
    snareGain: 0.34,
    hatGain: 0.13,
    filterCutoff: 3200,
    drumPattern: 'four',
    instrumentHint: 'Kick Punch + Bass Jedag-Jedug',
  },
  rock: {
    label: 'Rock / Gitar Energi',
    defaultBpm: 136,
    progressions: [
      [[52, 59, 64], [55, 62, 67], [57, 64, 69], [53, 60, 65]],
      [[57, 64, 69], [53, 60, 65], [55, 62, 67], [52, 59, 64]],
      [[50, 57, 62], [53, 60, 65], [55, 62, 67], [50, 57, 62]],
    ],
    leadWave: 'sawtooth',
    padWave: 'sawtooth',
    bassWave: 'sawtooth',
    padGain: 0.16,
    leadGain: 0.16,
    bassGain: 0.28,
    kickGain: 0.56,
    snareGain: 0.42,
    hatGain: 0.12,
    filterCutoff: 2700,
    drumPattern: 'rock',
    instrumentHint: 'Power Chord + Rock Drum',
  },
  dangdut: {
    label: 'Dangdut / Koplo Groove',
    defaultBpm: 126,
    progressions: [
      [[57, 60, 64], [50, 53, 57], [55, 59, 62], [52, 56, 59]],
      [[55, 59, 62], [60, 64, 67], [50, 54, 57], [55, 59, 62]],
      [[52, 55, 59], [57, 60, 64], [53, 57, 60], [52, 56, 59]],
    ],
    leadWave: 'triangle',
    padWave: 'square',
    bassWave: 'triangle',
    padGain: 0.11,
    leadGain: 0.17,
    bassGain: 0.3,
    kickGain: 0.46,
    snareGain: 0.38,
    hatGain: 0.1,
    filterCutoff: 2600,
    drumPattern: 'dangdut',
    instrumentHint: 'Kendang Tak-Tung + Suling Synth',
  },
  jazz: {
    label: 'Jazz / Bossa Kafe',
    defaultBpm: 96,
    progressions: [
      [[50, 53, 57, 60], [55, 59, 62, 65], [60, 64, 67, 71], [57, 60, 64, 67]],
      [[53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62], [57, 61, 64, 67]],
      [[58, 62, 65, 69], [55, 58, 62, 65], [50, 53, 57, 60], [55, 59, 62, 65]],
    ],
    leadWave: 'sine',
    padWave: 'triangle',
    bassWave: 'triangle',
    padGain: 0.13,
    leadGain: 0.12,
    bassGain: 0.27,
    kickGain: 0.22,
    snareGain: 0.12,
    hatGain: 0.065,
    filterCutoff: 1950,
    drumPattern: 'jazz',
    instrumentHint: 'Walking Bass + Rhodes Jazz',
  },
  happy: {
    label: 'Pop Ceria / Upbeat',
    defaultBpm: 118,
    progressions: [
      [[55, 59, 62, 67], [50, 54, 57, 62], [52, 55, 59, 64], [48, 52, 55, 60]],
      [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]],
      [[57, 61, 64, 69], [52, 56, 59, 64], [54, 57, 61, 66], [50, 54, 57, 62]],
    ],
    leadWave: 'triangle',
    padWave: 'triangle',
    bassWave: 'sine',
    padGain: 0.13,
    leadGain: 0.14,
    bassGain: 0.24,
    kickGain: 0.4,
    snareGain: 0.22,
    hatGain: 0.085,
    filterCutoff: 2800,
    drumPattern: 'pop',
    instrumentHint: 'Pluck Ceria + Pop Beat',
  },
  retro: {
    label: 'Retro 8-Bit / Chiptune',
    defaultBpm: 142,
    progressions: [
      [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]],
      [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]],
      [[62, 66, 69], [55, 59, 62], [57, 61, 64], [50, 54, 57]],
    ],
    leadWave: 'square',
    padWave: 'square',
    bassWave: 'triangle',
    padGain: 0.075,
    leadGain: 0.12,
    bassGain: 0.24,
    kickGain: 0.4,
    snareGain: 0.26,
    hatGain: 0.08,
    filterCutoff: 3800,
    drumPattern: 'retro',
    instrumentHint: 'Square 8-Bit + Arcade Drum',
  },
};

function resolveInstrumentWave(prompt: string, fallback: OscillatorType): {
  wave: OscillatorType;
  customLabel?: string;
} {
  const p = prompt.toLowerCase();
  if (/(seruling|flute|suling)/.test(p)) return { wave: 'sine', customLabel: 'Lead Seruling' };
  if (/(piano|keyboard|organ)/.test(p)) return { wave: 'triangle', customLabel: 'Piano' };
  if (/(gitar|guitar|rock|metal)/.test(p)) return { wave: 'sawtooth', customLabel: 'Gitar Synth' };
  if (/(8[\s-]*bit|chiptune|arcade)/.test(p)) return { wave: 'square', customLabel: 'Chiptune 8-Bit' };
  if (/(lonceng|bell|chime|kristal)/.test(p)) return { wave: 'sine', customLabel: 'Bell Kristal' };
  return { wave: fallback };
}

function encodeWavFromBuffer(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i] ?? 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function computeWaveformPeaks(buffer: AudioBuffer, bars = 36): number[] {
  const data = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(data.length / bars));
  const peaks: number[] = [];
  let maxPeak = 0.001;
  for (let b = 0; b < bars; b++) {
    let sum = 0;
    const start = b * blockSize;
    const end = Math.min(data.length, start + blockSize);
    for (let i = start; i < end; i++) {
      sum += Math.abs(data[i]);
    }
    const avg = sum / Math.max(1, end - start);
    peaks.push(avg);
    if (avg > maxPeak) maxPeak = avg;
  }
  return peaks.map((p) => Math.max(0.16, Math.min(1, p / maxPeak)));
}

function triggerKick(ctx: OfflineAudioContext, dest: AudioNode, time: number, gainAmt: number, pitch = 150) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(pitch, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.13);
  g.gain.setValueAtTime(gainAmt, time);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);
  osc.connect(g);
  g.connect(dest);
  osc.start(time);
  osc.stop(time + 0.26);
}

function triggerSnareOrKendang(
  ctx: OfflineAudioContext,
  noiseBuffer: AudioBuffer,
  dest: AudioNode,
  time: number,
  gainAmt: number,
  isKendang = false
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(isKendang ? 1200 : 2100, time);
  bp.Q.setValueAtTime(isKendang ? 2.4 : 0.9, time);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gainAmt, time);
  g.gain.exponentialRampToValueAtTime(0.0001, time + (isKendang ? 0.11 : 0.14));
  src.connect(bp);
  bp.connect(g);
  g.connect(dest);
  src.start(time);
  src.stop(time + 0.16);

  if (isKendang) {
    // Classic "tak-tung" resonant membrane tone
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(220, time);
    body.frequency.exponentialRampToValueAtTime(115, time + 0.12);
    bg.gain.setValueAtTime(gainAmt * 0.9, time);
    bg.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
    body.connect(bg);
    bg.connect(dest);
    body.start(time);
    body.stop(time + 0.18);
  }
}

export async function renderMusicTrackFromPrompt(
  prompt: string,
  options?: { mood?: MusicMoodId; durationSec?: number; seed?: number; lyrics?: string }
): Promise<RenderedMusicTrack> {
  const mood = options?.mood ?? detectMusicMood(prompt);
  const preset = GENRE_PRESETS[mood];
  const bpm = detectMusicBpm(prompt, preset.defaultBpm);
  const durationSec = Math.max(8, Math.min(45, options?.durationSec ?? detectMusicDurationSec(prompt, 18)));

  // Combine full prompt hash + optional variation seed so every different prompt creates a truly DIFFERENT song!
  const combinedSeed = (hashPrompt(prompt.trim().toLowerCase() + ':' + mood) ^ ((options?.seed ?? 0) * 2654435761)) >>> 0;
  const rng = makeRng(combinedSeed);

  // Pick unique progression, key transpose, and melodic motif from the prompt hash
  const progressionBase = preset.progressions[Math.floor(rng() * preset.progressions.length)];
  const transpose = Math.floor(rng() * 9) - 4; // -4 .. +4 semitones
  const rootMidi = progressionBase[0][0] + transpose;
  const keyLabel = `${NOTE_NAMES[((rootMidi % 12) + 12) % 12]} ${mood === 'happy' || mood === 'jazz' ? 'Major' : 'Minor'}`;
  const title = extractShortTitle(prompt, preset.label);
  const leadResolved = resolveInstrumentWave(prompt, preset.leadWave);

  // Build unique 8-step melody motif (chord tone indexes + -1 for natural rest)
  const melodyMotifA = Array.from({ length: 8 }, (_, i) => {
    if (i === 0) return 0;
    if (rng() < 0.22) return -1;
    return Math.floor(rng() * 4);
  });
  const melodyMotifB = Array.from({ length: 8 }, (_, i) => {
    if (i === 0 || i === 4) return Math.floor(rng() * 3) + 1;
    if (rng() < 0.18) return -1;
    return Math.floor(rng() * 4);
  });
  const melodyOctaveLift = Array.from({ length: 8 }, () => (rng() < 0.35 ? 12 : 0));

  const sampleRate = 32000;
  const totalSamples = Math.floor(sampleRate * durationSec);

  const OfflineCtor =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;

  if (!OfflineCtor) {
    throw new Error('Perangkat ini belum mendukung render audio Web Audio.');
  }

  const ctx = new OfflineCtor(2, totalSamples, sampleRate);

  const masterFilter = ctx.createBiquadFilter();
  masterFilter.type = 'lowpass';
  masterFilter.frequency.setValueAtTime(preset.filterCutoff, 0);
  masterFilter.Q.setValueAtTime(0.85, 0);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.001, 0);
  masterGain.gain.linearRampToValueAtTime(0.82, 0.55);
  masterGain.gain.setValueAtTime(0.82, Math.max(0.8, durationSec - 1.5));
  masterGain.gain.exponentialRampToValueAtTime(0.001, durationSec);

  masterFilter.connect(masterGain);
  masterGain.connect(ctx.destination);

  // Reusable noise buffer
  const noiseBuffer = ctx.createBuffer(1, sampleRate * 2, sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseData.length; i++) {
    noiseData[i] = Math.random() * 2 - 1;
  }

  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;
  const totalBars = Math.ceil(durationSec / barSec);

  for (let bar = 0; bar < totalBars; bar++) {
    const isChorus = bar >= Math.floor(totalBars / 2);
    const chord = progressionBase[bar % progressionBase.length].map((m) => m + transpose);
    const barStart = bar * barSec;
    if (barStart >= durationSec) break;

    // 1. Chord pad / guitar / piano bed
    chord.forEach((midi, idx) => {
      const freq = midiToFreq(midi);
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();

      osc.type = preset.padWave;
      osc.frequency.setValueAtTime(freq, barStart);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * (idx % 2 === 0 ? 1.004 : 0.996), barStart);

      const perNote = (preset.padGain * (isChorus ? 1.15 : 0.92)) / chord.length;
      if (mood === 'rock' || mood === 'dj') {
        // Rhythmic eighth-note power chug
        const hits = 4;
        const hitLen = barSec / hits;
        for (let h = 0; h < hits; h++) {
          const ht = barStart + h * hitLen;
          if (ht >= durationSec) break;
          g.gain.setValueAtTime(0.0001, ht);
          g.gain.linearRampToValueAtTime(perNote * 1.4, ht + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, Math.min(durationSec, ht + hitLen * 0.88));
        }
      } else {
        g.gain.setValueAtTime(0.0001, barStart);
        g.gain.linearRampToValueAtTime(perNote, barStart + Math.min(0.32, barSec * 0.25));
        g.gain.setValueAtTime(perNote * 0.82, barStart + barSec * 0.72);
        g.gain.exponentialRampToValueAtTime(0.0001, Math.min(durationSec, barStart + barSec + 0.25));
      }

      osc.connect(g);
      osc2.connect(g);
      g.connect(masterFilter);
      osc.start(barStart);
      osc2.start(barStart);
      osc.stop(Math.min(durationSec, barStart + barSec + 0.3));
      osc2.stop(Math.min(durationSec, barStart + barSec + 0.3));
    });

    // 2. Bassline tailored to genre
    const bassSteps = preset.drumPattern === 'jazz' || preset.drumPattern === 'dangdut' ? 4 : preset.drumPattern === 'four' ? 8 : 2;
    const bassLen = barSec / bassSteps;
    for (let bs = 0; bs < bassSteps; bs++) {
      const bt = barStart + bs * bassLen;
      if (bt >= durationSec - 0.04) break;
      const bassNote =
        preset.drumPattern === 'jazz'
          ? chord[bs % chord.length] - 24
          : preset.drumPattern === 'dangdut'
          ? chord[bs % 2 === 0 ? 0 : 2 % chord.length] - 24
          : chord[0] - 24 + (bs % 4 === 3 && isChorus ? 7 : 0);

      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = preset.bassWave;
      bOsc.frequency.setValueAtTime(midiToFreq(bassNote), bt);
      bGain.gain.setValueAtTime(0.0001, bt);
      bGain.gain.linearRampToValueAtTime(preset.bassGain, bt + 0.02);
      bGain.gain.exponentialRampToValueAtTime(0.0001, Math.min(durationSec, bt + bassLen * 0.92));
      bOsc.connect(bGain);
      bGain.connect(masterFilter);
      bOsc.start(bt);
      bOsc.stop(Math.min(durationSec, bt + bassLen));
    }

    // 3. Unique Lead Melody Motif (switches from Verse A to Chorus B lift!)
    const motif = isChorus ? melodyMotifB : melodyMotifA;
    const stepDur = barSec / motif.length;
    motif.forEach((chordIdxChoice, step) => {
      if (chordIdxChoice < 0) return;
      const t = barStart + step * stepDur;
      if (t >= durationSec - 0.06) return;

      const baseMidi = chord[chordIdxChoice % chord.length];
      const finalMidi = baseMidi + (isChorus ? 12 : 0) + (mood === 'glacial' ? 12 : melodyOctaveLift[step]);
      const lead = ctx.createOscillator();
      const lGain = ctx.createGain();
      lead.type = leadResolved.wave;
      lead.frequency.setValueAtTime(midiToFreq(finalMidi), t);

      // Gentle vibrato for dangdut/sad/glacial expressiveness
      if (mood === 'dangdut' || mood === 'sad' || mood === 'glacial') {
        const lfo = ctx.createOscillator();
        const lfoG = ctx.createGain();
        lfo.frequency.setValueAtTime(5.2, t);
        lfoG.gain.setValueAtTime(4.5, t);
        lfo.connect(lfoG);
        lfoG.connect(lead.frequency);
        lfo.start(t);
        lfo.stop(Math.min(durationSec, t + stepDur * 1.4));
      }

      const amp = preset.leadGain * (step % 2 === 0 ? 1 : 0.72) * (isChorus ? 1.15 : 0.9);
      lGain.gain.setValueAtTime(0.0001, t);
      lGain.gain.linearRampToValueAtTime(amp, t + 0.015);
      lGain.gain.exponentialRampToValueAtTime(
        0.0001,
        Math.min(durationSec, t + (mood === 'glacial' ? stepDur * 1.9 : stepDur * 0.95))
      );

      lead.connect(lGain);
      lGain.connect(masterFilter);
      lead.start(t);
      lead.stop(Math.min(durationSec, t + stepDur * 2.0));
    });

    // 4. Genre-specific drums & percussion
    for (let step8 = 0; step8 < 8; step8++) {
      const dt = barStart + step8 * (beatSec / 2);
      if (dt >= durationSec - 0.04) break;

      if (preset.drumPattern === 'four') {
        if (step8 % 2 === 0 && preset.kickGain > 0) {
          triggerKick(ctx, masterGain, dt, preset.kickGain, mood === 'dj' ? 175 : 150);
        }
        if ((step8 === 2 || step8 === 6) && preset.snareGain > 0) {
          triggerSnareOrKendang(ctx, noiseBuffer, masterGain, dt, preset.snareGain, false);
        }
      } else if (preset.drumPattern === 'dangdut') {
        if (step8 === 0 || step8 === 3 || step8 === 6) {
          triggerKick(ctx, masterGain, dt, preset.kickGain, 130);
        }
        if (step8 === 2 || step8 === 5 || step8 === 7) {
          triggerSnareOrKendang(ctx, noiseBuffer, masterGain, dt, preset.snareGain, true);
        }
      } else if (preset.drumPattern === 'rock') {
        if (step8 === 0 || step8 === 3 || step8 === 4) {
          triggerKick(ctx, masterGain, dt, preset.kickGain, 145);
        }
        if (step8 === 2 || step8 === 6) {
          triggerSnareOrKendang(ctx, noiseBuffer, masterGain, dt, preset.snareGain, false);
        }
      } else if (preset.drumPattern === 'lofi' || preset.drumPattern === 'pop' || preset.drumPattern === 'retro') {
        if (step8 === 0 || (step8 === 5 && preset.drumPattern === 'lofi') || (step8 === 4 && preset.drumPattern !== 'lofi')) {
          triggerKick(ctx, masterGain, dt, preset.kickGain, 140);
        }
        if (step8 === 2 || step8 === 6) {
          triggerSnareOrKendang(ctx, noiseBuffer, masterGain, dt, preset.snareGain, false);
        }
      } else if (preset.drumPattern === 'jazz') {
        if (step8 === 0) triggerKick(ctx, masterGain, dt, preset.kickGain, 118);
        if (step8 === 5) triggerSnareOrKendang(ctx, noiseBuffer, masterGain, dt, preset.snareGain, false);
      }

      if (preset.hatGain > 0 && (preset.drumPattern !== 'ambient' || step8 === 0 || step8 === 4)) {
        const hat = ctx.createBufferSource();
        hat.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(mood === 'glacial' ? 7200 : 5600, dt);
        const hGain = ctx.createGain();
        hGain.gain.setValueAtTime(preset.hatGain * (step8 % 2 === 1 ? 1 : 0.6), dt);
        hGain.gain.exponentialRampToValueAtTime(0.0001, Math.min(durationSec, dt + (mood === 'glacial' ? 0.34 : 0.065)));
        hat.connect(hp);
        hp.connect(hGain);
        hGain.connect(masterGain);
        hat.start(dt);
        hat.stop(Math.min(durationSec, dt + 0.38));
      }
    }
  }

  const rendered = await ctx.startRendering();
  const blob = encodeWavFromBuffer(rendered);
  const url = URL.createObjectURL(blob);
  const waveform = computeWaveformPeaks(rendered, 36);

  return {
    id: `mus-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    mood,
    moodLabel: preset.label,
    bpm,
    keyLabel,
    durationSec,
    instrumentSummary: leadResolved.customLabel
      ? `${leadResolved.customLabel} · ${preset.instrumentHint}`
      : preset.instrumentHint,
    lyrics: options?.lyrics,
    url,
    blob,
    waveform,
  };
}
