// Original soundtrack for the overview video: a bouncy "bubble gum" pop loop at 120 BPM,
// synthesised with Web Audio (no samples, no third-party music), plus pop/click effects timed to
// the animation in overview.html. renderSoundtrack() returns a stereo AudioBuffer.
(function () {
  const BPM = 120, BEAT = 60 / BPM, EIGHTH = BEAT / 2, BAR = BEAT * 4;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  window.renderSoundtrack = async function (duration = 28, sr = 48000) {
    const ctx = new OfflineAudioContext(2, Math.ceil(duration * sr), sr);

    // ---------- buses ----------
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.18;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.85, 0);
    master.gain.setValueAtTime(0.85, duration - 1.8);
    master.gain.linearRampToValueAtTime(0.0001, duration - 0.05);
    master.connect(comp).connect(ctx.destination);

    const rev = ctx.createConvolver();
    rev.buffer = impulse(1.9, 2.6);
    const revOut = ctx.createGain(); revOut.gain.value = 0.32; rev.connect(revOut).connect(master);

    const bus = (gain, wet) => {
      const g = ctx.createGain(); g.gain.value = gain; g.connect(master);
      if (wet) { const s = ctx.createGain(); s.gain.value = wet; g.connect(s).connect(rev); }
      return g;
    };
    const drums = bus(0.9, 0.05), bassBus = bus(0.55, 0), keys = bus(0.5, 0.35), lead = bus(0.42, 0.45), pad = bus(0.28, 0.5), fx = bus(0.62, 0.3);

    // Gentle stereo placement
    const pan = (dest, p) => { const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(dest); return n; };
    const keysL = pan(keys, -0.35), keysR = pan(keys, 0.35), leadC = pan(lead, 0.08), fxL = pan(fx, -0.2), fxR = pan(fx, 0.2);

    // ---------- helpers ----------
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const noise = (() => { const b = ctx.createBuffer(1, sr * 2, sr); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; return b; })();
    function impulse(len, decay) {
      const b = ctx.createBuffer(2, Math.floor(sr * len), sr);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, decay); }
      return b;
    }
    function env(g, t, peak, attack, decay, sustain = 0.0001, hold = 0) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + attack);
      if (hold) g.gain.setValueAtTime(peak, t + attack + hold);
      g.gain.exponentialRampToValueAtTime(Math.max(sustain, 0.0001), t + attack + hold + decay);
    }
    function osc(type, f, t, end, dest, detune = 0) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune;
      o.connect(dest); o.start(t); o.stop(end); return o;
    }
    function noiseSrc(t, end, dest) { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(dest); s.start(t, rnd() * 1.5); s.stop(end); return s; }

    // ---------- instruments ----------
    function kick(t, v = 1) {
      const g = ctx.createGain(); g.connect(drums); env(g, t, 0.95 * v, 0.002, 0.34);
      const o = osc('sine', 150, t, t + 0.4, g);
      o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    }
    function clap(t, v = 1) {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1600; f.Q.value = 0.9;
      const g = ctx.createGain(); f.connect(g).connect(drums);
      g.gain.setValueAtTime(0.0001, t);
      [0, 0.011, 0.022].forEach(d => { g.gain.setValueAtTime(0.5 * v, t + d); g.gain.exponentialRampToValueAtTime(0.08 * v, t + d + 0.009); });
      g.gain.setValueAtTime(0.42 * v, t + 0.033); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      noiseSrc(t, t + 0.25, f);
    }
    function hat(t, v = 1, open = false) {
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
      const g = ctx.createGain(); f.connect(g).connect(pan(drums, 0.25)); env(g, t, 0.16 * v, 0.001, open ? 0.22 : 0.045);
      noiseSrc(t, t + (open ? 0.3 : 0.08), f);
    }
    function crash(t, v = 1) {
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4200;
      const g = ctx.createGain(); f.connect(g).connect(drums); env(g, t, 0.22 * v, 0.002, 1.8);
      noiseSrc(t, t + 2, f);
    }
    function bass(t, m, dur, v = 1) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      const g = ctx.createGain(); f.connect(g).connect(bassBus); env(g, t, 0.75 * v, 0.006, dur, 0.0001);
      osc('sine', mtof(m), t, t + dur + 0.05, f);
      osc('triangle', mtof(m), t, t + dur + 0.05, f, 4);
    }
    function pluck(t, m, v, dest, dur = 0.22) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2;
      f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(700, t + dur);
      const g = ctx.createGain(); f.connect(g).connect(dest); env(g, t, v, 0.004, dur);
      osc('triangle', mtof(m), t, t + dur + 0.05, f);
      const sq = ctx.createGain(); sq.gain.value = 0.18; sq.connect(f); osc('square', mtof(m), t, t + dur + 0.05, sq, -7);
    }
    function bell(t, m, v = 1, dur = 0.9, dest = leadC) {
      const f0 = mtof(m);
      const g = ctx.createGain(); g.connect(dest); env(g, t, 0.5 * v, 0.003, dur);
      const car = osc('sine', f0, t, t + dur + 0.1, g);
      const modGain = ctx.createGain(); modGain.gain.setValueAtTime(f0 * 1.6, t); modGain.gain.exponentialRampToValueAtTime(f0 * 0.05, t + dur * 0.6);
      modGain.connect(car.frequency);
      osc('sine', f0 * 3.5, t, t + dur + 0.1, modGain);
      // a soft octave shimmer
      const g2 = ctx.createGain(); g2.connect(dest); env(g2, t, 0.08 * v, 0.003, dur * 0.5);
      osc('sine', f0 * 2, t, t + dur, g2);
    }
    function padChord(t, notes, dur, v = 1) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1300;
      const g = ctx.createGain(); f.connect(g).connect(pad);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13 * v, t + 0.35);
      g.gain.setValueAtTime(0.13 * v, t + dur - 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      notes.forEach(m => { osc('sawtooth', mtof(m), t, t + dur, f, -8); osc('sawtooth', mtof(m), t, t + dur, f, 8); });
    }

    // ---------- effects ----------
    function pop(t, f0 = 900, v = 1, dest = fxL) {
      const g = ctx.createGain(); g.connect(dest); env(g, t, 0.5 * v, 0.002, 0.09);
      const o = osc('sine', f0, t, t + 0.12, g);
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 2.3, t + 0.05);
    }
    function popDown(t, f0 = 700, v = 1) {
      const g = ctx.createGain(); g.connect(fxR); env(g, t, 0.45 * v, 0.002, 0.12);
      const o = osc('sine', f0 * 1.6, t, t + 0.16, g);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + 0.1);
    }
    function bigPop(t, v = 1) { // panel opening: a round "bloop" up
      const g = ctx.createGain(); g.connect(fx); env(g, t, 0.55 * v, 0.003, 0.22);
      const o = osc('sine', 260, t, t + 0.3, g);
      o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(980, t + 0.09);
      const g2 = ctx.createGain(); g2.connect(fx); env(g2, t, 0.18 * v, 0.003, 0.15);
      const o2 = osc('triangle', 520, t, t + 0.2, g2); o2.frequency.exponentialRampToValueAtTime(1960, t + 0.09);
    }
    function click(t, v = 1) {
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
      const g = ctx.createGain(); f.connect(g).connect(fx); env(g, t, 0.35 * v, 0.001, 0.02);
      noiseSrc(t, t + 0.04, f);
      const g2 = ctx.createGain(); g2.connect(fx); env(g2, t, 0.18 * v, 0.001, 0.03);
      osc('sine', 1800, t, t + 0.05, g2);
    }
    function whoosh(t, dur, v = 1, up = true) {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(up ? 400 : 3000, t); f.frequency.exponentialRampToValueAtTime(up ? 3200 : 500, t + dur);
      const g = ctx.createGain(); f.connect(g).connect(fx);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * v, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      noiseSrc(t, t + dur + 0.05, f);
    }
    const chime = (t, v = 1) => { bell(t, 88, 0.55 * v, 0.6, fxR); bell(t + 0.09, 93, 0.55 * v, 0.8, fxR); };
    const sparkle = (t, notes, step = 0.045, v = 0.5) => notes.forEach((m, i) => bell(t + i * step, m, v, 0.7, i % 2 ? fxL : fxR));

    // ---------- music ----------
    const CH = [ // chord tones (stabs) and bass roots: C, Am, F, G
      { stab: [64, 67, 72], root: 36 },
      { stab: [64, 69, 72], root: 33 },
      { stab: [65, 69, 72], root: 41 },
      { stab: [62, 67, 71], root: 43 },
    ];
    const MEL = [ // eighth notes per bar (null = rest), bubbly hook
      [79, null, 76, 79, null, 81, 79, null],
      [76, null, 72, 76, null, 79, 76, null],
      [77, null, 81, 84, null, 81, 77, null],
      [79, null, 83, 86, null, 83, 81, 79],
    ];
    const MEL2 = [
      [84, null, 79, 84, null, 86, 84, 79],
      [81, null, 76, 81, null, 84, 81, null],
      [81, null, 84, 89, null, 88, 84, null],
      [86, null, 83, 86, 88, null, 91, null],
    ];

    // Intro (0–4 s): soft pad and a music-box arpeggio under the icon popcorn.
    padChord(0, [60, 64, 67], BAR + 0.2, 0.8);
    padChord(BAR, [57, 64, 69], BAR, 0.8);
    [72, 76, 79, 84, 79, 76].forEach((m, i) => bell(0.25 + i * EIGHTH * 2, m, 0.35, 0.8));
    [69, 72, 76, 81].forEach((m, i) => bell(BAR + i * EIGHTH * 2, m, 0.35, 0.8));
    whoosh(3.0, 0.95, 0.8, true);

    // Groove (bars 2–11, 4–24 s)
    for (let b = 2; b < 12; b++) {
      const t0 = b * BAR, c = CH[b % 4];
      // drums
      for (let beat = 0; beat < 4; beat++) {
        const tb = t0 + beat * BEAT;
        if (beat === 0 || beat === 2) kick(tb);
        if (beat === 1 || beat === 3) clap(tb, 0.9);
        hat(tb + EIGHTH, 0.9, beat === 3 && b % 2 === 1);
        if (b >= 4) hat(tb, 0.45);
      }
      kick(t0 + 5 * EIGHTH, 0.6);
      // bass: bouncy octaves
      for (let e = 0; e < 8; e++) bass(t0 + e * EIGHTH, c.root + (e % 2 ? 12 : 0), EIGHTH * 0.8, e % 2 ? 0.7 : 1);
      // offbeat chord stabs
      for (let e = 1; e < 8; e += 2) c.stab.forEach((m, i) => pluck(t0 + e * EIGHTH, m, 0.11, i % 2 ? keysR : keysL));
      // hook from bar 4 (8 s), brighter variation from bar 8 (16 s)
      if (b >= 4) {
        const mel = (b >= 8 ? MEL2 : MEL)[b % 4];
        mel.forEach((m, e) => { if (m != null) bell(t0 + e * EIGHTH, m, b >= 8 ? 0.85 : 0.75, 0.55); });
      }
    }
    // Fill into the outro (last beat of bar 11)
    for (let i = 0; i < 4; i++) clap(23.5 + i * 0.125, 0.5 + i * 0.15);
    whoosh(23.0, 1.0, 0.9, true);

    // Outro (24 s): big C chord, sparkle, ring out.
    crash(24.0); kick(24.0, 1.1);
    bass(24.0, 36, 2.6, 1);
    padChord(24.0, [60, 64, 67, 72], 4.0, 1.1);
    [60, 64, 67, 72].forEach((m, i) => pluck(24.0, m + 12, 0.14, i % 2 ? keysR : keysL, 0.9));
    sparkle(24.0, [84, 88, 91, 96, 100, 103], 0.05, 0.45);
    bell(25.25, 96, 0.5, 1.4);
    bell(25.25, 91, 0.4, 1.4);
    bell(26.25, 88, 0.3, 1.6);

    // ---------- effects timed to the animation (see overview.html) ----------
    for (let k = 0; k < 50; k++) {
      const s = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;
      pop(0.1 + k * 0.03 + s * 0.12, 650 + s * 900, 0.32, k % 2 ? fxL : fxR);
    }
    [3.5, 3.62, 3.74].forEach((t, i) => pop(t, 380 + i * 90, 0.8, fx));
    whoosh(3.85, 2.0, 0.55, false);
    for (let k = 0; k < 12; k++) pop(4.45 + k * 0.13, 1100 + (k % 4) * 150, 0.16, k % 2 ? fxL : fxR); // icons landing
    click(8.0); bigPop(8.12);
    click(10.0); sparkle(10.05, [84, 91, 96], 0.04, 0.4); popDown(10.6, 700, 0.6);
    chime(10.15, 0.8);
    pop(12.5, 700, 0.8, fx);
    click(13.6, 0.8); popDown(15.02, 600, 0.9); pop(15.2, 900, 0.5, fx);
    chime(15.3, 0.8);
    click(17.5); bigPop(17.6);
    click(19.9); popDown(19.95, 700, 0.6);
    bigPop(20.75, 0.85);
    click(21.7, 0.9); pop(21.72, 1300, 0.35, fx);
    popDown(23.15, 700, 0.5);
    bigPop(23.7, 1.1);
    for (let i = 0; i < 14; i++) pop(23.8 + i * 0.03, 500 + (i % 5) * 160, 0.3, i % 2 ? fxL : fxR);
    pop(24.25, 700, 0.6, fx); pop(24.7, 900, 0.5, fx); bigPop(25.25, 0.7);

    const buf = await ctx.startRendering();
    // Normalise, soft-clip for a fuller, louder mix (social sites play it at about -14 LUFS), normalise to -1 dBFS.
    const each = f => { for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = f(d[i]); } };
    let peak = 0;
    each(x => { peak = Math.max(peak, Math.abs(x)); return x; });
    const k = peak > 0 ? 1 / peak : 1, drive = 2.2, norm = Math.tanh(drive);
    each(x => Math.tanh(x * k * drive) / norm);
    let peak2 = 0; each(x => { peak2 = Math.max(peak2, Math.abs(x)); return x; });
    let sum = 0;
    each(x => { const y = x * 0.89 / peak2; sum += y * y; return y; });
    buf.stats = { peakBefore: peak, rmsDb: 10 * Math.log10(sum / (buf.length * buf.numberOfChannels)) };
    return buf;
  };
})();
