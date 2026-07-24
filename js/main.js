/* Signal — scroll engine, reveal choreography, hero intro, 3D viewers. */
(() => {
  'use strict';

  const R = {};
  document.querySelectorAll('[data-ref]').forEach(el => { R[el.getAttribute('data-ref')] = el; });

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const custom = !touch && !reduced && window.matchMedia('(pointer: fine)').matches;

  const T = [];
  const items = [];
  let wpSets = [];
  let bgs = null;
  let helmet = null, knight = null, helmetIn = false, knightIn = false;
  let cur = window.scrollY, target = window.scrollY, written = window.scrollY;
  let hdrOn, bgLast, raf;
  let lastWheel = 0, wheelDir = 1;
  const snapZ = { heroH: 0, contactTop: 0 };
  let railBtns = [], railActive = -1;

  /* ---------- grain ---------- */
  function grain() {
    const g = R.grain;
    if (!g) return;
    const cv = document.createElement('canvas');
    cv.width = 96; cv.height = 96;
    const x = cv.getContext('2d');
    const im = x.createImageData(96, 96);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = 120 + Math.random() * 135 | 0;
      im.data[i] = v; im.data[i + 1] = v; im.data[i + 2] = v;
      im.data[i + 3] = Math.random() * 255 | 0;
    }
    x.putImageData(im, 0, 0);
    g.style.backgroundImage = 'url(' + cv.toDataURL() + ')';
  }

  /* ---------- collect scroll-driven elements ---------- */
  function collect() {
    document.querySelectorAll('[data-rv]').forEach(el => {
      const plx = el.hasAttribute('data-plx');
      if (!reduced) { el.style.opacity = '0'; if (!plx) el.style.transform = 'translateY(30px)'; }
      items.push({ el, kind: 'rv', at: 0.9, plx, delay: +(el.getAttribute('data-d') || 0) });
    });
    document.querySelectorAll('[data-mask]').forEach(el => {
      if (!reduced) el.style.transform = 'translateY(112%)';
      items.push({ el, kind: 'mask', at: 0.9, delay: +(el.getAttribute('data-d') || 0) + 90 });
    });
    document.querySelectorAll('[data-plx]').forEach(el => {
      items.push({ el, kind: 'plx', f: parseFloat(el.getAttribute('data-plx')) || 0.05 });
    });
    bgs = Array.from(document.querySelectorAll('section[data-bg]')).map(s => ({ el: s, c: hex(s.getAttribute('data-bg')) }));
    document.querySelectorAll('[data-lock]').forEach(el => {
      prepLock(el);
      items.push({ el, kind: 'lock', at: 0.74 });
      if (!touch) {
        el.addEventListener('pointerenter', () => { el._hov = true; reLock(el); });
        el.addEventListener('pointerleave', () => { el._hov = false; unLock(el); });
      }
    });
    document.querySelectorAll('[data-sig]').forEach(el => {
      if (!reduced) el.querySelectorAll('[data-cell]').forEach(c => { c.style.transform = 'scaleX(0)'; c.style.transformOrigin = 'left'; });
      items.push({ el, kind: 'sig', at: 0.86 });
    });
    document.querySelectorAll('[data-specs]').forEach(el => {
      const rows = Array.from(el.querySelectorAll('.spec-row'));
      if (!reduced) rows.forEach(r => { r.style.opacity = '0'; r.style.transform = 'translateY(14px)'; });
      items.push({ el, kind: 'specs', at: 0.88, rows });
    });
    const logC = document.querySelector('#log > .container');
    if (logC) {
      if (!reduced) { logC.style.transform = 'scale(0.985)'; logC.style.transformOrigin = '50% 30%'; }
      items.push({ el: logC, kind: 'dolly', at: 0.85 });
    }
    if (R.helmetBlock) {
      prepLock(R.helmetBlock);
      items.push({ el: R.helmetBlock, kind: 'range', flag: 'helmet', lockAt: 0.72 });
    }
    if (R.knightBlock) items.push({ el: R.knightBlock, kind: 'range', flag: 'knight' });
    if (R.mountBlock) {
      [R.mountPath, R.mountPath2].forEach(p => {
        if (!p) return;
        const L = p.getTotalLength();
        if (!reduced) { p.style.strokeDasharray = L; p.style.strokeDashoffset = L; }
      });
      items.push({ el: R.mountBlock, kind: 'mount', at: 0.8 });
    }
    if (R.tSection) items.push({ el: R.tSection, kind: 'traj' });
    wpSets = ['.traj-wide', '.traj-narrow'].map(sel => {
      const root = document.querySelector(sel);
      return root ? Array.from(root.querySelectorAll('[data-wp]')) : [];
    });
    wpSets.flat().forEach(el => { if (!reduced) el.style.opacity = '0.14'; });
  }

  function prepLock(el) {
    const off = { tl: '-7px,-7px', tr: '7px,-7px', br: '7px,7px', bl: '-7px,7px' };
    el.querySelectorAll('[data-c]').forEach(c => {
      if (reduced) { c.style.opacity = '0.3'; c.style.borderColor = '#4A7A8C'; return; }
      c.style.opacity = '0'; c.style.transform = 'translate(' + off[c.getAttribute('data-c')] + ')';
    });
    const r = el.querySelector('[data-readout]');
    if (r) r.textContent = '';
    const ch = el.querySelector('[data-cvchip]');
    if (ch) ch.style.opacity = reduced ? '0.85' : '0';
  }

  function applyLock(el, instant) {
    const order = { tl: 0, tr: 1, br: 2, bl: 3 };
    el.querySelectorAll('[data-c]').forEach(c => {
      const d = instant ? 0 : order[c.getAttribute('data-c')] * 45;
      T.push(setTimeout(() => {
        c.style.transition = instant ? 'none' : 'opacity 0.24s ease, transform 0.34s cubic-bezier(0.34,1.56,0.64,1)';
        c.style.opacity = '0.92'; c.style.transform = 'translate(0,0)';
      }, d));
    });
    const r = el.querySelector('[data-readout]');
    if (r) {
      const full = r.getAttribute('data-text') || '';
      if (instant || reduced) r.textContent = full;
      else {
        r.textContent = '';
        let i = 0;
        const iv = setInterval(() => {
          i += 2; r.textContent = full.slice(0, i);
          if (i >= full.length) clearInterval(iv);
        }, 24);
        T.push(iv);
      }
    }
    const ch = el.querySelector('[data-cvchip]');
    if (ch) { ch.style.transition = instant ? 'none' : 'opacity 0.45s ease 0.3s'; ch.style.opacity = '1'; }
  }

  /* amber is a detection-lock state, not chrome: flash on lock, then settle to steel */
  function settleLock(el, instant) {
    const apply = () => {
      if (el._hov) return;
      el.querySelectorAll('[data-c]').forEach(c2 => {
        c2.style.transition = instant ? 'none' : 'opacity 1.4s ease, border-color 1.4s ease';
        c2.style.opacity = '0.3'; c2.style.borderColor = '#4A7A8C';
      });
      const r = el.querySelector('[data-readout]');
      if (r) { r.style.transition = instant ? 'none' : 'opacity 1.2s ease'; r.style.opacity = '0'; }
      const ch = el.querySelector('[data-cvchip]');
      if (ch) { ch.style.transition = instant ? 'none' : 'opacity 1.4s ease, color 1.4s ease, border-color 1.4s ease'; ch.style.color = '#4A7A8C'; ch.style.borderColor = 'rgba(74,122,140,0.35)'; ch.style.background = 'transparent'; }
    };
    if (instant) apply(); else T.push(setTimeout(apply, 2400));
  }

  /* hover = target re-acquired */
  function reLock(el) {
    el.querySelectorAll('[data-c]').forEach(c2 => {
      c2.style.transition = 'opacity 0.25s ease, border-color 0.25s ease, transform 0.25s ease';
      c2.style.opacity = '0.92'; c2.style.borderColor = '#FFC857'; c2.style.transform = 'translate(0,0)';
    });
    const r = el.querySelector('[data-readout]');
    if (r) { r.textContent = r.getAttribute('data-text') || ''; r.style.transition = 'opacity 0.25s ease'; r.style.opacity = '1'; }
  }
  function unLock(el) {
    el.querySelectorAll('[data-c]').forEach(c2 => {
      c2.style.transition = 'opacity 0.6s ease, border-color 0.6s ease';
      c2.style.opacity = '0.3'; c2.style.borderColor = '#4A7A8C';
    });
    const r = el.querySelector('[data-readout]');
    if (r) { r.style.transition = 'opacity 0.5s ease'; r.style.opacity = '0'; }
  }

  /* ---------- measurement ---------- */
  function measure() {
    const c = window.scrollY;
    items.forEach(it => {
      const r = it.el.getBoundingClientRect();
      it.top = r.top + c; it.h = it.el.offsetHeight || r.height;
    });
  }

  function hex(h) {
    h = (h || '#0A0C10').replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  /* ---------- per-frame ---------- */
  function frame(c) {
    const vh = window.innerHeight;
    if (R.header) {
      const on = c > 40;
      if (on !== hdrOn) {
        hdrOn = on;
        R.header.style.borderBottom = on ? '1px solid rgba(74,122,140,0.13)' : 'none';
        R.header.style.background = on ? 'rgba(10,12,16,0.82)' : 'linear-gradient(rgba(10,12,16,0.88),rgba(10,12,16,0))';
        R.header.style.backdropFilter = on ? 'blur(9px)' : 'none';
      }
    }
    if (R.heroCue) R.heroCue.style.opacity = String(Math.max(0, 1 - c / (vh * 0.35)));
    if (R.heroInner && c < vh * 1.3) {
      if (!reduced) R.heroInner.style.transform = 'translate3d(0,' + (c * 0.22).toFixed(1) + 'px,0)';
      R.heroInner.style.opacity = String(Math.max(0, 1 - c / (vh * 0.85)));
    }
    if (!heroDone && c > 60) skipHeroIntro();
    for (const it of items) {
      if (it.kind === 'plx') {
        if (!reduced && c + vh + 260 > it.top && c < it.top + it.h + 260) {
          const rel = ((c + vh * 0.5) - (it.top + it.h * 0.5)) * it.f;
          it.el.style.transform = 'translate3d(0,' + Math.max(-110, Math.min(110, rel)).toFixed(1) + 'px,0)';
        }
        continue;
      }
      if (it.kind === 'range') {
        const inView = c + vh > it.top - 60 && c < it.top + it.h + 60;
        const was = it.flag === 'helmet' ? helmetIn : knightIn;
        if (inView !== was) {
          if (it.flag === 'helmet') { helmetIn = inView; if (helmet) helmet.setVisible(inView && !document.hidden); }
          else { knightIn = inView; if (knight) knight.setVisible(inView && !document.hidden); }
        }
        if (it.lockAt && !it.fired && c + vh * it.lockAt >= it.top) {
          it.fired = true;
          applyLock(it.el, reduced);
          settleLock(it.el, reduced);
        }
        continue;
      }
      if (it.kind === 'traj') {
        const p = Math.max(0, Math.min(1, (c + vh * 0.82 - it.top) / (it.h * 0.95)));
        if (R.tProg) R.tProg.style.transform = 'scaleX(' + p.toFixed(4) + ')';
        if (R.tProgM) R.tProgM.style.transform = 'scaleY(' + p.toFixed(4) + ')';
        wpSets.forEach(set => {
          const N = set.length;
          set.forEach((el, i) => {
            const need = N > 1 ? (i / (N - 1)) * 0.82 + 0.06 : 0.1;
            if (p >= need && el.style.opacity !== '1') { el.style.transition = 'opacity 1s ease'; el.style.opacity = '1'; }
            if (el.hasAttribute('data-last')) {
              const dot = el.querySelector('[data-dot]');
              if (dot && p > 0.96 && !el._lit) { el._lit = true; dot.style.transition = 'all 0.6s ease'; dot.style.borderColor = '#FFC857'; dot.style.background = '#FFC857'; dot.style.boxShadow = '0 0 16px rgba(255,200,87,0.55)'; }
            }
          });
        });
        continue;
      }
      if (it.fired) continue;
      if (c + vh * it.at >= it.top) {
        it.fired = true;
        if (it.kind === 'rv') {
          const el = it.el, plx = it.plx;
          if (reduced) { el.style.opacity = '1'; if (!plx) el.style.transform = 'none'; continue; }
          T.push(setTimeout(() => {
            el.style.transition = plx ? 'opacity 1.7s cubic-bezier(0.16,1,0.3,1)' : 'opacity 1.6s cubic-bezier(0.16,1,0.3,1), transform 1.6s cubic-bezier(0.16,1,0.3,1)';
            el.style.opacity = '1'; if (!plx) el.style.transform = 'translateY(0)';
          }, it.delay || 0));
        } else if (it.kind === 'mask') {
          const el = it.el;
          if (reduced) { el.style.transform = 'none'; continue; }
          T.push(setTimeout(() => {
            el.style.transition = 'transform 1.5s cubic-bezier(0.16,1,0.3,1)';
            el.style.transform = 'translateY(0)';
          }, it.delay || 0));
        } else if (it.kind === 'lock') {
          applyLock(it.el, reduced);
          settleLock(it.el, reduced);
        } else if (it.kind === 'sig') {
          it.el.querySelectorAll('[data-cell]').forEach((cl, i) => {
            T.push(setTimeout(() => { cl.style.transition = 'transform 0.7s cubic-bezier(0.22,1,0.36,1)'; cl.style.transform = 'scaleX(1)'; }, 150 + i * 45));
          });
        } else if (it.kind === 'specs') {
          it.rows.forEach((r, i) => {
            if (reduced) { r.style.opacity = '1'; r.style.transform = 'none'; return; }
            T.push(setTimeout(() => {
              r.style.transition = 'opacity 0.9s cubic-bezier(0.16,1,0.3,1), transform 0.9s cubic-bezier(0.16,1,0.3,1)';
              r.style.opacity = '1'; r.style.transform = 'translateY(0)';
            }, 120 + i * 90));
          });
        } else if (it.kind === 'dolly') {
          if (!reduced) {
            it.el.style.transition = 'transform 1.2s cubic-bezier(0.16,1,0.3,1)';
            it.el.style.transform = 'scale(1)';
          }
        } else if (it.kind === 'mount') {
          [R.mountPath, R.mountPath2].forEach((p, i) => {
            if (!p || reduced) return;
            p.style.transition = 'stroke-dashoffset 2.6s cubic-bezier(0.4,0,0.2,1) ' + (i * 0.35) + 's';
            p.style.strokeDashoffset = '0';
          });
        }
      }
    }
    if (bgs && bgs.length) {
      const s = c + vh * 0.5;
      let a = bgs[0], b = null, ai = 0;
      for (let i = 0; i < bgs.length; i++) {
        if (s >= bgs[i].top) { a = bgs[i]; b = bgs[i + 1] || null; ai = i; }
      }
      if (ai !== railActive && railBtns.length) {
        if (railBtns[railActive]) railBtns[railActive].classList.remove('active');
        railActive = ai;
        if (railBtns[railActive]) railBtns[railActive].classList.add('active');
      }
      let t = 0;
      if (b) {
        const p = Math.min(1, Math.max(0, (s - a.top) / Math.max(1, b.top - a.top)));
        t = p < 0.3 ? 0 : (p - 0.3) / 0.7;
        t = t * t * (3 - 2 * t);
      }
      const c0 = b ? a.c.map((v, i) => Math.round(v + (b.c[i] - v) * t)) : a.c;
      const css = 'rgb(' + c0[0] + ',' + c0[1] + ',' + c0[2] + ')';
      if (css !== bgLast) {
        bgLast = css;
        if (R.root) R.root.style.background = css;
        document.body.style.backgroundColor = css;
      }
    }
  }

  function measureBgs() {
    const c = window.scrollY;
    if (bgs) bgs.forEach(b => { b.top = b.el.getBoundingClientRect().top + c; });
    const hero = document.getElementById('hero'), contact = document.getElementById('contact');
    snapZ.heroH = hero ? hero.offsetHeight : 0;
    snapZ.contactTop = contact ? contact.getBoundingClientRect().top + c : 0;
  }

  /* full-viewport sections never rest half-shown: settle to the nearer
     edge with a bias toward the direction the user was scrolling */
  function maybeSnap() {
    const vh = window.innerHeight;
    const maxS = Math.max(0, document.documentElement.scrollHeight - vh);
    const hH = snapZ.heroH;
    if (hH && target > 8 && target < hH - 8) {
      const p = target / hH;
      target = (wheelDir > 0 ? p > 0.22 : p > 0.78) ? Math.min(hH, maxS) : 0;
      return;
    }
    const ct = snapZ.contactTop;
    if (ct) {
      const z0 = ct - vh;
      if (target > z0 + 8 && target < ct - 8) {
        const p = (target - z0) / vh;
        target = (wheelDir > 0 ? p > 0.22 : p > 0.78) ? Math.min(ct, maxS) : Math.max(0, z0);
      }
    }
  }

  /* ---------- scroll engine ---------- */
  function startEngine() {
    cur = target = written = window.scrollY;
    if (custom) {
      window.addEventListener('wheel', (e) => {
        if (e.ctrlKey) return;
        e.preventDefault();
        const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        target = Math.max(0, Math.min(max, target + d));
        lastWheel = performance.now();
        if (d) wheelDir = d > 0 ? 1 : -1;
      }, { passive: false });
    }
    let lastT = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
      lastT = now;
      if (custom) {
        if (Math.abs(window.scrollY - written) > 2) { target = window.scrollY; cur = window.scrollY; }
        // time-based damping: identical glide on 60Hz and 120Hz displays
        cur += (target - cur) * (1 - Math.exp(-4.5 * dt));
        if (Math.abs(target - cur) < 0.5) cur = target;
        // snap Hero/Contact to a clean rest once wheel input goes idle
        const idle = now - lastWheel;
        if (idle > 260 && idle < 2500 && Math.abs(target - cur) < 4) maybeSnap();
        if (Math.abs(cur - window.scrollY) >= 0.5) window.scrollTo(0, cur);
        written = window.scrollY;
      } else cur = window.scrollY;
      frame(cur);
    };
    raf = requestAnimationFrame(loop);
  }

  /* ---------- hero intro (oscilloscope) ---------- */
  let heroT = [], heroEls = [], heroDone = false, beatsOn = false;

  /* recurring heartbeat: the pulse re-fires at varying positions along the line */
  function beat() {
    const pulse = R.heroPulse;
    if (!pulse) return;
    const PL = pulse.getTotalLength();
    const x = ((Math.random() * 0.56 - 0.28) * window.innerWidth) | 0;
    pulse.style.transition = 'none';
    pulse.style.strokeDasharray = PL;
    pulse.style.strokeDashoffset = PL;
    pulse.style.opacity = '1';
    pulse.style.transform = 'translateX(' + x + 'px)';
    requestAnimationFrame(() => {
      pulse.style.transition = 'stroke-dashoffset 0.55s cubic-bezier(0.5,0,0.3,1)';
      pulse.style.strokeDashoffset = '0';
      T.push(setTimeout(() => {
        pulse.style.transition = 'opacity 1.6s ease';
        pulse.style.opacity = '0';
      }, 750));
    });
  }

  function startBeats() {
    if (beatsOn || reduced || !R.heroPulse) return;
    beatsOn = true;
    T.push(setInterval(() => {
      if (document.hidden || window.scrollY > window.innerHeight) return;
      beat();
    }, 4600));
  }

  function playHero() {
    const base = R.heroBase, pulse = R.heroPulse;
    heroEls = [R.heroKicker, R.heroL1, R.heroL2, R.heroRole, R.heroLine, R.heroCue].filter(Boolean);
    if (!base) return;
    const at = (ms, f) => heroT.push(setTimeout(f, ms));
    const show = (el, ms) => at(ms, () => {
      el.style.transition = 'opacity 1.3s cubic-bezier(0.16,1,0.3,1), transform 1.3s cubic-bezier(0.16,1,0.3,1)';
      el.style.opacity = '1'; el.style.transform = 'translateY(0)';
    });
    if (reduced) {
      base.style.strokeDasharray = 'none'; base.style.strokeDashoffset = '0'; base.style.opacity = '0.28';
      pulse.style.opacity = '0';
      heroEls.forEach(el => { el.style.transform = 'none'; el.style.opacity = '1'; });
      heroDone = true;
      return;
    }
    heroEls.forEach(el => {
      el.style.opacity = '0'; el.style.transition = 'none';
      el.style.transform = (el === R.heroL1 || el === R.heroL2) ? 'translateY(112%)' : 'translateY(22px)';
    });
    if (R.heroLock) { R.heroLock.style.opacity = '1'; R.heroLock.textContent = ''; }
    const L = base.getTotalLength(), PL = pulse.getTotalLength();
    base.style.strokeDasharray = L; base.style.strokeDashoffset = L; base.style.opacity = '0.55'; base.style.transition = 'none';
    pulse.style.strokeDasharray = PL; pulse.style.strokeDashoffset = PL; pulse.style.opacity = '0'; pulse.style.transition = 'none';
    at(200, () => { base.style.transition = 'stroke-dashoffset 1.5s cubic-bezier(0.45,0,0.2,1)'; base.style.strokeDashoffset = '0'; });
    at(1250, () => { pulse.style.opacity = '1'; pulse.style.transition = 'stroke-dashoffset 0.55s cubic-bezier(0.5,0,0.3,1)'; pulse.style.strokeDashoffset = '0'; });
    at(1850, () => {
      const lk = R.heroLock;
      if (!lk) return;
      const full = lk.getAttribute('data-text') || '';
      let ci = 0;
      const iv = setInterval(() => {
        ci += 2; lk.textContent = full.slice(0, ci);
        if (ci >= full.length) clearInterval(iv);
      }, 24);
      heroT.push(iv);
    });
    at(2050, () => { base.style.transition = 'opacity 2s ease'; base.style.opacity = '0.26'; });
    at(4200, () => {
      pulse.style.transition = 'opacity 1.6s ease'; pulse.style.opacity = '0';
      if (R.heroLock) { R.heroLock.style.transition = 'opacity 1.6s ease'; R.heroLock.style.opacity = '0'; }
    });
    show(R.heroKicker, 1600); show(R.heroL1, 1750); show(R.heroL2, 1900);
    show(R.heroRole, 2150); show(R.heroLine, 2300); show(R.heroCue, 2650);
    at(3100, () => { heroDone = true; });
    at(6000, startBeats);
  }

  /* scrolling before the intro finishes fast-forwards it — never show a half-built hero */
  function skipHeroIntro() {
    if (heroDone || reduced) return;
    heroDone = true;
    heroT.forEach(clearTimeout);
    heroEls.forEach(el => {
      el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
      el.style.opacity = '1'; el.style.transform = 'translateY(0)';
    });
    const base = R.heroBase, pulse = R.heroPulse;
    if (base) { base.style.transition = 'opacity 0.5s ease'; base.style.strokeDashoffset = '0'; base.style.opacity = '0.26'; }
    if (pulse) { pulse.style.transition = 'opacity 0.4s ease'; pulse.style.opacity = '0'; }
    if (R.heroLock) { R.heroLock.style.transition = 'opacity 0.4s ease'; R.heroLock.style.opacity = '0'; }
    startBeats();
  }

  /* ---------- 3D viewers ---------- */
  async function init3D() {
    const hc = R.helmetCanvas, kc = R.knightCanvas;
    if (!hc || !kc) return;
    const small = window.matchMedia('(max-width: 680px)').matches;
    const low = (navigator.hardwareConcurrency || 8) <= 4;
    const base = { reduced, maxDpr: (small || low) ? 1.25 : 1.8 };
    let M = null;
    try { M = await import(new URL('js/three-objects.js', document.baseURI).href); }
    catch (e) { M = null; console.error('[signal] module import failed:', e && (e.message || e)); }
    if (M) {
      try { helmet = await M.createViewer(hc, 'helmet', Object.assign({}, base, { spin: 0.22, initialY: -0.55, camZ: 6.1 })); }
      catch (e) { helmet = null; console.error('[signal] helmet viewer failed:', e && (e.message || e)); }
      try { knight = await M.createViewer(kc, 'knight', Object.assign({}, base, { pendulum: true, initialY: 0.35, camZ: 5.9 })); }
      catch (e) { knight = null; console.error('[signal] knight viewer failed:', e && (e.message || e)); }
    }
    if (!helmet && R.helmetFallback) { hc.style.display = 'none'; R.helmetFallback.style.display = 'flex'; }
    if (!knight && R.knightFallback) { kc.style.display = 'none'; R.knightFallback.style.display = 'flex'; }
    if (helmet && helmetIn) helmet.setVisible(true);
    if (knight && knightIn) knight.setVisible(true);
  }

  /* ---------- clock ---------- */
  function startClock() {
    const f = () => {
      let t;
      try {
        t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
      } catch (e) {
        const d = new Date(Date.now() + 5 * 3600000);
        t = String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
      }
      if (R.clock) R.clock.textContent = t + ' PKT';
      if (R.clock2) R.clock2.textContent = t;
    };
    f();
    T.push(setInterval(f, 20000));
  }

  /* ---------- section rail (desktop position indicator) ---------- */
  function buildRail() {
    if (!bgs || !bgs.length || !R.root) return;
    const rail = document.createElement('nav');
    rail.className = 'rail';
    rail.setAttribute('aria-label', 'Sections');
    bgs.forEach((b, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', b.el.getAttribute('aria-label') || ('Section ' + (i + 1)));
      btn.appendChild(document.createElement('span'));
      btn.addEventListener('click', () => {
        const top = Math.max(0, b.el.getBoundingClientRect().top + window.scrollY);
        if (custom) target = top;
        else window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
      });
      rail.appendChild(btn);
      railBtns.push(btn);
    });
    R.root.appendChild(rail);
  }

  /* ---------- nav + contact form ---------- */
  document.querySelectorAll('[data-nav]').forEach(a => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const el = document.getElementById(a.getAttribute('data-nav'));
      if (!el) return;
      const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY);
      if (custom) target = top;
      else window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  if (R.fsend) R.fsend.addEventListener('click', () => {
    const n = R.fname ? R.fname.value.trim() : '';
    const em = R.femail ? R.femail.value.trim() : '';
    const m = R.fmsg ? R.fmsg.value.trim() : '';
    const su = encodeURIComponent('Signal // open channel' + (n ? ' — ' + n : ''));
    const bo = encodeURIComponent((m || '') + '\n\n— ' + (n || 'anonymous') + (em ? ' · ' + em : ''));
    window.location.href = 'mailto:muhammadaaziq179@gmail.com?subject=' + su + '&body=' + bo;
  });

  /* ---------- boot ---------- */
  const remeasure = () => { measure(); measureBgs(); };
  grain();
  collect();
  buildRail();
  remeasure();
  startEngine();
  if (!reduced && R.root) {
    R.root.style.opacity = '0';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      R.root.style.transition = 'opacity 0.9s ease';
      R.root.style.opacity = '1';
      T.push(setTimeout(() => { R.root.style.transition = ''; }, 1000));
    }));
  }
  playHero();
  init3D();
  startClock();

  document.addEventListener('visibilitychange', () => {
    const hid = document.hidden;
    if (helmet) helmet.setVisible(!hid && helmetIn);
    if (knight) knight.setVisible(!hid && knightIn);
  });
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(remeasure, 160); });
  T.push(setTimeout(remeasure, 800), setTimeout(remeasure, 2200));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => remeasure());
  if (!touch) {
    window.addEventListener('pointermove', (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2, ny = (e.clientY / window.innerHeight - 0.5) * 2;
      if (helmet && helmetIn) helmet.setParallax(nx, ny);
      if (knight && knightIn) knight.setParallax(nx * 0.7, ny * 0.7);
    }, { passive: true });
  }
})();
