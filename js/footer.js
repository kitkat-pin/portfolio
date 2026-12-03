/* Shared footer for every project page.
   Edit the text and links here once and every page updates.
   Each page just has:  <footer class="site-footer" data-current="waitrose.html"></footer>
   (data-current = this page, so it isn't listed under "More selected work").
   The landing page uses <footer class="site-footer site-footer--simple" data-more="off" data-top="off">
   to leave out "More selected work". "Back to top" only shows with data-top="on" (no page uses it now). */
(() => {
  const FOOTER = {
    moreTitle: 'More selected work',
    headline: ['Got a product that', 'makes people sigh?'],   // two lines; the squiggle sits under "sigh"
    buttons: [
      { label: 'Let’s talk →',  href: 'mailto:ola.catia.santos@gmail.com', primary: true },
      { label: 'LinkedIn ↗',    href: 'https://www.linkedin.com/in/pinxai/', external: true },
      { label: 'Download CV',   href: 'assets/CATSantosCV.pdf', download: 'CATSantosCV.pdf' },
    ],
    backToTop: 'Back to top ↑',
    // bottom bar, right side (Figma 186:7034): "Jean" and "Van Damme" are struck through
    credit: '<b>Designed by me</b>, built with my BFF ♥ <s>Jean</s> Claude <s>Van Damme</s>',
  };

  const footer = document.querySelector('.site-footer');
  if (!footer) return;
  const current = footer.dataset.current;
  const showMore = footer.dataset.more !== 'off';
  const showTop = footer.dataset.top === 'on';   // "Back to top" is off everywhere; add data-top="on" to a footer to bring it back
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const more = (window.CASE_STUDIES || []).filter(p => p.link !== current).slice(0, 3);

  footer.innerHTML = `
    <div class="site-footer__inner">
      ${showMore ? `<section class="footer-more" aria-label="${esc(FOOTER.moreTitle)}">
        <h2 class="footer-more__title" data-reveal>${esc(FOOTER.moreTitle)}</h2>
        <div class="footer-more__grid">
          ${more.map((p, i) => `
            <a class="footer-card" href="${esc(p.link)}" data-reveal style="--d:${(i * 0.1).toFixed(1)}s">
              <span class="footer-card__img"><img src="${esc(p.thumb)}" alt="" loading="lazy"></span>
              <span class="footer-card__client">${esc(p.client)}</span>
              <span class="footer-card__title">${esc(p.title).replace(/\n/g, '<br>')}</span>
            </a>`).join('')}
        </div>
      </section>` : ''}

      <section class="footer-contact" aria-label="Contact">
        <p class="footer-contact__headline" data-reveal>
          <img class="squiggle squiggle--footer" src="assets/squiggle-footer.svg" alt="" aria-hidden="true">
          ${FOOTER.headline.map(esc).join('<br>')}
        </p>
        <div class="footer-contact__buttons" data-reveal style="--d:.1s">
          ${FOOTER.buttons.map(b => `<a class="pill${b.primary ? ' pill--primary' : ''}" href="${esc(b.href)}"${b.external ? ' target="_blank" rel="noopener"' : ''}${b.download ? ` download="${esc(b.download)}"` : ''}>${esc(b.label)}</a>`).join('')}
        </div>
      </section>

      <div class="footer-bar">
        <a href="index.html" aria-label="CAT — home"><img class="footer-bar__logo" src="assets/logo-footer.svg" alt=""></a>
        <div class="footer-bar__end">
          <p class="footer-bar__credit">${FOOTER.credit}</p>
          ${showTop ? `<a class="footer-bar__top" href="#">${esc(FOOTER.backToTop)}</a>` : ''}
        </div>
      </div>
    </div>`;

  footer.querySelector('.footer-bar__top')?.addEventListener('click', e => {
    e.preventDefault();
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
})();
