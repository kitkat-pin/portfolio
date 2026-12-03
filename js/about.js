/* About page: same behaviour as the landing page for the work strip, testimonials and tools
   (copied from index.html), plus the green line under "connections". */
(() => {
  /* Self-scrolling rows: copy the items once (hidden from screen readers) so the row can loop
     seamlessly by moving half its width, and set the speed in px per second. */
  const SPEED = { tools: 40, strip: 40 };
  document.querySelectorAll('.marquee').forEach(m => {
    const track = m.querySelector('.marquee__track');
    [...track.children].forEach(el => {
      const c = el.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      track.appendChild(c);
    });
    const speed = m.classList.contains('strip') ? SPEED.strip : SPEED.tools;
    const setDur = () => track.style.setProperty('--dur', (track.scrollWidth / 2 / speed) + 's');
    setDur();
    addEventListener('resize', setDur);
    document.fonts && document.fonts.ready.then(setDur);
  });

  /* Work strip: grab it and pull it sideways (mouse or finger). The row is moved by this script instead of
     the CSS animation: it keeps sliding on its own, stops while the cursor is on it, follows the hand while
     dragged, carries on a little after you let go, and loops endlessly in both directions.
     With reduced motion the CSS leaves it as a plain sideways-scrolling row, so this is skipped. */
  const strip = document.querySelector('.strip');
  if (strip && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const track = strip.querySelector('.marquee__track');
    strip.classList.add('is-draggable');
    let x = 0, vel = 0, half = 0, last = 0, hovered = false, drag = null;
    const measure = () => { half = track.scrollWidth / 2; };
    measure(); addEventListener('resize', measure); document.fonts && document.fonts.ready.then(measure);
    const wrap = v => half ? ((v % half) - half) % half : v;   // keeps x between -half and 0

    // stops only while the cursor is on a photo (not on the gaps between them), like the case-study galleries
    strip.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') hovered = !!e.target.closest('.strip__card'); });
    strip.addEventListener('pointerleave', () => { hovered = false; });
    strip.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, startX: e.clientX, lastX: e.clientX, lastT: performance.now(), moved: false };
      vel = 0;
    });
    addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.lastX, now = performance.now();
      if (!drag.moved && Math.abs(e.clientX - drag.startX) > 4) {
        drag.moved = true; strip.classList.add('is-dragging');
        try { strip.setPointerCapture(drag.id); } catch {}
      }
      if (!drag.moved) return;
      x = wrap(x + dx);
      vel = dx / Math.max(1, now - drag.lastT) * 16;          // px per frame, for the glide after release
      drag.lastX = e.clientX; drag.lastT = now;
    });
    const end = e => {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      if (performance.now() - drag.lastT > 80) vel = 0;       // held still before letting go: no glide
      drag = null; strip.classList.remove('is-dragging');
    };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    strip.addEventListener('dragstart', e => e.preventDefault());   // no ghost image when pulling a photo

    const tick = t => {
      const dt = last ? Math.min(50, t - last) : 16; last = t;
      if (!drag) {
        if (Math.abs(vel) > .05) { x = wrap(x + vel); vel *= .94; }   // glide, slowing down
        else if (!hovered) x = wrap(x - SPEED.strip * dt / 1000);      // usual slow slide to the left
      }
      track.style.transform = `translate3d(${x}px,0,0)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // Testimonials: an endless row moved by the arrows (no autoplay). The cards are copied once before and once
  // after (copies hidden from screen readers); after each move, if we've drifted into a copy, the row jumps
  // to the same card in the middle set, which looks identical, so there is never a first or last card.
  const quotes = document.getElementById('quotes');
  if (quotes) {
    const track = quotes.querySelector('.quotes__track');
    const originals = [...track.children];
    const n = originals.length;
    const copy = el => { const c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.inert = true; return c; };
    track.prepend(...originals.map(copy));
    track.append(...originals.map(copy));
    const cards = [...track.children];
    const [prev, next] = document.querySelectorAll('.quotes-nav__btn');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const centreOf = card => card.offsetLeft + card.offsetWidth / 2 - quotes.clientWidth / 2;
    const current = () => cards.reduce((best, c, i) =>
      Math.abs(centreOf(c) - quotes.scrollLeft) < Math.abs(centreOf(cards[best]) - quotes.scrollLeft) ? i : best, 0);
    let target = null;
    const jump = i => { quotes.style.scrollSnapType = 'none'; quotes.scrollLeft = centreOf(cards[i]); quotes.style.scrollSnapType = ''; };
    const recentre = () => {               // back into the middle set, invisibly
      const i = current();
      if (i < n) jump(i + n);
      else if (i >= 2 * n) jump(i - n);
      target = null;
    };
    const go = step => {
      if (target === null) target = current();
      target += step;
      if (target < 0 || target >= cards.length) { recentre(); target = current() + step; }
      quotes.scrollTo({ left: centreOf(cards[target]), behavior: reduce ? 'auto' : 'smooth' });
      if (reduce) recentre();
    };
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    // Grab and pull with the mouse (fingers already swipe it natively). While pulling the snapping is off;
    // on release it glides to the nearest card, then the usual recentring keeps it endless.
    let grab = null;
    quotes.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      grab = { id: e.pointerId, x: e.clientX, left: quotes.scrollLeft, moved: false, v: 0, t: performance.now() };
    });
    addEventListener('pointermove', e => {
      if (!grab || e.pointerId !== grab.id) return;
      const dx = e.clientX - grab.x;
      if (!grab.moved) {
        if (Math.abs(dx) < 4) return;
        grab.moved = true; target = null;
        quotes.classList.add('is-grabbing'); quotes.style.scrollSnapType = 'none';
        try { quotes.setPointerCapture(grab.id); } catch {}
      }
      // stay inside the middle set: when the pull nears a copy, shift by one whole set (looks identical)
      const set = centreOf(cards[n]) - centreOf(cards[0]);
      let want = grab.left - dx;
      if (want < centreOf(cards[n])) { grab.left += set; want += set; }
      else if (want > centreOf(cards[2 * n - 1])) { grab.left -= set; want -= set; }
      const now = performance.now(), before = quotes.scrollLeft;
      quotes.scrollLeft = want;
      const step = quotes.scrollLeft - before;
      if (Math.abs(step) < set / 2) grab.v = step / Math.max(16, now - grab.t);   // px per ms (ignores the set shift)
      grab.t = now;
    });
    const release = e => {
      if (!grab || (e && e.pointerId !== grab.id)) return;
      const g = grab; grab = null;
      quotes.classList.remove('is-grabbing');
      if (!g.moved) { quotes.style.scrollSnapType = ''; return; }
      // settle on the nearest card; a quick flick carries on to the next one in that direction (one card at most)
      const w = centreOf(cards[1]) - centreOf(cards[0]);
      const flick = performance.now() - g.t < 80 ? Math.max(-w * .6, Math.min(w * .6, g.v * 200)) : 0;
      const aim = quotes.scrollLeft + flick;
      const i = cards.reduce((best, c, k) => Math.abs(centreOf(c) - aim) < Math.abs(centreOf(cards[best]) - aim) ? k : best, 0);
      quotes.scrollTo({ left: centreOf(cards[i]), behavior: reduce ? 'auto' : 'smooth' });
      setTimeout(() => { quotes.style.scrollSnapType = ''; }, 600);
    };
    addEventListener('pointerup', release); addEventListener('pointercancel', release);
    quotes.addEventListener('dragstart', e => e.preventDefault());
    let settle;
    quotes.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => { if (!grab) recentre(); }, 140); }, { passive: true });
    const start = () => jump(n + Math.floor(n / 2));   // the middle card of the middle set
    start();
    let w = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; start(); } });
    document.fonts && document.fonts.ready.then(start);
  }

  // "The connections": draw the green line under "connections" when the title scrolls into view
  const connTitle = document.querySelector('.connections__title');
  if (connTitle) {
    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { connTitle.classList.add('is-in'); cio.disconnect(); }
    }), { threshold: 0.6 });
    cio.observe(connTitle);
  }
})();
