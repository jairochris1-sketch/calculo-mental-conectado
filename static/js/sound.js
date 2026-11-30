/* ══════════════════════════════════════════════════════════
   SISTEMA DE EFEITOS SONOROS (WEB AUDIO API)
   Sintetizador puro de altíssima fidelidade - sem dependências externas!
   Garante funcionamento imediato em qualquer navegador.
   ══════════════════════════════════════════════════════════ */

class SoundSystem {
  constructor() {
    this.ctx = null;
    this.masterCompressor = null;
    this.masterGain = null;
    this.muted = false;
    this.initOnFirstInteraction();
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();

        // Dynamics Compressor de estúdio: cola as camadas, confere punch aveludado e evita distorções
        this.masterCompressor = this.ctx.createDynamicsCompressor();
        this.masterCompressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
        this.masterCompressor.knee.setValueAtTime(10, this.ctx.currentTime);
        this.masterCompressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.masterCompressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
        this.masterCompressor.release.setValueAtTime(0.12, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.95, this.ctx.currentTime);

        this.masterCompressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  getDest() {
    return this.masterCompressor || (this.ctx ? this.ctx.destination : null);
  }

  initOnFirstInteraction() {
    const unlock = () => {
      this.init();
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
    window.addEventListener('click', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchstart', unlock);
  }

  playTone(freq, type = 'sine', duration = 0.15, gainVal = 0.15) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const dest = this.getDest();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(dest);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn('Audio error:', e);
    }
  }

  // Som suave ao digitar cada tecla/número (feedback tátil de madeira/tecla suave)
  playKeypress() {
    this.playTone(520, 'sine', 0.035, 0.04);
  }

  // EFEITO SONORO HIPER-SATISFATÓRIO DE ACERTO (Camadas: Pop tátil + Glockenspiel Dourado + Shimmer)
  playCorrect(isFast = false, combo = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const dest = this.getDest();

    // 1. POP TÁTIL ORGÂNICO (Sensação física de encaixe perfeito ao confirmar)
    try {
      const popOsc = this.ctx.createOscillator();
      const popGain = this.ctx.createGain();
      popOsc.type = 'sine';
      popOsc.frequency.setValueAtTime(220, t);
      popOsc.frequency.exponentialRampToValueAtTime(60, t + 0.05);

      popGain.gain.setValueAtTime(0.18, t);
      popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

      popOsc.connect(popGain);
      popGain.connect(dest);
      popOsc.start(t);
      popOsc.stop(t + 0.055);
    } catch (e) {}

    // Elevação harmônica dinâmica conforme a sequência do jogador (recompensa cerebral progressiva)
    const semitoneShift = Math.min(combo || 0, 7);
    const pitchFactor = Math.pow(2, semitoneShift / 12);

    // 2. ARPEGGIO CRISTALINO DE ALTA DEFINIÇÃO (Harmônicos perfeitos)
    const chordNotes = isFast 
      ? [587.33, 739.99, 880.00, 1174.66, 1479.98] // D5 -> F#5 -> A5 -> D6 -> F#6 (triunfo rápido)
      : [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C5 -> E5 -> G5 -> C6 -> E6 (majestoso e viciante)

    const stepInterval = isFast ? 0.032 : 0.042;

    chordNotes.forEach((baseFreq, i) => {
      const noteTime = t + (i * stepInterval);
      const freq = baseFreq * pitchFactor;

      // Oscilador 1: Tom puro cristalino (sine)
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, noteTime);

      // Oscilador 2: Harmônico superior para ressonância de marimba/sino dourado
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, noteTime);

      const dur = 0.42 + (i * 0.03);

      gain1.gain.setValueAtTime(0.001, noteTime);
      gain1.gain.linearRampToValueAtTime(0.16, noteTime + 0.006);
      gain1.gain.exponentialRampToValueAtTime(0.0001, noteTime + dur);

      gain2.gain.setValueAtTime(0.001, noteTime);
      gain2.gain.linearRampToValueAtTime(0.045, noteTime + 0.005);
      gain2.gain.exponentialRampToValueAtTime(0.0001, noteTime + (dur * 0.65));

      osc1.connect(gain1);
      osc2.connect(gain2);
      gain1.connect(dest);
      gain2.connect(dest);

      osc1.start(noteTime);
      osc1.stop(noteTime + dur);
      osc2.start(noteTime);
      osc2.stop(noteTime + dur);
    });

    // 3. SHIMMER SPARKLE (Brilho cintilante no topo do acorde - sensação de conquista e dopamina)
    const sparkleStart = t + (chordNotes.length * stepInterval);
    const sparkleFreqs = [1760.00, 2093.00, 2637.02]; // A6, C7, E7
    sparkleFreqs.forEach((sfreq, idx) => {
      const stime = sparkleStart + (idx * 0.035);
      const sOsc = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();

      sOsc.type = 'sine';
      sOsc.frequency.setValueAtTime(sfreq * pitchFactor, stime);

      sGain.gain.setValueAtTime(0.001, stime);
      sGain.gain.linearRampToValueAtTime(0.055, stime + 0.006);
      sGain.gain.exponentialRampToValueAtTime(0.0001, stime + 0.3);

      sOsc.connect(sGain);
      sGain.connect(dest);

      sOsc.start(stime);
      sOsc.stop(stime + 0.32);
    });
  }

  // Som de erro didático (não punitivo, mas marcante: tom descendente 'boop')
  playWrong() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, this.ctx.currentTime + 0.35);

      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.35);

      // Lowpass para deixar mais suave
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, this.ctx.currentTime);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.35);
    } catch (e) {
      console.warn(e);
    }
  }

  // Combo Streak - acorde ascendente vibrante
  playStreak(count) {
    if (this.muted) return;
    this.init();
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.playTone(freq, 'sine', 0.15, 0.08);
      }, i * 40);
    });
  }

  // Alerta de tempo acabando (tic-tac sutil e tenso)
  playTick() {
    this.playTone(850, 'square', 0.03, 0.03);
  }

  // Fim de jogo / Game Over com impacto reflexivo
  playGameOver() {
    if (this.muted) return;
    this.init();
    const tones = [330, 311, 293, 261];
    tones.forEach((freq, i) => {
      setTimeout(() => {
        this.playTone(freq, 'triangle', 0.3, 0.1);
      }, i * 110);
    });
  }

  // Novo recorde - Fanfarra vitoriosa estilo Duolingo
  playRecord() {
    if (this.muted) return;
    this.init();
    const fanfarra = [
      { f: 523.25, d: 0.1, t: 0 },
      { f: 659.25, d: 0.1, t: 100 },
      { f: 783.99, d: 0.1, t: 200 },
      { f: 1046.5, d: 0.35, t: 300 },
      { f: 880, d: 0.12, t: 500 },
      { f: 1046.5, d: 0.45, t: 620 }
    ];
    fanfarra.forEach(item => {
      setTimeout(() => {
        this.playTone(item.f, 'sine', item.d, 0.15);
      }, item.t);
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}

window.soundSystem = new SoundSystem();

