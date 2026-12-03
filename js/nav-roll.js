/* Top menu hover: wrap each menu link's text so css/nav-roll.css can slide it up and bring an
   identical copy in from below. */
document.querySelectorAll('.nav a').forEach(a => {
  const text = a.textContent.trim();
  if (!text || a.querySelector('.nav__roll')) return;
  a.textContent = '';
  const roll = document.createElement('span');
  roll.className = 'nav__roll';
  roll.dataset.text = text;
  const label = document.createElement('span');
  label.textContent = text;
  roll.appendChild(label);
  a.appendChild(roll);
  a.classList.add('has-roll');
  if (!a.hasAttribute('aria-label')) a.setAttribute('aria-label', text.charAt(0) + text.slice(1).toLowerCase());   // "Work", not spelled out
});

/* Selected menu item (lime underline stays on):
   - landing page: HOME at the top, WORK while the project list is on screen (and ABOUT while #about is, once it exists) */
(() => {
  const links = id => [...document.querySelectorAll(`.nav a[href$="#${id}"]`)];
  const setCurrent = (id, on, value) => links(id).forEach(a => on ? a.setAttribute('aria-current', value) : a.removeAttribute('aria-current'));

  // only the landing page has a selected item; inside a case study nothing is selected
  if (!document.querySelector('.projects#work')) return;

  // HOME while the top of the page (the header and hero) is on screen
  const top = document.getElementById('top');
  if (top) new IntersectionObserver(([e]) => setCurrent('top', e.isIntersecting, 'location'),
    { rootMargin: '-40% 0px -60% 0px' }).observe(top);

  ['work', 'about'].forEach(id => {
    const section = document.getElementById(id);
    if (!section) return;
    // "on screen" = the section crosses a line 40% down the viewport
    new IntersectionObserver(([e]) => setCurrent(id, e.isIntersecting, 'location'),
      { rootMargin: '-40% 0px -60% 0px' }).observe(section);
  });
})();
