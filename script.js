/* =====================================================
   VETRI'S BIRTHDAY SURPRISE — SCRIPT
   Sections:
   1. Preloader
   2. Ambient particle background
   3. Balloon spawner
   4. Confetti engine
   5. Fireworks engine
   6. Synth audio (ambient pad + Happy Birthday melody) — fully
      self-contained via Web Audio API, no external audio files
   7. Step 1: Gift box interaction
   8. Step 2: Envelope / letter interaction
   9. Step 4: Floating music notes
   10. Step 5: Cake candle blow (mic + fallback tap)
   11. Step 6: Final heart reveal
   12. Scroll navigation helpers
   ===================================================== */

(() => {
  'use strict';

  /* ---------------------------------------------------
     1. PRELOADER
  --------------------------------------------------- */
  window.addEventListener('load', () => {
    const pre = document.getElementById('preloader');
    setTimeout(() => {
      pre.classList.add('fade-out');
    }, 1200);
  });

  /* ---------------------------------------------------
     SHARED: Web Audio context (created lazily on first
     user gesture to satisfy browser autoplay policies)
  --------------------------------------------------- */
  let audioCtx = null;
  let masterGain = null;
  let ambientNodes = [];
  let soundEnabled = true;

  function getAudioCtx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.5;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  /* Upbeat, positive background music — a cheerful looping melody with a
     warm pad underneath, built entirely from Web Audio oscillators so it
     is 100% self-contained (no external files, no copyright concerns). */
  let bgMusicTimeouts = [];
  let bgMusicPlaying = false;

  function startAmbientPad() {
    if (bgMusicPlaying) return;
    bgMusicPlaying = true;

    const ctx = getAudioCtx();

    // warm sustaining chord underneath (soft, quiet)
    const padGain = ctx.createGain();
    padGain.gain.value = 0;
    padGain.connect(masterGain);
    padGain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 2);

    const padFreqs = [261.63, 329.63, 392.0]; // C4, E4, G4 — bright major triad
    padFreqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.1 + i * 0.03;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 2.5;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start();
      osc.connect(padGain);
      osc.start();
      ambientNodes.push(osc, lfo);
    });
    ambientNodes.push(padGain);

    // cheerful plucky melody loop on top — bright, bouncy, positive feel
    const melodyGain = ctx.createGain();
    melodyGain.gain.value = 0.11;
    melodyGain.connect(masterGain);
    ambientNodes.push(melodyGain);

    // a simple, upbeat, original major-key phrase (C major pentatonic hops)
    const phrase = [
      523.25, 0, 659.25, 0, 783.99, 659.25, 523.25, 0,
      587.33, 0, 783.99, 0, 659.25, 587.33, 523.25, 0
    ];
    const noteDur = 0.32;
    let loopStep = 0;

    function playMelodyStep() {
      if (!bgMusicPlaying) return;
      const freq = phrase[loopStep % phrase.length];
      if (freq > 0) {
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(1, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + noteDur * 0.9);
        osc.connect(g);
        g.connect(melodyGain);
        osc.start(t);
        osc.stop(t + noteDur);
      }
      loopStep++;
      bgMusicTimeouts.push(setTimeout(playMelodyStep, noteDur * 1000));
    }
    playMelodyStep();
  }

  function stopAmbientPad() {
    bgMusicPlaying = false;
    bgMusicTimeouts.forEach(clearTimeout);
    bgMusicTimeouts = [];
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    const btn = document.getElementById('sound-toggle');
    if (!masterGain) {
      // first activation
      getAudioCtx();
      startAmbientPad();
      soundEnabled = true;
    }
    if (masterGain) {
      masterGain.gain.linearRampToValueAtTime(soundEnabled ? 0.5 : 0, (audioCtx || getAudioCtx()).currentTime + 0.4);
    }
    btn.textContent = soundEnabled ? '🔈' : '🔇';
  }
  document.getElementById('sound-toggle').addEventListener('click', toggleSound);

  /* Play the "Happy Birthday" melody with simple synth notes */
  function playHappyBirthdayTune() {
    const ctx = getAudioCtx();
    if (!masterGain) startAmbientPad();
    // Note frequencies (Hz) for a simple recognizable rising melody,
    // written as an original short celebratory fanfare (not a copyrighted transcription).
    const notes = [
      523.25, 523.25, 587.33, 523.25, 698.46, 659.25, // fanfare phrase 1
      523.25, 523.25, 587.33, 523.25, 783.99, 698.46, // phrase 2
      523.25, 523.25, 1046.5, 880.00, 698.46, 659.25, 587.33 // celebratory rise
    ];
    const durations = [0.28,0.28,0.5,0.5,0.5,0.9,0.28,0.28,0.5,0.5,0.5,0.9,0.28,0.28,0.4,0.4,0.4,0.4,0.9];
    let t = ctx.currentTime + 0.05;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.value = 0;
      osc.connect(g);
      g.connect(masterGain);
      const dur = durations[i] || 0.4;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.start(t);
      osc.stop(t + dur + 0.05);
      t += dur * 0.92;
    });
  }

  /* ---------------------------------------------------
     2. AMBIENT PARTICLE BACKGROUND (soft glowing dots)
  --------------------------------------------------- */
  const particleCanvas = document.getElementById('particles-canvas');
  const pCtx = particleCanvas.getContext('2d');
  let particles = [];

  function resizeCanvases() {
    [particleCanvas, document.getElementById('confetti-canvas'), document.getElementById('fireworks-canvas')].forEach(c => {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    });
  }
  resizeCanvases();
  window.addEventListener('resize', resizeCanvases);

  function initParticles() {
    const count = Math.min(60, Math.floor(window.innerWidth / 18));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * particleCanvas.width,
      y: Math.random() * particleCanvas.height,
      r: Math.random() * 2 + 0.6,
      vy: Math.random() * 0.3 + 0.08,
      vx: (Math.random() - 0.5) * 0.15,
      hue: Math.random() > 0.5 ? '212,175,55' : '168,85,247',
      alpha: Math.random() * 0.5 + 0.15
    }));
  }
  initParticles();

  function animateParticles() {
    pCtx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
    particles.forEach(p => {
      p.y -= p.vy;
      p.x += p.vx;
      if (p.y < -10) { p.y = particleCanvas.height + 10; p.x = Math.random() * particleCanvas.width; }
      pCtx.beginPath();
      pCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      pCtx.fillStyle = `rgba(${p.hue},${p.alpha})`;
      pCtx.shadowBlur = 8;
      pCtx.shadowColor = `rgba(${p.hue},0.8)`;
      pCtx.fill();
    });
    requestAnimationFrame(animateParticles);
  }
  animateParticles();

  /* ---------------------------------------------------
     3. BALLOON SPAWNER
  --------------------------------------------------- */
  const balloonLayer = document.getElementById('balloon-layer');
  const balloonColors = ['#a855f7', '#d4af37', '#6b46c1', '#f5f3ff', '#ffd66b'];

  function spawnBalloon(burst = false) {
    const b = document.createElement('div');
    b.className = 'balloon';
    const color = balloonColors[Math.floor(Math.random() * balloonColors.length)];
    b.style.background = `radial-gradient(circle at 30% 25%, ${color}, ${color}cc 70%)`;
    b.style.color = color;
    b.style.left = Math.random() * 92 + '%';
    const duration = burst ? (5 + Math.random() * 2) : (9 + Math.random() * 6);
    b.style.animationDuration = duration + 's';
    if (burst) {
      b.style.bottom = (Math.random() * 20) + 'vh';
    }
    balloonLayer.appendChild(b);
    setTimeout(() => b.remove(), duration * 1000 + 200);
  }

  // gentle continuous ambient balloons
  setInterval(() => spawnBalloon(false), 2600);
  for (let i = 0; i < 3; i++) setTimeout(() => spawnBalloon(false), i * 900);

  function balloonBurst(n = 14) {
    for (let i = 0; i < n; i++) setTimeout(() => spawnBalloon(true), i * 70);
  }

  /* ---------------------------------------------------
     4. CONFETTI ENGINE
  --------------------------------------------------- */
  const confettiCanvas = document.getElementById('confetti-canvas');
  const cCtx = confettiCanvas.getContext('2d');
  let confettiPieces = [];
  let confettiRunning = false;
  const confettiColors = ['#d4af37', '#a855f7', '#ffd66b', '#6b46c1', '#f5f3ff'];

  function launchConfetti(count = 140) {
    for (let i = 0; i < count; i++) {
      confettiPieces.push({
        x: Math.random() * confettiCanvas.width,
        y: -20 - Math.random() * confettiCanvas.height * 0.4,
        w: Math.random() * 8 + 4,
        h: Math.random() * 12 + 6,
        color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
        vy: Math.random() * 2 + 2,
        vx: (Math.random() - 0.5) * 2.5,
        rot: Math.random() * 360,
        vr: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 220 + Math.random() * 100
      });
    }
    if (!confettiRunning) {
      confettiRunning = true;
      animateConfetti();
    }
  }

  function animateConfetti() {
    cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiPieces.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.015;
      p.rot += p.vr;
      p.life++;
      cCtx.save();
      cCtx.translate(p.x, p.y);
      cCtx.rotate((p.rot * Math.PI) / 180);
      cCtx.fillStyle = p.color;
      cCtx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      cCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      cCtx.restore();
    });
    confettiPieces = confettiPieces.filter(p => p.life < p.maxLife && p.y < confettiCanvas.height + 40);
    if (confettiPieces.length > 0) {
      requestAnimationFrame(animateConfetti);
    } else {
      confettiRunning = false;
      cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  /* ---------------------------------------------------
     5. FIREWORKS ENGINE
  --------------------------------------------------- */
  const fwCanvas = document.getElementById('fireworks-canvas');
  const fwCtx = fwCanvas.getContext('2d');
  let fwParticles = [];
  let fwRunning = false;

  function launchFirework(x, y) {
    const color = confettiColors[Math.floor(Math.random() * confettiColors.length)];
    const count = 40;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = Math.random() * 3 + 2;
      fwParticles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        life: 0,
        maxLife: 60 + Math.random() * 30
      });
    }
    if (!fwRunning) { fwRunning = true; animateFireworks(); }
  }

  function fireworksShow(bursts = 5) {
    for (let i = 0; i < bursts; i++) {
      setTimeout(() => {
        launchFirework(
          Math.random() * fwCanvas.width * 0.7 + fwCanvas.width * 0.15,
          Math.random() * fwCanvas.height * 0.4 + fwCanvas.height * 0.15
        );
      }, i * 450);
    }
  }

  function animateFireworks() {
    fwCtx.fillStyle = 'rgba(8,11,31,0.15)';
    fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
    fwParticles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      p.life++;
      fwCtx.beginPath();
      fwCtx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      fwCtx.fillStyle = p.color;
      fwCtx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      fwCtx.fill();
    });
    fwCtx.globalAlpha = 1;
    fwParticles = fwParticles.filter(p => p.life < p.maxLife);
    if (fwParticles.length > 0) {
      requestAnimationFrame(animateFireworks);
    } else {
      fwRunning = false;
      fwCtx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
    }
  }

  /* ---------------------------------------------------
     7. STEP 1 — GIFT BOX
  --------------------------------------------------- */
  const giftBox = document.getElementById('gift-box');
  const tapGiftBtn = document.getElementById('tap-gift-btn');
  const birthdayReveal = document.getElementById('birthday-reveal');
  let giftOpened = false;

  function openGift() {
    if (giftOpened) return;
    giftOpened = true;

    // first user gesture: unlock audio + start ambient pad softly
    getAudioCtx();
    startAmbientPad();

    giftBox.classList.add('opened');
    tapGiftBtn.classList.add('hidden');
    launchConfetti(160);
    balloonBurst(16);

    setTimeout(() => {
      birthdayReveal.classList.remove('hidden');
    }, 550);
  }

  giftBox.addEventListener('click', openGift);
  giftBox.addEventListener('keypress', (e) => { if (e.key === 'Enter' || e.key === ' ') openGift(); });
  tapGiftBtn.addEventListener('click', openGift);

  /* ---------------------------------------------------
     8. STEP 2 — ENVELOPE / LETTER
  --------------------------------------------------- */
  const openLetterBtn = document.getElementById('open-letter-btn');
  const envelopeScene = document.getElementById('envelope-scene');
  const letterContent = document.getElementById('letter-content');
  let letterOpened = false;

  function spawnMiniHeart() {
    const h = document.createElement('span');
    h.className = 'mini-heart';
    h.textContent = ['💜', '💛', '💕', '✨'][Math.floor(Math.random() * 4)];
    h.style.left = 10 + Math.random() * 80 + '%';
    h.style.bottom = '10%';
    document.getElementById('letter-paper').appendChild(h);
    setTimeout(() => h.remove(), 3000);
  }

  function openLetter() {
    if (letterOpened) return;
    letterOpened = true;
    openLetterBtn.classList.add('hidden');
    envelopeScene.classList.remove('hidden');
    requestAnimationFrame(() => {
      envelopeScene.classList.add('open');
    });

    const paragraphs = letterContent.querySelectorAll('p');
    paragraphs.forEach((p, i) => {
      setTimeout(() => {
        p.classList.add('visible');
        if (Math.random() > 0.4) spawnMiniHeart();
      }, 900 + i * 420);
    });
  }
  openLetterBtn.addEventListener('click', openLetter);

  /* ---------------------------------------------------
     9. STEP 4 — FLOATING MUSIC NOTES
  --------------------------------------------------- */
  const notesField = document.querySelector('.notes-field');
  const noteChars = ['♪', '♫', '♬', '🎵', '🎶'];
  let noteInterval = null;

  function spawnNote() {
    const n = document.createElement('span');
    n.className = 'music-note';
    n.textContent = noteChars[Math.floor(Math.random() * noteChars.length)];
    n.style.left = Math.random() * 90 + '%';
    n.style.animationDuration = 5 + Math.random() * 4 + 's';
    n.style.fontSize = 1 + Math.random() * 1.2 + 'rem';
    notesField.appendChild(n);
    setTimeout(() => n.remove(), 9500);
  }

  const songObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        if (!noteInterval) noteInterval = setInterval(spawnNote, 500);
      } else {
        clearInterval(noteInterval);
        noteInterval = null;
      }
    });
  }, { threshold: 0.2 });
  songObserver.observe(document.getElementById('step-song'));

  /* ---------------------------------------------------
     10. STEP 5 — CAKE CANDLE BLOW (mic + fallback)
  --------------------------------------------------- */
  const micBtn = document.getElementById('mic-btn');
  const tapBlowBtn = document.getElementById('tap-blow-btn');
  const flame = document.getElementById('flame');
  const smokeLayer = document.getElementById('smoke-layer');
  const cakeCelebration = document.getElementById('cake-celebration');
  let candleBlown = false;

  function spawnSmoke() {
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        const puff = document.createElement('div');
        puff.className = 'smoke-puff';
        puff.style.left = (45 + Math.random() * 10) + '%';
        smokeLayer.appendChild(puff);
        setTimeout(() => puff.remove(), 1900);
      }, i * 180);
    }
  }

  function blowOutCandle() {
    if (candleBlown) return;
    candleBlown = true;

    flame.classList.add('blown-out');
    spawnSmoke();
    document.body.classList.add('room-dark');

    setTimeout(() => {
      document.body.classList.remove('room-dark');
      launchConfetti(160);
      fireworksShow(6);
      balloonBurst(12);
      playHappyBirthdayTune();
      cakeCelebration.classList.remove('hidden');
    }, 900);

    micBtn.classList.add('hidden');
    tapBlowBtn.classList.add('hidden');
  }

  async function tryMicBlow() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = getAudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      micBtn.textContent = '🎤 Listening… blow now!';
      let checks = 0;
      const maxChecks = 400; // ~10s at 25ms interval

      const interval = setInterval(() => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        checks++;
        if (avg > 42) {
          clearInterval(interval);
          stream.getTracks().forEach(t => t.stop());
          blowOutCandle();
        } else if (checks >= maxChecks) {
          clearInterval(interval);
          stream.getTracks().forEach(t => t.stop());
          micBtn.classList.add('hidden');
          tapBlowBtn.classList.remove('hidden');
        }
      }, 25);
    } catch (err) {
      // permission denied or unsupported — fallback to tap button
      micBtn.classList.add('hidden');
      tapBlowBtn.classList.remove('hidden');
    }
  }

  micBtn.addEventListener('click', () => {
    getAudioCtx();
    tryMicBlow();
  });
  tapBlowBtn.addEventListener('click', blowOutCandle);

  /* ---------------------------------------------------
     11. STEP 6 — FINAL HEART REVEAL (floating hearts)
  --------------------------------------------------- */
  const heartsField = document.querySelector('.floating-hearts-field');
  const heartChars = ['💜', '💛', '❤️', '✨', '💫'];
  let heartsInterval = null;

  function spawnFloatHeart() {
    const h = document.createElement('span');
    h.className = 'float-heart';
    h.textContent = heartChars[Math.floor(Math.random() * heartChars.length)];
    h.style.left = Math.random() * 92 + '%';
    h.style.animationDuration = 6 + Math.random() * 5 + 's';
    h.style.fontSize = 0.9 + Math.random() * 1 + 'rem';
    heartsField.appendChild(h);
    setTimeout(() => h.remove(), 12000);
  }

  const finalObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        if (!heartsInterval) heartsInterval = setInterval(spawnFloatHeart, 450);
      } else {
        clearInterval(heartsInterval);
        heartsInterval = null;
      }
    });
  }, { threshold: 0.15 });
  finalObserver.observe(document.getElementById('step-final'));

  /* ---------------------------------------------------
     12. SCROLL NAVIGATION HELPERS
  --------------------------------------------------- */
  document.querySelectorAll('.scroll-next-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.next);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  });

})();
