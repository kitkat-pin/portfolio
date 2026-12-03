/* Project (case study) pages — shared behaviour
   - sticky top bar
   - scroll-in animation for anything with data-reveal
   - sideways galleries you can drag with the mouse
   - before/after slider
   - "more projects" strip built from projects/projects.js */
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Sticky bar ---------- */
  const bar = document.querySelector('.topbar');
  const header = document.querySelector('.site-header');
  if (bar && header) {
    let threshold = 0, stuck = false;
    const measure = () => { threshold = header.getBoundingClientRect().bottom + scrollY; };
    const update = () => {
      const next = scrollY > threshold;
      if (next === stuck) return;
      stuck = next;
      root.classList.toggle('is-stuck', stuck);
      bar.setAttribute('aria-hidden', String(!stuck));
      bar.querySelectorAll('a').forEach(a => a.tabIndex = stuck ? 0 : -1);
    };
    measure(); update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', () => { measure(); update(); });
  }

  /* ---------- More projects (before the reveal observer so it gets animated too) ---------- */
  document.querySelectorAll('[data-more-projects]').forEach(rail => {
    const current = rail.dataset.current;
    (window.PROJECTS || []).filter(p => p.link !== current).forEach(p => {
      const a = document.createElement('a');
      a.className = 'more__item';
      a.href = p.link || '#';
      a.innerHTML = `<img alt="" loading="lazy">`;
      a.querySelector('img').src = p.image;
      a.querySelector('img').alt = `${p.client}: ${p.title}`;
      rail.appendChild(a);
    });
  });

  /* ---------- Rolling numbers on the stat cards (odometer, after prismm-studio.com) ----------
     Each digit becomes a strip of 0–9 twice over that rolls up a full lap and stops on its value
     when the card scrolls in (.is-in). Symbols (%, →, ×, spaces) stay still. Timing is in css/project.css. */
  document.querySelectorAll('.stat__num').forEach(num => {
    if (!/\d/.test(num.textContent)) return;                      // words only ("Daily"): nothing to roll
    // screen readers get the plain number (or the card's own label, e.g. "5 stars"); the rolling digits are hidden from them
    const said = document.createElement('span');
    said.className = 'odo__said';
    said.textContent = num.getAttribute('aria-label') || num.textContent.trim();
    num.removeAttribute('aria-label');
    let i = 0;
    // only the text is turned into rolling digits; icons inside the number (e.g. the star) stay as they are
    [...num.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).forEach(node => {
      const odo = document.createElement('span');
      odo.className = 'odo';
      odo.setAttribute('aria-hidden', 'true');
      for (const ch of node.textContent.trim()) {
        if (/\d/.test(ch)) {
          const digit = document.createElement('span');
          digit.className = 'odo__digit';
          const strip = document.createElement('span');
          strip.className = 'odo__strip';
          strip.style.setProperty('--to', `${-(10 + Number(ch))}em`);
          strip.style.setProperty('--i', i++);
          strip.innerHTML = '0123456789'.repeat(2).split('').map(n => `<span>${n}</span>`).join('');
          digit.appendChild(strip);
          odo.appendChild(digit);
        } else {
          const sym = document.createElement('span');
          sym.className = 'odo__sym';
          sym.textContent = ch;
          odo.appendChild(sym);
        }
      }
      node.replaceWith(odo);
    });
    num.prepend(said);
  });

  /* ---------- Scroll-in ---------- */
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });
  document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));

  /* ---------- Gallery arrow buttons: one panel per click; greyed out at either end ---------- */
  document.querySelectorAll('.rail-nav').forEach(nav => {
    const [prev, next] = nav.querySelectorAll('.rail-nav__btn');
    const rail = document.getElementById(prev.getAttribute('aria-controls'));
    if (!rail) return;
    // how far one click moves: one panel; one card in the two-row mosaics; half the view for a single wide image
    const step = () => {
      const items = rail.querySelectorAll(':scope > .rail__item');
      if (items.length > 1) return items[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(rail).columnGap) || 0);
      const card = rail.querySelector('.mosaic__item');
      if (card) return card.getBoundingClientRect().width + (parseFloat(getComputedStyle(card.parentElement).columnGap) || 0);
      return rail.clientWidth * 0.5;
    };
    const update = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      nav.hidden = max <= 2;                       // nothing to scroll: no buttons
      prev.disabled = rail.scrollLeft <= 2;
      next.disabled = rail.scrollLeft >= max - 2;
    };
    prev.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    rail.addEventListener('scroll', update, { passive: true });
    // data-hint: the first time the buttons come into view, the → arrow nudges right a couple of times
    // (like the before/after slider's sway) — skipped if the visitor has already moved the gallery
    if (nav.hasAttribute('data-hint') && !reduce) {
      const hint = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        hint.disconnect();
        const startX = rail.scrollLeft;                // the Waitrose mosaics start part-way along
        setTimeout(() => {
          if (next.disabled || Math.abs(rail.scrollLeft - startX) > 2) return;
          next.classList.add('is-hinting');
          next.addEventListener('animationend', () => next.classList.remove('is-hinting'), { once: true });
        }, 900);
      }, { threshold: 1 });
      hint.observe(nav);
    }
    addEventListener('resize', update);
    addEventListener('load', update);              // after images (and the Waitrose mosaics' start position) are in
    update();
  });

  /* ---------- Moving rows of cards (.ticker) ----------
     Copies each row's cards until a row is longer than the screen plus one full set, then slides it left by
     exactly one set, forever (so the loop is seamless). Speed matches the Framer site: 80px a second at
     1440px wide. The rows start where Figma has them: the first card 526px left of the text column. */
  const ROW_OFFSET = 323;   // Figma px: half a wide card (601 + gap) / 2
  const ROW_DELAY = 0.8;    // seconds between the rows setting off
  document.querySelectorAll('.ticker').forEach(ticker => {
    const tracks = [...ticker.querySelectorAll('.ticker__track')];
    const originals = tracks.map(t => [...t.children]);
    const layout = () => {
      const first = ticker.querySelector('.ticker__card--wide');
      const t = first.getBoundingClientRect().width / 601;          // size of 1 Figma px right now
      const column = ticker.closest('.chapter').getBoundingClientRect().left - ticker.getBoundingClientRect().left;
      const x0 = innerWidth < 768 ? column : column - 526 * t;
      const speed = 80 * Math.min(innerWidth, 1200) / 1440;       // scales with the page, which stops growing at 1200px
      tracks.forEach((track, i) => {
        track.classList.remove('is-running');
        track.replaceChildren(...originals[i]);
        const set = track.getBoundingClientRect().width;            // one full set, including the gap after it
        // enough copies to fill the screen even at the far end of a loop (the row starts up to one set to the left)
        const copies = Math.ceil(ticker.clientWidth / set) + 2;
        for (let c = 1; c < copies; c++) originals[i].forEach(card => {
          const copy = card.cloneNode(true);
          copy.setAttribute('aria-hidden', 'true');
          copy.querySelectorAll('img').forEach(img => img.alt = '');
          track.appendChild(copy);
        });
        // rows out of step: each row after the first sits half a card further left
        const start = x0 - i * ROW_OFFSET * t;
        const from = start - set * Math.ceil(start / set);         // same picture, but never leaves a gap on the left
        track.style.setProperty('--from', `${from}px`);
        track.style.setProperty('--set', `${set}px`);
        track.style.setProperty('--dur', `${set / speed}s`);
        track.style.transform = `translateX(${from}px)`;
        track.style.animationDelay = `${i * ROW_DELAY}s`;           // the second row sets off a moment after the first
        if (!reduce && started) { void track.offsetWidth; track.classList.add('is-running'); }
      });
    };
    // the rows wait until the section scrolls into view, then set off one after the other
    let started = false;
    const go = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      go.disconnect();
      started = true;
      if (!reduce) tracks.forEach(track => track.classList.add('is-running'));
    }, { threshold: 0.2 });
    go.observe(ticker);
    layout();
    let w = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; layout(); } });
  });

  /* ---------- Orbit of cards (.orbit) ----------
     After horizonx.so/tools/orbit-cards: one full turn every 20s, clockwise; pauses while the mouse is over it;
     drag sideways to turn it (the cards follow the pointer, then glide on and slow down); arrow keys step one card.
     It only runs while it's on screen. With reduced motion it doesn't turn by itself but can still be dragged. */
  document.querySelectorAll('.orbit').forEach(orbit => {
    const cards = [...orbit.querySelectorAll('.orbit__card')];
    const step = 360 / cards.length;
    const SPEED = 360 / 20;            // degrees a second
    const RESPONSE = 0.34;             // how quickly the orbit catches up with the pointer (per frame)
    let angle = -step / 2;             // start with two cards either side of the top
    let target = null, glide = 0, goal = null;
    let hover = false, dragging = false, visible = false, raf = 0, last = 0;
    let startX = 0, startAngle = 0, moves = [];

    const radiusPx = () => orbit.clientHeight * 400 / 576;
    const apply = () => cards.forEach((card, i) => {
      const a = angle + i * step;
      card.style.setProperty('--a', `${a}deg`);
      card.style.zIndex = Math.round(100 + 50 * Math.cos(a * Math.PI / 180));
    });

    const tick = now => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (dragging && target !== null) angle += (target - angle) * RESPONSE;
      else if (goal !== null) { angle += (goal - angle) * 0.15; if (Math.abs(goal - angle) < 0.05) { angle = goal; goal = null; } }
      else {
        if (glide) { angle += glide * dt; glide *= Math.pow(0.01, dt); if (Math.abs(glide) < 2) glide = 0; }
        if (!hover && !reduce) angle += SPEED * dt;
      }
      apply();
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    const run = () => { if (visible && !raf) { last = 0; raf = requestAnimationFrame(tick); } };

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(orbit);

    orbit.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
    orbit.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hover = false; });
    orbit.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; goal = null; glide = 0;
      startX = e.clientX; startAngle = angle; target = angle; moves = [{ x: e.clientX, t: e.timeStamp }];
      orbit.setPointerCapture(e.pointerId);
      orbit.classList.add('is-dragging');
    });
    orbit.addEventListener('pointermove', e => {
      if (!dragging) return;
      target = startAngle + (e.clientX - startX) / radiusPx() * 180 / Math.PI;
      moves.push({ x: e.clientX, t: e.timeStamp });
      if (moves.length > 6) moves.shift();
    });
    const release = () => {
      if (!dragging) return;
      dragging = false; target = null;
      orbit.classList.remove('is-dragging');
      const [a, b] = [moves[0], moves[moves.length - 1]];
      const secs = (b.t - a.t) / 1000;
      if (secs > 0 && secs < 0.3) glide = Math.max(-120, Math.min(120, (b.x - a.x) / secs / radiusPx() * 180 / Math.PI));
    };
    orbit.addEventListener('pointerup', release);
    orbit.addEventListener('pointercancel', release);
    orbit.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      // land on a resting spot (two cards either side of the top), one card further along
      const rest = -step / 2, dir = e.key === 'ArrowRight' ? 1 : -1;
      goal = (Math.round(((goal ?? angle) - rest) / step) + dir) * step + rest;
      if (reduce) { angle = goal; goal = null; apply(); }
    });

    apply();
  });

  /* ---------- Drag-to-scroll galleries (touch already scrolls natively) ----------
     With a mouse: grab hand, the gallery follows the hand, and on release it glides to the nearest image
     (a quick flick carries on to the next one in that direction), like the testimonials on the landing page. */
  document.querySelectorAll('.rail').forEach(rail => {
    let drag = null, moved = false, restore;
    // where the gallery can come to rest: each image lined up with the text column (its snap position)
    const stops = () => {
      const r = rail.getBoundingClientRect(), pad = parseFloat(getComputedStyle(rail).scrollPaddingLeft) || 0;
      const max = rail.scrollWidth - rail.clientWidth;
      return [...rail.children].filter(c => getComputedStyle(c).scrollSnapAlign !== 'none')
        .map(c => Math.max(0, Math.min(max, rail.scrollLeft + c.getBoundingClientRect().left - r.left - pad)));
    };
    rail.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      clearTimeout(restore);
      drag = { x: e.clientX, left: rail.scrollLeft, v: 0, t: performance.now() }; moved = false;
    });
    addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!moved) {
        if (Math.abs(dx) < 4) return;
        moved = true; rail.classList.add('is-dragging');
      }
      const now = performance.now(), before = rail.scrollLeft;
      rail.scrollLeft = drag.left - dx;
      drag.v = (rail.scrollLeft - before) / Math.max(16, now - drag.t);   // px per ms
      drag.t = now;
    });
    addEventListener('pointerup', () => {
      if (!drag) return;
      const d = drag; drag = null;
      if (!moved) return;
      const x = rail.scrollLeft;
      const all = stops();
      if (all.length < 2) { rail.classList.remove('is-dragging'); rail.style.scrollSnapType = 'none'; rail.scrollLeft = x; restore = setTimeout(() => { rail.style.scrollSnapType = ''; }, 50); return; }   // one wide image: stays where you let go
      const w = all.length > 1 ? Math.abs(all[1] - all[0]) : rail.clientWidth;
      const flick = performance.now() - d.t < 80 ? Math.max(-w * .6, Math.min(w * .6, d.v * 200)) : 0;   // one image at most
      const aim = x + flick;
      const nearest = v => all.reduce((best, s) => Math.abs(s - v) < Math.abs(best - v) ? s : best, all[0]);
      let to = nearest(aim);
      // a deliberate pull (a sixth of an image or more) always moves on, even if it wasn't past halfway
      const from = nearest(d.left), pulled = x - d.left;
      if (to === from && Math.abs(pulled) > w / 6) {
        const i = all.indexOf(from) + Math.sign(pulled);
        if (i >= 0 && i < all.length) to = all[i];
      }
      rail.classList.remove('is-dragging');
      rail.style.scrollSnapType = 'none'; rail.scrollLeft = x;          // snapping off while it glides
      rail.scrollTo({ left: to, behavior: reduce ? 'auto' : 'smooth' });
      restore = setTimeout(() => { rail.style.scrollSnapType = ''; }, 700);
    });
    rail.addEventListener('dragstart', e => e.preventDefault());       // no ghost image when pulling a photo
    // a drag shouldn't count as a click on a link inside the rail
    rail.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
  });

  /* ---------- Before / after slider ---------- */
  document.querySelectorAll('.compare').forEach(cmp => {
    let dragging = false;
    const set = pct => {
      pct = Math.max(0, Math.min(100, pct));
      cmp.style.setProperty('--pos', pct + '%');
      cmp.setAttribute('aria-valuenow', Math.round(pct));
    };
    const fromEvent = e => {
      const r = cmp.getBoundingClientRect();
      set((e.clientX - r.left) / r.width * 100);
    };
    cmp.addEventListener('pointerdown', e => { dragging = true; cmp.setPointerCapture(e.pointerId); fromEvent(e); });
    cmp.addEventListener('pointermove', e => { if (dragging) fromEvent(e); });
    cmp.addEventListener('pointerup', () => { dragging = false; });
    cmp.addEventListener('pointercancel', () => { dragging = false; });
    cmp.addEventListener('keydown', e => {
      const now = parseFloat(getComputedStyle(cmp).getPropertyValue('--pos')) || 50;
      if (e.key === 'ArrowLeft')  { set(now - 5); e.preventDefault(); }
      if (e.key === 'ArrowRight') { set(now + 5); e.preventDefault(); }
    });

    // A small hint the first time it scrolls into view: the line sweeps a little each way
    if (!reduce) {
      const hint = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        hint.disconnect();
        const base = 50.17, dur = 1600;
        let start = null;
        const step = t => {
          if (start === null) start = t;
          if (dragging) return;
          const k = Math.min(1, (t - start) / dur);
          set(base + Math.sin(k * Math.PI * 2) * 8 * (1 - k));
          if (k < 1) requestAnimationFrame(step);
        };
        setTimeout(() => requestAnimationFrame(step), 700);
      }, { threshold: 0.6 });
      hint.observe(cmp);
    }
  });
})();

/* ---------- Reading progress ----------
   A 3px lime line along the bottom of the sticky bar that grows from left to right as you scroll,
   so it drops down with the bar. Full width = end of the page. Case studies only (pages with .chapters). */
(() => {
  const bar = document.querySelector('.topbar');
  if (!bar || !document.querySelector('.chapters')) return;
  const line = document.createElement('span');
  line.className = 'topbar__progress';
  line.setAttribute('aria-hidden', 'true');
  bar.appendChild(line);
  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    line.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0})`;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  update();
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('load', queue);
})();
