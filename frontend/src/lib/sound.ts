let ctx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainVal = 0.14,
  delaySec = 0
) {
  if (muted) return;
  const audio = getCtx();
  if (!audio) return;
  try {
    const startAt = audio.currentTime + delaySec;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(gainVal, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(startAt);
    osc.stop(startAt + duration + 0.02);
  } catch {
    // ignore audio errors
  }
}

export const sound = {
  isMuted: () => muted,
  toggleMute: () => {
    muted = !muted;
    return muted;
  },
  tocarClick: (tecla?: string) => {
    if (muted) return;
    const audio = getCtx();
    if (!audio) return;
    try {
      const t = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const isBackspace = tecla === 'Backspace' || tecla === '⌫';
      osc.type = 'square';
      if (isBackspace) {
        osc.frequency.setValueAtTime(420, t);
        osc.frequency.exponentialRampToValueAtTime(240, t + 0.045);
      } else {
        // Pequena variação tonal eletrônica por dígito para soar como sintetizador/calculadora
        const digitOffset = tecla && tecla >= '0' && tecla <= '9' ? Number(tecla) * 28 : 110;
        const base = 760 + digitOffset;
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * 1.28, t + 0.032);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.045);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.05);
    } catch {
      // ignore audio errors
    }
  },
  tocarAcerto: (sequencia = 1, rapido = false) => {
    // Acorde/arpejo ascendente satisfatório (C5 -> E5 -> G5 -> C6) com brilho harmônico
    const pitchBoost = Math.min(4, Math.floor((sequencia - 1) / 3)) * 0.06;
    const mult = 1 + pitchBoost;
    const notas = rapido
      ? [523.25 * mult, 659.25 * mult, 783.99 * mult, 1046.5 * mult]
      : [523.25 * mult, 659.25 * mult, 783.99 * mult];

    notas.forEach((freq, idx) => {
      const delay = idx * 0.055;
      const isLast = idx === notas.length - 1;
      const dur = isLast ? 0.28 : 0.12;
      playTone(freq, dur, 'triangle', isLast ? 0.18 : 0.13, delay);
      // Harmônico suave uma oitava acima para dar brilho cristalino
      playTone(freq * 2, dur * 0.85, 'sine', isLast ? 0.07 : 0.04, delay);
    });
  },
  tocarErro: () => {
    playTone(220, 0.14, 'sawtooth', 0.11, 0);
    playTone(165, 0.2, 'sawtooth', 0.11, 0.09);
  },
  tocarRecorde: () => {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      playTone(f, idx === 4 ? 0.35 : 0.16, 'triangle', 0.16, idx * 0.085);
    });
  },
};
