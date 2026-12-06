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

// Peek: hovering a row with data-shows puts its screenshot beside the column.
// A bare name is a Work screenshot with a -dark twin; a filename is used as is.
const groups = document.querySelector('.groups');
const peek = document.createElement('div');
peek.className = 'peek';
peek.innerHTML = '<div class="stage"><img alt="" /></div>';
groups.append(peek);
const shot = peek.querySelector('img');
const dark = matchMedia('(prefers-color-scheme: dark)');

function srcFor(name) {
    if (name.includes('.')) return `/${name}`;
    return dark.matches ? `/${name}-dark.png` : `/${name}.png`;
}

let shown = null;
function show(a) {
    shown?.removeAttribute('data-shown');
    shown = a;
    if (!a) {
        peek.removeAttribute('data-on');
        return;
    }
    a.setAttribute('data-shown', '');
    shot.src = srcFor(a.dataset.shows);
    peek.setAttribute('data-on', '');
}

for (const a of document.querySelectorAll('a[data-shows]')) {
    a.addEventListener('pointerenter', () => show(a));
    a.addEventListener('focus', () => show(a));
    a.addEventListener('blur', () => show(null));
}
// stays up while moving between rows, goes when the pointer leaves the lists
groups.addEventListener('pointerleave', () => show(null));
for (const a of document.querySelectorAll('.line > a:not([data-shows])')) {
    a.addEventListener('pointerenter', () => show(null));
}
