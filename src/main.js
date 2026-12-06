// Lisbon's clock in the header, ticking on the minute
const clock = document.getElementById('clock');
const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Lisbon',
    hour: '2-digit',
    minute: '2-digit',
});

function tick() {
    const now = new Date();
    clock.textContent = fmt.format(now);
    clock.dateTime = now.toISOString();
    setTimeout(tick, 60_000 - (now.getTime() % 60_000));
}
tick();

// Entry order, top to bottom
document.querySelectorAll('[data-in]').forEach((el, i) => el.style.setProperty('--i', i));

// Drawers: a row button opens the drawer that follows it
let uid = 0;
for (const btn of document.querySelectorAll('button.line')) {
    const drawer = btn.nextElementSibling;
    if (!drawer?.classList.contains('drawer')) continue;

    drawer.id ||= `drawer-${uid++}`;
    btn.setAttribute('aria-controls', drawer.id);
    btn.setAttribute('aria-expanded', 'false');

    // stagger the drawer's contents as it opens
    [...drawer.firstElementChild.children].forEach((el, n) => el.style.setProperty('--n', n));

    btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        drawer.toggleAttribute('data-open', open);
    });
}

// Screenshots open full size in a new tab. Wrapped here rather than in the
// markup so every figure gets it; the href follows whichever source the
// <picture> chose, so dark mode opens the dark screenshot.
for (const fig of document.querySelectorAll('.drawer figure:not(:has(.play))')) {
    const img = fig.querySelector('img');
    const a = document.createElement('a');
    a.className = 'shot';
    a.href = img.getAttribute('src');
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', `Open ${img.alt} full size`);
    const sync = () => { if (img.currentSrc) a.href = img.currentSrc; };
    img.addEventListener('load', sync);
    a.addEventListener('pointerenter', sync);
    a.addEventListener('focus', sync);
    a.append(...fig.childNodes);
    fig.append(a);
}
