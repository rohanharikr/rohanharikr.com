// The page follows the sun where the visitor is: morning, day, golden hour,
// dusk and night, changing in steps too small to see rather than flipping
// between light and dark. (No CSS transitions on the colours: they restart the
// page's own hover fades on every step and make dim text flicker.) Loaded as a plain blocking script in <head>, so the first
// paint is already in the right colours.
//
// Where: only what the browser itself knows. Its location if the visitor has
// already granted it to this site (never asked for), otherwise a city for its
// time zone, otherwise a guess from the UTC offset.
//
// To preview: ?time=19:40 starts the clock there, ?speed=720 runs it 720× fast
// (a day in two minutes), ?lat=…&lon=… moves you.
(() => {
    const root = document.documentElement;
    const params = new URLSearchParams(location.search);

    // ---- where ---------------------------------------------------------------

    const CITIES = {
        'Europe/Lisbon': [38.7, -9.1], 'Europe/London': [51.5, -0.1], 'Europe/Dublin': [53.3, -6.3],
        'Europe/Madrid': [40.4, -3.7], 'Europe/Paris': [48.9, 2.4], 'Europe/Brussels': [50.8, 4.4],
        'Europe/Amsterdam': [52.4, 4.9], 'Europe/Berlin': [52.5, 13.4], 'Europe/Zurich': [47.4, 8.5],
        'Europe/Rome': [41.9, 12.5], 'Europe/Vienna': [48.2, 16.4], 'Europe/Prague': [50.1, 14.4],
        'Europe/Warsaw': [52.2, 21], 'Europe/Stockholm': [59.3, 18.1], 'Europe/Oslo': [59.9, 10.8],
        'Europe/Copenhagen': [55.7, 12.6], 'Europe/Helsinki': [60.2, 24.9], 'Europe/Athens': [38, 23.7],
        'Europe/Istanbul': [41, 29], 'Europe/Moscow': [55.8, 37.6], 'Europe/Kyiv': [50.5, 30.5],
        'Europe/Kiev': [50.5, 30.5], 'Europe/Bucharest': [44.4, 26.1],
        'Asia/Kolkata': [20.6, 78.9], 'Asia/Calcutta': [20.6, 78.9], 'Asia/Dubai': [25.3, 55.3],
        'Asia/Karachi': [24.9, 67], 'Asia/Dhaka': [23.8, 90.4], 'Asia/Bangkok': [13.8, 100.5],
        'Asia/Singapore': [1.3, 103.8], 'Asia/Jakarta': [-6.2, 106.8], 'Asia/Shanghai': [31.2, 121.5],
        'Asia/Hong_Kong': [22.3, 114.2], 'Asia/Taipei': [25, 121.5], 'Asia/Seoul': [37.6, 127],
        'Asia/Tokyo': [35.7, 139.7], 'Asia/Manila': [14.6, 121], 'Asia/Kuala_Lumpur': [3.1, 101.7],
        'Asia/Ho_Chi_Minh': [10.8, 106.7], 'Asia/Jerusalem': [31.8, 35.2], 'Asia/Riyadh': [24.7, 46.7],
        'Asia/Tehran': [35.7, 51.4],
        'America/New_York': [40.7, -74], 'America/Toronto': [43.7, -79.4], 'America/Chicago': [41.9, -87.6],
        'America/Denver': [39.7, -105], 'America/Phoenix': [33.4, -112], 'America/Los_Angeles': [34, -118.2],
        'America/Vancouver': [49.3, -123.1], 'America/Anchorage': [61.2, -149.9], 'America/Halifax': [44.6, -63.6],
        'America/Mexico_City': [19.4, -99.1], 'America/Bogota': [4.7, -74.1], 'America/Lima': [-12, -77],
        'America/Santiago': [-33.4, -70.7], 'America/Sao_Paulo': [-23.5, -46.6],
        'America/Argentina/Buenos_Aires': [-34.6, -58.4], 'America/Buenos_Aires': [-34.6, -58.4],
        'Pacific/Honolulu': [21.3, -157.9], 'Pacific/Auckland': [-36.8, 174.8],
        'Australia/Sydney': [-33.9, 151.2], 'Australia/Melbourne': [-37.8, 145], 'Australia/Brisbane': [-27.5, 153],
        'Australia/Perth': [-32, 115.9], 'Australia/Adelaide': [-34.9, 138.6],
        'Africa/Lagos': [6.5, 3.4], 'Africa/Cairo': [30, 31.2], 'Africa/Johannesburg': [-26.2, 28],
        'Africa/Nairobi': [-1.3, 36.8], 'Africa/Casablanca': [33.6, -7.6], 'Atlantic/Reykjavik': [64.1, -21.9],
    };

    const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';

    function guessPlace() {
        if (CITIES[browserZone]) {
            const [lat, lon] = CITIES[browserZone];
            return { lat, lon, tz: browserZone, source: `time zone (${browserZone})` };
        }
        // standard time offset → longitude; summer time in January → south
        const y = new Date().getFullYear();
        const jan = new Date(y, 0, 1).getTimezoneOffset();
        const jul = new Date(y, 6, 1).getTimezoneOffset();
        const south = jan < jul || /^(Australia|Antarctica)\//.test(browserZone);
        return { lat: south ? -30 : 40, lon: (-Math.max(jan, jul) / 60) * 15, tz: browserZone || null, source: 'UTC offset (rough)' };
    }

    let place = guessPlace();
    if (params.has('lat') || params.has('lon')) {
        place = { ...place, source: 'URL' };
        if (params.has('lat')) place.lat = Number(params.get('lat'));
        if (params.has('lon')) place.lon = Number(params.get('lon'));
    }

    // ---- when ----------------------------------------------------------------

    let speed = Number(params.get('speed')) || 1;
    let base = Date.now();
    let anchor = Date.now();
    const now = () => new Date(base + (Date.now() - anchor) * speed);
    const setClock = ms => { base = ms; anchor = Date.now(); };
    const at = params.get('time')?.match(/^(\d{1,2}):(\d{2})$/);
    if (at) setClock(new Date().setHours(+at[1], +at[2], 0, 0));

    // ---- the sun (good to a fraction of a degree) ------------------------------

    function sun(date, lat = place.lat, lon = place.lon) {
        const rad = Math.PI / 180;
        const d = date / 86400000 - 10957.5; // days from J2000
        const g = (357.529 + 0.98560028 * d) * rad;
        const q = 280.459 + 0.98564736 * d;
        const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
        const e = (23.439 - 0.00000036 * d) * rad;
        const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
        const dec = Math.asin(Math.sin(e) * Math.sin(L));
        const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
        let H = (gmst * 15 + lon) * rad - ra;
        H = Math.atan2(Math.sin(H), Math.cos(H)); // −π…π, negative before noon
        const phi = lat * rad;
        const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
        const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(H));
        return { alt: alt / rad, az: ((az / rad) + 360) % 360, morning: H < 0 };
    }

    // ---- colours by the sun's height --------------------------------------------
    // [elevation°, paper, glow, glow strength]. Morning runs rosier and cooler,
    // evening warmer; both meet at full day and full night. Light to dark is
    // kept to a couple of degrees (a few minutes) so mid-tones don't linger.

    const DAY = [[90, '#fdfdfc', '#ffefc4', 0.25], [25, '#fdfcf8', '#ffe2a0', 0.33]];
    const NIGHT = [[-10, '#181b2b', '#5566b0', 0.22], [-14, '#101219', '#3a4680', 0.11], [-90, '#0e0f12', '#0e0f12', 0]];
    const EVENING = [...DAY,
        [10, '#fcf5e8', '#ffc46e', 0.5], [3, '#f8e9d8', '#ff9a4c', 0.6], [-1, '#f1d8c9', '#ff7f50', 0.6], [-2.2, '#ebcdbf', '#ff7a52', 0.55],
        [-4.2, '#3a2f48', '#e0705c', 0.4], [-6, '#2d2a40', '#d86a5c', 0.33], ...NIGHT];
    const MORNING = [...DAY,
        [10, '#fbf7ef', '#ffd29e', 0.44], [3, '#f6ebe5', '#ffa88f', 0.54], [-1, '#ede0e2', '#f4949c', 0.55], [-2.2, '#e6d6da', '#f08f9c', 0.5],
        [-4.2, '#35314c', '#c283a6', 0.36], [-6, '#2a2d45', '#b97f9e', 0.31], ...NIGHT];

    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
    const css = (c, a = 1) => `rgba(${c.map(Math.round).join(', ')}, ${+a.toFixed(3)})`;

    function along(stops, alt) {
        for (let i = 0; i < stops.length - 1; i++) {
            const [e0, p0, g0, s0] = stops[i];
            const [e1, p1, g1, s1] = stops[i + 1];
            if (alt <= e0 && alt >= e1) {
                let t = (e0 - alt) / (e0 - e1);
                t = t * t * (3 - 2 * t); // ease between stops
                return { paper: mix(hex(p0), hex(p1), t), glow: mix(hex(g0), hex(g1), t), strength: s0 + (s1 - s0) * t };
            }
        }
        const last = stops.at(alt > 0 ? 0 : -1);
        return { paper: hex(last[1]), glow: hex(last[2]), strength: last[3] };
    }

    // contrast as WCAG measures it, to pick the ink that reads best on the paper
    const lum = c => {
        const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const INK_DARK = hex('#111111');
    const INK_LIGHT = hex('#ededeb');

    // ---- apply --------------------------------------------------------------------

    let dark = null;

    function paint() {
        const s = sun(now());
        const { paper, glow, strength } = along(s.morning ? MORNING : EVENING, s.alt);
        const isDark = contrast(paper, INK_LIGHT) > contrast(paper, INK_DARK);
        const ink = mix(isDark ? INK_LIGHT : INK_DARK, paper, 0.04);
        // east on the left facing the equator, so it flips south of it
        const side = Math.sin(((s.az - 180) * Math.PI) / 180) * (place.lat < 0 ? -1 : 1);

        const set = (k, v) => root.style.setProperty(k, v);
        set('--bg', css(paper));
        set('--ink', css(ink));
        set('--dim', css(mix(paper, ink, 0.56)));
        set('--rule', css(mix(paper, ink, 0.13)));
        set('--elbow', css(mix(paper, ink, 0.3)));
        set('--frame', css(mix(paper, ink, 0.07)));
        set('--focus', isDark ? '#5b95ff' : '#1668ff');
        set('--glow', css(glow, strength));
        set('--sun-x', `${(50 + side * 48).toFixed(1)}%`);
        // high sun shines from above; a low one from the side, lower down
        set('--sun-y', `${(20 - (Math.min(50, Math.max(-10, s.alt)) / 50) * 55).toFixed(1)}%`);
        root.style.colorScheme = isDark ? 'dark' : 'light';
        document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.content = css(paper); });

        if (isDark !== dark) {
            dark = isDark;
            root.dataset.daylight = isDark ? 'dark' : 'light';
            pictures();
        }
    }

    // screenshots switch to their dark versions once the page itself is dark
    function pictures() {
        document.querySelectorAll('source[media*="prefers-color-scheme"], source[data-dark]').forEach(src => {
            src.dataset.dark = '';
            src.media = dark ? 'all' : 'not all';
        });
    }

    let timer = 0;
    function schedule() {
        // real time: the sun moves about 0.02° in 5 s, far below what shows
        const step = speed > 1 ? 200 : 5000;
        clearInterval(timer);
        timer = setInterval(paint, step);
    }

    paint();
    root.classList.add('daylight');
    document.addEventListener('DOMContentLoaded', () => {
        pictures();
        const sky = document.createElement('div');
        sky.className = 'sky';
        sky.setAttribute('aria-hidden', 'true');
        document.body.prepend(sky);
    });
    schedule();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) paint(); });

    function usePosition(pos) {
        place = { lat: pos.coords.latitude, lon: pos.coords.longitude, tz: browserZone, source: 'browser location' };
        paint();
    }

    // a precise place, only if the visitor has already said yes to this site
    if (!params.has('lat') && !params.has('lon')) {
        navigator.permissions?.query({ name: 'geolocation' }).then(p => {
            if (p.state === 'granted') navigator.geolocation.getCurrentPosition(usePosition);
        }).catch(() => {});
    }
})();
