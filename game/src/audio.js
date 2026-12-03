// CRIMSON COAST RUSH — synthesized sound.
// One job: every sound the game makes, built from oscillators and noise
// so the game ships no audio files: engine hum, skid, nitro, chimes
// and a bass loop. Silent until the first user gesture.

export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    engineOsc: null,
    engineGain: null,
    noiseGain: null,
    musicTimer: null,
    muted: false,
    enabled: false,
  };

  function ensure() {
    if (audio.ctx) return true;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.5;
      audio.master.connect(audio.ctx.destination);
      // Engine: two detuned saws through a lowpass, pitch follows speed.
      audio.engineOsc = audio.ctx.createOscillator();
      audio.engineOsc.type = 'sawtooth';
      audio.engineOsc.frequency.value = 60;
      const osc2 = audio.ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.value = 90;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      audio.engineGain = audio.ctx.createGain();
      audio.engineGain.gain.value = 0;
      audio.engineOsc.connect(filter);
      osc2.connect(filter);
      filter.connect(audio.engineGain);
      audio.engineGain.connect(audio.master);
      audio.engineOsc.start();
      osc2.start();
      audio.engineOsc2 = osc2;
      // Skid: looped noise, gain follows drift.
      const len = audio.ctx.sampleRate * 0.5;
      const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = audio.ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const band = audio.ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 900;
      audio.noiseGain = audio.ctx.createGain();
      audio.noiseGain.gain.value = 0;
      noise.connect(band);
      band.connect(audio.noiseGain);
      audio.noiseGain.connect(audio.master);
      noise.start();
      audio.enabled = true;
      startMusic(audio);
      return true;
    } catch {
      return false;
    }
  }

  function startMusic(a) {
    // 132 BPM bass loop: root notes walking a minor line.
    const notes = [55, 55, 65.41, 49, 55, 55, 82.41, 73.42];
    let step = 0;
    const stepMs = 60000 / 132 / 2;
    a.musicTimer = window.setInterval(() => {
      if (a.muted || !a.ctx) return;
      const t = a.ctx.currentTime;
      const osc = a.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = notes[step % notes.length];
      const g = a.ctx.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + stepMs / 1000 * 0.9);
      osc.connect(g);
      g.connect(a.master);
      osc.start(t);
      osc.stop(t + stepMs / 1000);
      // Hat tick on the off-beat.
      if (step % 2 === 1) {
        const hat = a.ctx.createOscillator();
        hat.type = 'square';
        hat.frequency.value = 6000;
        const hg = a.ctx.createGain();
        hg.gain.setValueAtTime(0.03, t);
        hg.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
        hat.connect(hg);
        hg.connect(a.master);
        hat.start(t);
        hat.stop(t + 0.04);
      }
      step += 1;
    }, stepMs);
  }

  function beep(freq, dur, type = 'sine', vol = 0.2) {
    if (!audio.ctx || audio.muted) return;
    const t = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = audio.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(audio.master);
    osc.start(t);
    osc.stop(t + dur);
  }

  return {
    unlock() { ensure(); },
    setMuted(muted) {
      audio.muted = muted;
      if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
    },
    update(speedRatio, drifting, boosting) {
      if (!audio.ctx || audio.muted) return;
      const t = audio.ctx.currentTime;
      const freq = 55 + speedRatio * 165 + (boosting ? 40 : 0);
      audio.engineOsc.frequency.setTargetAtTime(freq, t, 0.05);
      audio.engineOsc2.frequency.setTargetAtTime(freq * 1.5, t, 0.05);
      audio.engineGain.gain.setTargetAtTime(0.05 + speedRatio * 0.05, t, 0.1);
      audio.noiseGain.gain.setTargetAtTime(drifting ? 0.12 : 0, t, 0.05);
    },
    countBeep(final) { beep(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.18); },
    lapChime() { beep(660, 0.12, 'sine', 0.2); window.setTimeout(() => beep(990, 0.2, 'sine', 0.2), 110); },
    bump() { beep(120, 0.18, 'sawtooth', 0.25); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => window.setTimeout(() => beep(f, 0.3, 'triangle', 0.22), i * 130)); },
  };
}
