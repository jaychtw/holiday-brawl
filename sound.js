/* Holiday Brawl • original music and sound design. All samples are synthesized locally. */
(() => {
  'use strict';
  const RATE = 32000, TAU = Math.PI * 2;
  const {sin, exp, tanh, pow, min, max} = Math;
  const wave = x => sin(TAU * x);
  const triangle = x => 1 - 4 * Math.abs(x - Math.floor(x + .5));
  const clamp = x => min(1, max(-1, x));
  const samples = Object.create(null);
  let ctx, volume, master, effects, musicBus, room;
  let track = 'off', muted = false, beat = 0, nextTime = 0, timer;
  let seed = 4371;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648) - 1;

  // Band-limited stick, leather, ice and air textures. Each voice gets its own filter.
  function turbulence(low, high) {
    let upper = 0, lower = 0;
    return () => {
      upper += high * (random() - upper);
      lower += low * (upper - lower);
      return upper - lower;
    };
  }
  function synth(seconds, pitch, render) {
    const data = new Float32Array(Math.ceil(RATE * seconds));
    for (let i = 0; i < data.length; ++i) {
      const t = i / RATE;
      data[i] = clamp(render(t, t * pitch)) * min(1, t * 2700, (seconds - t) * 110);
    }
    return data;
  }
  function makeSample(name) {
    const air = turbulence(.03, .25), grit = turbulence(.17, .95);
    let sweep = 0;
    switch (name) {
      case 'glass': // A celesta with a slightly mistuned second tine.
        return synth(1.85, 880, (t, p) =>
          (.59 * wave(p) + .14 * wave(p * 1.002)) * exp(-2.85 * t) +
          .22 * wave(2.751 * p) * exp(-9 * t) + .12 * wave(5.37 * p) * exp(-24 * t) +
          .075 * grit() * exp(-115 * t));
      case 'pizz':
        return synth(.87, 261.626, (t, p) => {
          const q = p + .048 * (1 - exp(-70*t));
          return (.62 * wave(q) + .28 * triangle(q * 1.005 + .28)) * exp(-6*t) +
            (.2 * wave(q * 2) + .14 * wave(q * 3.01)) * exp(-11*t) + .32 * air() * exp(-60*t);
        });
      case 'strings':
        return synth(3.8, 261.626, (t, p) => {
          const q = p + .044 * wave(5.3*t) * min(t * 4, 1);
          return (.27 * triangle(q) + .23 * triangle(q * 1.006) + .2 * triangle(q * .994) +
            .13 * wave(2.005*q) + .085 * wave(3.027*q) + .045 * wave(4*q) + .04 * air()) *
            (1 - exp(-19*t)) * (.69 + .23 * exp(-2*t) + .08 * wave(1.5*t));
        });
      case 'brass':
        return synth(1.4, 261.626, (t, p) => {
          const q = p - .12 * (1 - exp(-45*t)) + .025 * wave(5.5*t);
          return tanh(1.9 * (.53 * wave(q) + .21 * wave(q * 1.003) + .33 * wave(2*q) +
            .18 * wave(3*q) + .1 * wave(4.01*q) + .09 * wave(5*q))) *
            (1 - exp(-55*t)) * (.56 + .42 * exp(-11*t));
        });
      case 'bass':
        return synth(1.8, 65.406, (t, p) => {
          const q = p + .07 * (1 - exp(-88*t));
          return tanh(1.65 * (.78 * wave(q) + .24 * wave(q * 2) +
            (.16 * wave(q * 3) + .13 * triangle(q * 2.004)) * exp(-6*t) + .5 * air() * exp(-92*t))) * exp(-1.25*t);
        });
      case 'guitar':
        return synth(.58, 130.813, (t, p) => {
          const q = p + .1 * (1 - exp(-70*t));
          return tanh(2.4 * (triangle(q) + .51 * triangle(1.498*q) + .34 * triangle(2.007*q) +
            .26 * wave(3*q) + .3 * air() * exp(-28*t))) * exp(-7*t);
        });
      case 'kick':
        return synth(.52, 48, (t, p) => tanh(1.85 * wave(p + 2.17 * (1 - exp(-51*t)))) * exp(-9*t) +
          .72 * grit() * exp(-185*t));
      case 'snare':
        return synth(.37, 183, (t, p) => (.59 * wave(p + .44 * (1 - exp(-60*t))) + .2 * wave(1.69*p)) * exp(-25*t) +
          (1.27 * grit() + 1.08 * air()) * exp(-14*t));
      case 'hat':
        return synth(.16, 5370, (t, p) => (grit() + .19 * wave(p) * wave(.37*p)) * exp(-32*t));
      case 'bells':
        return synth(.41, 2270, (t, p) => {
          const j = .18 * wave(p) + .14 * wave(1.36*p) + .1 * wave(1.82*p) + .08 * wave(2.33*p) + .72 * grit();
          return j * (exp(-19*t) + (t > .04 ? .72 * exp(-22*(t-.04)) : 0) +
            (t > .077 ? .46 * exp(-31*(t-.077)) : 0));
        });
      case 'crash':
        return synth(1.7, 3780, (t, p) => (1.12 * grit() + .24 * wave(.7*p) * wave(1.39*p) * wave(p) +
          .32 * air()) * exp(-3.25*t));
      case 'swoosh':
        return synth(.39, 0, t => {
          const env = min(1, t * 7) ** 2 * exp(-16*max(0,t-.14));
          sweep += (.055 + .52*env) * (random() - sweep);
          return (.8 * sweep + 1.58 * air() + .14 * wave(620*t - 975*t*t)) * env;
        });
      case 'thud':
        return synth(.53, 54, (t,p) => tanh(1.86 * wave(p + 2.32 * (1 - exp(-71*t))) + 2.6 * air()) * exp(-11*t) +
          grit() * exp(-43*t));
      case 'crack':
        return synth(.34, 172, (t,p) => (1.58 * grit() + 2 * air() + .62 * wave(p + 1.5 * (1-exp(-150*t)))) *
          (exp(-29*t) + (t > .023 ? .46 * exp(-58*(t-.023)) : 0)));
      case 'clank':
        return synth(.69, 609, (t,p) => (.48 * wave(p) + .22 * wave(1.605*p) + .18 * wave(2.771*p) +
          .16 * wave(4.079*p)) * exp(-9*t) + .96 * grit() * exp(-59*t));
      case 'riser':
        return synth(.83, 0, t => {
          const p = 70*t + 230*t*t + 108*t*t*t;
          return (.31 * wave(p) + .17 * triangle(1.018*p) + .22 * triangle(p * 1.5) +
            .77 * air() + .35 * grit()) * min(1, t*6) * exp(-12*max(0,t-.51));
        });
      case 'boom':
        return synth(1.9, 38, (t,p) => tanh(1.4 * wave(p + 6 * (1 - exp(-24*t))) + 3.1 * air() +
          .47 * grit() * exp(-3*t)) * exp(-3.1*t));
    }
  }

  // Prepare one instrument at a time in idle frames. AudioContext is only created in a gesture.
  if (window.requestIdleCallback) {
    const list = ['strings','glass','bass','kick','crash','pizz','snare','bells','brass','guitar',
      'swoosh','boom','riser','thud','clank','crack','hat'];
    const warm = () => {
      const name = list.shift();
      if (!muted && !samples[name]) samples[name] = makeSample(name);
      if (list.length) window.requestIdleCallback(warm);
    };
    window.requestIdleCallback(warm);
  }
  function source(name, when, speed, level, pan, hold, bus) {
    const player = ctx.createBufferSource();
    const pcm = samples[name] || makeSample(name);
    if (pcm instanceof Float32Array) {
      const buffer = ctx.createBuffer(1, pcm.length, RATE);
      buffer.getChannelData(0).set(pcm);
      samples[name] = buffer;
    }
    player.buffer = samples[name];
    player.playbackRate.value = speed;
    const amp = ctx.createGain();
    amp.gain.value = level;
    player.connect(amp);
    let output = amp;
    if (pan && ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = clamp(pan);
      amp.connect(stereo);
      output = stereo;
    }
    output.connect(bus);
    player.start(when);
    if (hold) {
      const release = name === 'strings' ? .29 : name === 'brass' ? .12 : .04;
      amp.gain.setValueAtTime(level, when + hold);
      amp.gain.exponentialRampToValueAtTime(.00001, when + hold + release);
      player.stop(when + hold + release);
    }
  }

  const roots = {glass:81, pizz:60, strings:60, brass:60, bass:36, guitar:48};
  function note(name, midi, when, level, pan, hold, bus = musicBus) {
    source(name, when, pow(2,(midi - roots[name])/12), level, pan, hold, bus);
  }

  // Bass, close voicing, fifth for the walking bass or a passing tone.
  const chords = {
    d:[38,57,62,65,33], b:[34,58,62,65,41], f:[29,57,60,65,36], a:[33,57,61,64,40],
    g:[31,58,62,67,38], c:[36,55,60,64,31], s:[33,57,62,64,40], D:[38,57,62,66,33],
    G:[31,59,62,67,38]
  };
  const changes = 'dbfadbgsbfcdgbsa' + 'dbgcdbsabfcdgbsa';
  // Eight eighth-note positions per bar. Zero gives the instruments room to answer.
  const tune = [
    [81,0,77,76,74,0,69,72], [74,0,77,0,70,0,0,0],
    [72,77,81,0,79,77,76,72], [73,0,76,0,81,0,0,0],
    [81,0,77,76,74,0,77,81], [82,0,81,77,74,0,70,0],
    [79,0,77,0,74,76,77,74], [76,0,0,0,0,0,69,72],
    [74,0,70,74,77,0,81,77], [72,0,69,72,77,0,0,0],
    [76,0,72,76,79,0,84,79], [81,0,0,0,77,0,74,0],
    [70,0,74,0,79,77,74,70], [77,0,74,0,70,0,65,0],
    [69,74,76,0,81,0,79,76], [73,0,69,0,0,0,0,0]
  ];
  const reply = [
    [62,0,65,0,69,0,72,69], [70,0,0,0,65,0,62,0],
    [67,0,70,0,74,0,77,74], [76,0,72,0,67,0,0,0],
    [69,0,65,0,62,0,65,69], [70,0,74,0,77,0,0,0],
    [76,0,74,0,69,74,76,0], [73,0,0,0,0,0,0,0]
  ];
  const victory = [[74,0,0,69,74,0,78,0],[79,0,83,0,86,0,0,0],
    [81,0,76,0,73,76,81,85],[86,0,0,0,0,0,0,0]];

  function score(step, t, dt) {
    const win = track === 'victory', fight = track === 'fight';
    const bar = (step >> 4) % 32, s = step % 16, eighth = s >> 1;
    const quiet = bar >= 16 && bar < 20 && !win;
    const drop = bar % 8 === 7 && s >= 8, fill = bar % 4 === 3 && s >= 12;
    const final = win && bar === 3;
    const code = win ? 'DGaD'[bar] : changes[bar];
    const [root, lo, mid, hi, fifth] = chords[code];
    const drum = (sample, level, rate = 1, pan = 0) => source(sample, t, rate, level, pan, 0, musicBus);
    // Strings rise in the second phrase. Detuned brass handles the final fanfare.
    if (!s || (s === 8 && code === 's')) {
      const chord = code === 's' && s === 8 ? [57,61,64] : [lo,mid,hi];
      chord.forEach((m,i) => {
        const pan = (i-1) * .58, length = dt * (code === 's' ? 7.82 : 15.7);
        note('strings', m, t, quiet ? .066 : .086, pan, length);
        if (win || (fight && !quiet && bar % 8 >= 4 && !s))
          note('brass', m-12, t, win ? .071 : .047, pan, final ? 1.15 : dt * 2.75);
      });
      if (!s && (bar%8 === 0 || win)) drum('crash', win ? .095 : .065, 1, -.21);
    }
    if (final && s) return;

    if (!drop || win) {
      if (fight && !quiet) {
        if ([0,3,6,8,10,14].includes(s)) {
          note('bass', s === 10 ? fifth : s === 14 ? root+12 : root, t, .175, 0, dt * (s%4 ? 1.36 : 2.41));
          if (s !== 14) note('guitar', (s === 10 ? fifth : root)+12, t, .074, s%4 ? -.32 : .26, dt * 1.5);
        }
      } else if (s === 0 || s === 8) {
        note('bass', s ? fifth : root, t, win ? .17 : .131, 0, dt * (final ? 13 : 5.6));
      }
      if (s%4 === 2 && !quiet) {
        note('pizz', [lo,mid,hi,mid][s >> 2], t, .111, -.42);
        if (!fight) note('pizz', lo-12, t, .119, .41);
      }
    }

    if (!(s%2)) {
      const response = bar >= 16 && bar < 24 && !win;
      const phrase = win ? victory[bar] : response ? reply[bar-16] : tune[bar%16];
      const midi = phrase[eighth];
      if (midi) {
        const j = response ? midi+12 : midi;
        const hold = final ? dt*11 : dt*(phrase[eighth+1] ? 1.7 : 3.12);
        const heavy = win || (fight && (bar % 8 < 4 || bar >= 24) && !quiet);
        note('glass', j, t, heavy ? .092 : .122, .19);
        if (heavy || response || (bar >= 8 && bar < 16 && !(s % 4)))
          note(quiet ? 'strings' : 'brass', j-12, t, quiet ? .089 : .083, -.18, hold);
        if (!(s%4) && !heavy)
          note('glass', j-12, t + .012, .07, -.24);
      }
    }

    if (!drop && (!quiet || s === 0)) {
      if (!s || s===8 || (fight && (s===6 || s===11 || (s===14 && bar%2))))
        drum('kick', fight ? .237 : .147);
      if (s===4 || s===12) drum('snare', fight ? .176 : .086, fight ? .92 : 1.07);
      if (s%4 === 2 || (s===15 && bar%2)) drum('bells', fight ? .05 : .057, s%8 === 2 ? .95 : 1.05, s%8 === 2 ? .37 : -.4);
      if (fight && (!quiet && (s%2 === 0 || s%8===7))) drum('hat', s%4 === 2 ? .057 : .033, s%4 ? 1.13 : .86, .31);
    }
    if (fight && fill && !quiet && (s===14 || s===15 || drop))
      drum('snare', .065 + .025*(s-12), 1.15 - (s-12)*.09, (s-13.5)*.21);
  }

  function schedule() {
    const dt = 15 / (track === 'fight' ? 146 : track === 'victory' ? 121 : 109);
    // Never leave a backlog of stale notes after throttling or tab suspension.
    if (nextTime < ctx.currentTime - .06) nextTime = ctx.currentTime + .016;
    while (nextTime < ctx.currentTime + .16) {
      if (track === 'victory' && beat >= 64) {
        clearInterval(timer);
        timer = null;
        return;
      }
      const swing = track === 'menu' && beat%4 === 2 ? dt*.16 : 0;
      score(beat++, nextTime+swing, dt);
      nextTime += dt;
    }
  }
  function stopMusic() {
    clearInterval(timer);
    timer = null;
    if (!musicBus) return;
    const old = musicBus;
    old.gain.setTargetAtTime(0, ctx.currentTime, .027);
    setTimeout(() => old.disconnect(), 240);
    musicBus = null;
  }
  function startMusic() {
    if (!ctx || !track || track === 'off' || muted || document.hidden || timer) return;
    musicBus = ctx.createGain();
    musicBus.gain.value = .76;
    musicBus.connect(master);
    musicBus.connect(room);
    beat = 0;
    nextTime = ctx.currentTime + .045;
    timer = setInterval(schedule, 43);
    schedule();
  }
  function music(mode) {
    if (mode === track) return;
    stopMusic();
    track = ['menu','fight','victory'].includes(mode) ? mode : 'off';
    startMusic();
  }
  function sync() {
    if (!ctx) return;
    const silent = muted || document.hidden;
    volume.gain.setTargetAtTime(silent ? 0 : .88, ctx.currentTime, .013);
    if (silent) stopMusic();
    else startMusic();
  }
  function mute(value) {
    muted = !!value;
    sync();
  }
  function unlock() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try { ctx = new Audio({latencyHint:'interactive'}); }
      catch (_) { return; }
      volume = ctx.createGain();
      volume.connect(ctx.destination);
      master = ctx.createDynamicsCompressor();
      master.threshold.value = -9;
      master.knee.value = 9;
      master.ratio.value = 7;
      master.attack.value = .002;
      master.release.value = .14;
      master.connect(volume);
      room = ctx.createGain();
      room.gain.value = .13;
      const reflections = ctx.createConvolver();
      const ir = ctx.createBuffer(2, Math.round(ctx.sampleRate * .82), ctx.sampleRate);
      for (let channel = 0; channel < 2; ++channel) {
        const data = ir.getChannelData(channel);
        for (let i = 0; i < data.length; ++i) {
          const t = i/ctx.sampleRate;
          data[i] = t > .014 ? random() * exp(-7.6*t) : 0;
        }
      }
      reflections.buffer = ir;
      room.connect(reflections);
      reflections.connect(master);
      effects = ctx.createGain();
      effects.gain.value = .84;
      effects.connect(master);
      effects.connect(room);
      document.addEventListener('visibilitychange', sync);
      sync();
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
  }

  let lastHover = -1;
  function play(name, fighter = 0, pan = 0) {
    if (!ctx || muted || document.hidden) return;
    const t = ctx.currentTime + .003;
    if (name === 'hover') {
      if (t - lastHover < .045) return;
      lastHover = t;
    }
    const id = (fighter | 0) & 7;
    const pitch = [1,1.23,.78,1.07,.94,.85,1.13,1.04][id];
    const hue = [74,77,62,81,69,65,73,86][id];
    const pos = clamp(pan || 0) * .74, drift = 1 + random()*.052;
    const fx = (sample, level, speed=1, delay=0, zone=pos) =>
      source(sample,t+delay,speed,level,zone,0,effects);
    const chime = (midi, level, delay=0, zone=pos) =>
      note('glass',midi,t+delay,level,zone,0,effects);
    const run = (notes, period, level) => notes.forEach((m,i) =>
      chime(m,level*(1-i*.064),period*i,pos+(i%2 ? .12 : -.12)));
    switch (name) {
      case 'hover': chime(81, .093); fx('hat',.057,2); break;
      case 'select': run([74,81,86],.049,.157); fx('bells',.122,1.08); break;
      case 'random': run([77,84,79,86],.039,.135); break;
      case 'cancel': run([76,69],.071,.156); break;
      case 'pause': run([74,77],.054,.109); break;
      case 'start':
        fx('kick',.37,.89); fx('crash',.12,.96); run([62,69,74,77,81,86],.058,.176); break;
      case 'vs':
        fx('swoosh',.64,.61,0,-.56); fx('swoosh',.48,.72,.085,.56);
        fx('boom',.38,1,.26); fx('clank',.206,.78,.26); break;
      case 'round':
        fx('clank',.21,1.084); chime(76,.207); chime(81,.138,.125); fx('kick',.31,.72); break;
      case 'fight':
        fx('boom',.465,1.3); fx('crack',.36,.87); fx('bells',.17,1,.05);
        fx('crash',.16,.915); run([69,74,81],.037,.177); break;
      case 'jump':
        fx('swoosh',.245,1.46*pitch*drift); fx('bells',.063,1.1*pitch); break;
      case 'land':
        fx('thud',.32,1.08*pitch*drift); fx('hat',.11,.78,.03); break;
      case 'dash':
        fx('swoosh',.35,1.29*drift,0,pos-.2); fx('hat',.133,.53,.085,pos+.2); break;
      case 'swing': fx('swoosh',.331,1.63*drift*pitch); break;
      case 'light':
        fx('thud',.46,1.32*drift); fx('crack',.34,1.42*drift,.006); break;
      case 'hit':
        fx('thud',.53,1.12*drift); fx('crack',.402,drift,.009); break;
      case 'heavy':
        fx('thud',.663,.83*drift); fx('crack',.465,.96*drift,.012);
        fx('kick',.385,.82,.026); fx('swoosh',.215,.85,.016); fx('bells',.08,.87,.038); break;
      case 'block':
        fx('clank',.223,1.15*drift); fx('thud',.302,1.26); fx('crack',.177,1.45); break;
      case 'special':
        fx('swoosh',.421,.91*pitch); fx('riser',.247,1.65*pitch); fx('thud',.315,pitch,.083);
        run([hue,hue+7,hue+12],.059,.132);
        if ([0,3,7].includes(id)) fx('bells',.177,pitch,.098);
        if ([1,4,6].includes(id)) fx('clank',.181,pitch*.72,.1);
        if ([2,5].includes(id)) fx('boom',.298,pitch,.114);
        break;
      case 'super':
        fx('riser',.408,.94); run([hue-12,hue-5,hue,hue+7,hue+12],.079,.159);
        fx('swoosh',.285,.72,.24,-.66); fx('swoosh',.285,.72,.27,.66);
        fx('boom',.527,pitch,.44); fx('crash',.194,.84,.44); fx('bells',.23,1,.46); break;
      case 'combo': run([81,86],.048,.106); break;
      case 'ko':
        fx('boom',.548,.83); fx('crack',.41,.65);
        fx('clank',.226,.54,.116); fx('boom',.33,1.04,.39); fx('crash',.143,.65,.39);
        run([62,69,74,81],.129,.12); break;
      case 'victory':
        run([74,78,81,86],.097,.16); fx('bells',.19,1.03); fx('crash',.129,1,.29); break;
      case 'time': chime(81,.169); fx('clank',.111,1.34); break;
    }
  }

  window.SFX = {unlock, music, mute, play};
})();
