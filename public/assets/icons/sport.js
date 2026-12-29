/**
 * Domma Sport Icons
 * Sports, fitness, and pub games
 */

const line = (path) => ({
    viewBox: '0 0 24 24',
    path,
    stroke: 'currentColor',
    fill: 'none',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round'
});

const circle = (x, y, r) =>
    `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** @type {Record<string, import('../../../src/icons.js').IconDefinition>} */
export const sport = {
    // Ball Sports
    'football': {
        viewBox: '0 0 24 24',
        path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6l4 4-4 4-4-4zM6 12l4-4v8zM18 12l-4 4V8z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'soccer': {
        viewBox: '0 0 24 24',
        path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8l2.5 2-1 3h-3l-1-3zM12 2v3M22 12h-3M12 22v-3M2 12h3M4.93 4.93l2.12 2.12M19.07 4.93l-2.12 2.12M4.93 19.07l2.12-2.12M19.07 19.07l-2.12-2.12',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'basketball': {
        viewBox: '0 0 24 24',
        path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2.05 11h19.9M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'tennis': {
        viewBox: '0 0 24 24',
        path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM3.5 8.5c4-1 8 0 12 4M3.5 15.5c4 1 8 0 12-4',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'baseball': {
        viewBox: '0 0 24 24',
        path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM5 5c1.5 2 2.5 4 2.5 7s-1 5-2.5 7M19 5c-1.5 2-2.5 4-2.5 7s1 5 2.5 7',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'volleyball': {
        viewBox: '0 0 24 24',
        path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 2v10M12 12l8.66 5M12 12l-8.66 5',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'golf': {
        viewBox: '0 0 24 24',
        path: 'M12 18v4M8 22h8M12 2v16M12 6l6-2-6 8',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'bowling': {
        viewBox: '0 0 24 24',
        path: 'M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 6V2M10 9h.01M14 9h.01M12 12h.01',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'rugby': {
        viewBox: '0 0 24 24',
        path: 'M5 5c8-2 16 6 14 14C11 21 3 13 5 5zM9 9l6 6M11 9l-1 1M13 11l-1 1M15 13l-1 1',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'cricket': {
        viewBox: '0 0 24 24',
        path: 'M14 2l8 8-9 9-3-3 9-9M13 3l-9 9M7 17a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'hockey': {
        viewBox: '0 0 24 24',
        path: 'M7 2v11c0 3 2 5 5 5h3a3 3 0 0 0 0-6M19 18.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'table-tennis': {
        viewBox: '0 0 24 24',
        path: 'M14.5 3.5a7 7 0 0 0-9.9 9.9l-2.3 4.3a1 1 0 0 0 1.3 1.3l4.3-2.3a7 7 0 0 0 6.6-13.2zM17 15.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    // Football / World Cup
    'world-cup': {
        viewBox: '0 0 24 24',
        path: 'M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM7 7h10M12 2v10M9 3.2c-1.4 2-1.4 5.6 0 7.6M15 3.2c1.4 2 1.4 5.6 0 7.6M10 12l-1 4h6l-1-4M8 16h8M11 16v4M13 16v4M8 20h8',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'jersey': {
        viewBox: '0 0 24 24',
        path: 'M9 3L4 6l2.5 3.5L9 8M15 3l5 3-2.5 3.5L15 8M9 3a3 3 0 0 0 6 0M9 8v13h6V8',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'football-boot': {
        viewBox: '0 0 24 24',
        path: 'M3 7v5a3 3 0 0 0 3 3h11a4 4 0 0 0 1-7.9L9 7c-1-1-2.2-2-4-2H3zM5 18h2M9 18h2M13 18h2M17 18h2',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'goal': {
        viewBox: '0 0 24 24',
        path: 'M2 5h20v11H2zM2 5l3 3v8M22 5l-3 3v8M5 8h14v8M2 11h20M9 8v8M15 8v8',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'corner-flag': {
        viewBox: '0 0 24 24',
        path: 'M6 2v20M6 3h12l-3.5 4L18 11H6M3 22h6',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'referee-card': {
        viewBox: '0 0 24 24',
        path: 'M8.5 2.5l9 3a2 2 0 0 1 1.3 2.5l-4.6 13a2 2 0 0 1-2.5 1.3l-9-3a2 2 0 0 1-1.3-2.5l4.6-13a2 2 0 0 1 2.5-1.3z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'stadium': {
        viewBox: '0 0 24 24',
        path: 'M2 8c0-2.2 4.5-4 10-4s10 1.8 10 4-4.5 4-10 4-10-1.8-10-4zM2 8v6c0 2.2 4.5 4 10 4s10-1.8 10-4V8M8 12.5V18M16 12.5V18',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'scoreboard': {
        viewBox: '0 0 24 24',
        path: 'M3 4h18v12H3zM3 16l3 4M21 16l-3 4M12 6v8M6 8h3v6H6zM15 8h3v6h-3z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    // Fitness
    'dumbbell': {
        viewBox: '0 0 24 24',
        path: 'M6.5 6.5h11M17.5 4v5M6.5 4v5M17.5 15v5M6.5 15v5M4 6v3a1 1 0 0 0 1 1h1.5M4 18v-3a1 1 0 0 1 1-1h1.5M20 6v3a1 1 0 0 1-1 1h-1.5M20 18v-3a1 1 0 0 0-1-1h-1.5M6.5 17.5h11',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'barbell': {
        viewBox: '0 0 24 24',
        path: 'M4 12h16M6 8v8M10 6v12M14 6v12M18 8v8',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'kettlebell': {
        viewBox: '0 0 24 24',
        path: 'M12 6a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 22H7a5 5 0 0 1-1-9.9V10a6 6 0 0 1 12 0v2.1a5 5 0 0 1-1 9.9z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'running': {
        viewBox: '0 0 24 24',
        path: 'M13 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 22l3-9 3 3v6M10 6l5 3 4-1M4 13l5 3',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'swimming': {
        viewBox: '0 0 24 24',
        path: 'M2 20c.9 0 1.6-.4 2.2-.9.8-.7 1.9-.7 2.7 0 1.1 1 2.8 1 3.9 0 .8-.7 1.9-.7 2.7 0 1.1 1 2.8 1 3.9 0 .8-.7 1.9-.7 2.7 0 .6.5 1.3.9 2.2.9M8 16l-2-4 4-2 6 4 4-3M15 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'cycling': {
        viewBox: '0 0 24 24',
        path: 'M5 18a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 18a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 14l4-4 3 3 4-4M12 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'yoga': {
        viewBox: '0 0 24 24',
        path: 'M12 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM4 17l4-4-2-4 6-3 6 3-2 4 4 4M8 22l4-5 4 5',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    // Awards
    'trophy': {
        viewBox: '0 0 24 24',
        path: 'M6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2M6 3v6a6 6 0 0 0 12 0V3M12 15v4M8 22h8M8 19h8',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'medal': {
        viewBox: '0 0 24 24',
        path: 'M12 15a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8 3l4 6 4-6M8 3h8M12 9v6M9 19.5l3 1.5 3-1.5',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'award': {
        viewBox: '0 0 24 24',
        path: 'M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM8.21 13.89L7 23l5-3 5 3-1.21-9.12',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'crown': {
        viewBox: '0 0 24 24',
        path: 'M2 17l3-10 5 6 2-8 2 8 5-6 3 10H2zM4 21h16',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'podium': {
        viewBox: '0 0 24 24',
        path: 'M5 10h4v12H5zM10 6h4v16h-4zM15 14h4v8h-4zM12 2v4M10 4h4',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    // Equipment
    'stopwatch': {
        viewBox: '0 0 24 24',
        path: 'M12 5a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 9v5l3 3M10 2h4M21 6l-2-2',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'whistle': {
        viewBox: '0 0 24 24',
        path: 'M5 16a4 4 0 1 0 8 0 4 4 0 0 0-8 0zM2 12l7-4h8l3 4-3 4M18 8l4-4',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'target': {
        viewBox: '0 0 24 24',
        path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'boxing-glove': {
        viewBox: '0 0 24 24',
        path: 'M5 8c0-3 2-5 5-5h4c3 0 5 2 5 5v5c0 4-3 7-7 7s-7-3-7-7V8zM9 5v4M12 20v2M9 12h6',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'racket': {
        viewBox: '0 0 24 24',
        path: 'M12 2a6 6 0 0 0-6 6v4a6 6 0 0 0 12 0V8a6 6 0 0 0-6-6zM12 18v4M8 8h8M8 12h8',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'skate': {
        viewBox: '0 0 24 24',
        path: 'M4 16V6a2 2 0 0 1 2-2h8l4 4v8M2 16h18v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2zM6 20v2M16 20v2M10 10h4',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'ski': {
        viewBox: '0 0 24 24',
        path: 'M5 16l14-6M3 21l18-8M12 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 8l-4 8M14 10l2 4',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'surfboard': {
        viewBox: '0 0 24 24',
        path: 'M21 3L3 21M17 3c3 3 4 8 1 15L3 21c7-3 12-2 15 1M12 12l-4 4',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    // Outdoor
    'mountain': {
        viewBox: '0 0 24 24',
        path: 'M8 21l4-10 3 6 2-4 4 8H3l5-10 4 10z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'tent': {
        viewBox: '0 0 24 24',
        path: 'M12 2L2 20h20L12 2zM12 2v18M7 14l5-6 5 6',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'compass': {
        viewBox: '0 0 24 24',
        path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36z',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },
    'fishing': {
        viewBox: '0 0 24 24',
        path: 'M18 2l-3 3v3l-4 4-5-2-4 4v5h5l4-4-2-5 4-4h3l3-3M12 22c-2 0-3-1-3-3M9 19c-2 0-3-1-3-3',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    },

    // Cue sports and darts
    'pool': line(circle(12, 12, 10) + circle(12, 9.5, 2.2) + circle(12, 14.5, 2.8)),
    'pool-cue': line('M2 19L18 5 5 22z M6 16l2 2 M18 5l3-3' + circle(17, 17, 4)),
    'pool-table': line('M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2z M3 6l2 2 M21 6l-2 2 M3 18l2-2 M21 18l-2-2 M12 5v2 M12 19v-2 M7 12h.1 M15 12h.1'),
    'snooker': line('M12 2L2 20h20z M12 10h.1 M10 13.5h.1 M14 13.5h.1 M8 17h.1 M12 17h.1 M16 17h.1'),
    'billiards': line(circle(12, 7, 4.5) + circle(7, 16, 4.5) + circle(17, 16, 4.5) + 'M6 15h.1 M11 6h.1 M16 15h.1'),
    'darts': line('M19.8 11A9 9 0 1 1 13 4.2 M15.9 12A5 5 0 1 1 12 8.1 M11 13l6-6V4l4-3v4h2l-3 3h-4'),
    'dart': line('M2 22l4-4 M5 16l7-6 2 2-6 7z M13 11l4-4 M16 8V5l4-3v3h2l-3 4h-4'),
    'dartboard': line(circle(12, 12, 10) + circle(12, 12, 6) + 'M12 12h.1 M12 2v4 M12 18v4 M2 12h4 M18 12h4 M5 5l3 3 M16 16l3 3 M5 19l3-3 M16 8l3-3'),

    // Pub and tabletop games
    'dominoes': line('M7 2h10v20H7z M7 12h10 M10 5h.1 M14 9h.1 M10 15h.1 M12 17h.1 M14 19h.1'),
    'dice': line('M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3z M8 8h.1 M16 8h.1 M12 12h.1 M8 16h.1 M16 16h.1'),
    'playing-cards': line('M9 5h12v17H9z M6 19L2 5l10-3 M15 10l3 3.5-3 3.5-3-3.5z'),
    'poker-chip': line(circle(12, 12, 10) + circle(12, 12, 6) + 'M10 2v4 M14 2v4 M10 18v4 M14 18v4 M2 10h4 M2 14h4 M18 10h4 M18 14h4'),
    'skittles': line('M5 22q-3-4 0-10 1-2 0-6a2.5 2.5 0 1 1 5 0q-1 4 0 6 3 6 0 10z M6 9h3 M15 13q2-4 1-7a2.5 2.5 0 1 1 5 0q-1 3 0 6 2 5 0 10h-6 M17 9h3'),
    'table-football': line('M2 6h4 M10 6h12 M2 15h12 M18 15h4 M6 3h4v6l-2 3-2-3z M14 12h4v6l-2 3-2-3z' + circle(6, 19, 2)),
    'shuffleboard': line('M3 14q9 5 18 0v4q-9 6-18 0z M3 14q0-3 9-3t9 3 M7 7h10 M10 3h4'),
    'pub-quiz': line('M3 3h18v14H9l-6 5z M9 8a3 2.5 0 1 1 4 2.4q-1 .4-1 1.1 M12 14h.1'),
    'chess': line('M12 2v6 M9 5h6 M7 17L4 9q4-3 8 1 4-4 8-1l-3 8z M7 17l-2 4h14l-2-4'),
    'cribbage': line('M3 8h18v13H3z M7 3v9 M13 5v7 M17 12h.1 M7 17h.1 M12 17h.1 M17 17h.1'),

    // Court, field and outdoor sports
    'badminton': line('M6 13L9 2l13 13-11 3z M6 13l-2 2a3.54 3.54 0 0 0 5 5l2-2 M8 14l5-8 M10 16l8-5'),
    'squash': line('M3 21l6-6 M7 13C5 7 15-1 20 4s-3 15-9 13z M7 13l4 4' + circle(18, 20, 2)),
    'american-football': line('M3 21Q0 0 21 3q3 21-18 18z M9 15l6-6 M9 12l3 3 M12 9l3 3 M12 4l8 8 M4 12l8 8'),
    'ice-hockey': line('M21 2l-8 17q-1 2-3 2H2v-5h8l7-14z M6 16v5 M17 18h5v3h-5z'),
    'archery': line('M4 3q23 9 0 18l5-9z M3 12h19l-3-3 M22 12l-3 3'),
    'fencing': line('M3 21l5-5 M5 12q-1 8 7 7 M7 14L22 2 10 17'),
    'baseball-bat': line('M3 21l5-5 M2 20l2 2 M7 15L17 3a3 3 0 0 1 4 4L9 17z' + circle(18, 18, 3.5)),
    'cricket-wicket': line('M5 6v16 M12 6v16 M19 6v16 M4 2h6 M14 2h6'),
    'basketball-hoop': line('M2 13V3h20v10 M8 9V7h8v2 M4 12h16 M6 12l2 10h8l2-10 M7 17h10 M10 12l4 10 M14 12l-4 10'),
    'golf-ball': line(circle(12, 9, 7) + 'M9 10h.1 M12 12h.1 M15 10h.1 M8 17l4 2 4-2 M12 19v3'),
    'kayaking': line('M2 12Q12 2 22 12 12 22 2 12z M5 3l14 18 M3 2l3 1 2 3-3-1z M21 22l-3-1-2-3 3 1z'),
    'sailing': line('M2 16h20l-4 5H6z M11 13V2L3 13z M15 6v7h5z'),
    'skateboard': line('M2 8q1 4 5 4h10q4 0 5-4' + circle(7, 17, 2) + circle(17, 17, 2)),
    'finish-flag': line('M4 22V3h16v10H4 M4 8h16 M9 3v10 M15 3v10')
};
