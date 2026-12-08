// Generic, made-up app icons for the Popfold demos (landing page and overview video).
// They stand in for "your apps" without showing anyone's real logos.
(function () {
  const glyphs = {
    code: '<path d="M25 22l-9 10 9 10M39 22l9 10-9 10M35 18l-6 28" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    mail: '<rect x="14" y="19" width="36" height="26" rx="5" fill="#fff"/><path d="M16 22l16 12 16-12" stroke="currentColor" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    notes: '<rect x="17" y="13" width="30" height="38" rx="5" fill="#fff"/><path d="M23 24h18M23 31h18M23 38h11" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>',
    calendar: '<rect x="14" y="16" width="36" height="34" rx="6" fill="#fff"/><path d="M14 22a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v5H14z" fill="currentColor" opacity=".35"/><text x="32" y="45" font-family="Fredoka, sans-serif" font-weight="700" font-size="17" text-anchor="middle" fill="currentColor">27</text>',
    files: '<path d="M13 22a4 4 0 0 1 4-4h9l4 5h17a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z" fill="#fff"/>',
    terminal: '<path d="M18 23l9 8-9 8" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M31 42h15" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>',
    game: '<path d="M20 22h24a10 10 0 0 1 9.6 12.8l-2 7a5 5 0 0 1-8.6 1.8L39 39H25l-4 4.6a5 5 0 0 1-8.6-1.8l-2-7A10 10 0 0 1 20 22z" fill="#fff"/><path d="M22 28v8M18 32h8" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="41" cy="29.5" r="2.6" fill="currentColor"/><circle cx="45.5" cy="34" r="2.6" fill="currentColor"/>',
    rocket: '<path d="M32 12c8 6 11 15 9 25H23c-2-10 1-19 9-25z" fill="#fff"/><circle cx="32" cy="26" r="4" fill="currentColor"/><path d="M23 33l-6 8 7-1M41 33l6 8-7-1" fill="#fff"/><path d="M28 42c0 5 2 8 4 10 2-2 4-5 4-10z" fill="#FFE27A"/>',
    dice: '<rect x="15" y="15" width="34" height="34" rx="9" fill="#fff"/><circle cx="24" cy="24" r="3.3" fill="currentColor"/><circle cx="32" cy="32" r="3.3" fill="currentColor"/><circle cx="40" cy="40" r="3.3" fill="currentColor"/><circle cx="40" cy="24" r="3.3" fill="currentColor"/><circle cx="24" cy="40" r="3.3" fill="currentColor"/>',
    star: '<path d="M32 13l5.6 11.6 12.7 1.7-9.3 8.8 2.3 12.6L32 41.6l-11.3 6.1 2.3-12.6-9.3-8.8 12.7-1.7z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>',
    cards: '<rect x="13" y="19" width="22" height="30" rx="4" fill="#fff" opacity=".75" transform="rotate(-12 24 34)"/><rect x="29" y="15" width="22" height="30" rx="4" fill="#fff" transform="rotate(10 40 30)"/><path d="M40 25c-3-4-8 0-4 4l4 4 4-4c4-4-1-8-4-4z" fill="currentColor" transform="rotate(10 40 30)"/>',
    puzzle: '<path d="M16 24h8a5 5 0 1 1 10 0h8v8a5 5 0 1 1 0 10v8H16V40a5 5 0 1 0 0-10z" fill="#fff"/>',
    paint: '<path d="M41 13l10 10-17 17-10-10z" fill="#fff"/><path d="M22 33l9 9c-2 7-9 9-17 8 3-3 2-6 3-10 1-4 3-6 5-7z" fill="#fff" opacity=".9"/>',
    photos: '<rect x="13" y="16" width="38" height="32" rx="6" fill="#fff"/><path d="M17 44l10-12 7 8 5-5 8 9z" fill="currentColor"/><circle cx="41" cy="25" r="4" fill="#FFE27A"/>',
    music: '<path d="M27 18l19-5v26" stroke="#fff" stroke-width="4.5" fill="none" stroke-linejoin="round"/><path d="M27 18v25" stroke="#fff" stroke-width="4.5"/><ellipse cx="21.5" cy="44" rx="7" ry="5.5" fill="#fff"/><ellipse cx="40.5" cy="40" rx="7" ry="5.5" fill="#fff"/>',
    video: '<rect x="12" y="19" width="28" height="26" rx="6" fill="#fff"/><path d="M42 28l10-6v20l-10-6z" fill="#fff"/>',
    chat: '<path d="M14 21a7 7 0 0 1 7-7h22a7 7 0 0 1 7 7v13a7 7 0 0 1-7 7H28l-9 8v-8a7 7 0 0 1-5-7z" fill="#fff"/><circle cx="24" cy="28" r="2.8" fill="currentColor"/><circle cx="32" cy="28" r="2.8" fill="currentColor"/><circle cx="40" cy="28" r="2.8" fill="currentColor"/>',
    globe: '<circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-width="4"/><path d="M14 32h36M32 14c-6 5-8 12-8 18s2 13 8 18c6-5 8-12 8-18s-2-13-8-18z" fill="none" stroke="#fff" stroke-width="3.5"/>',
    cart: '<path d="M12 16h6l5 22h22l5-15H21" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="26" cy="46" r="3.6" fill="#fff"/><circle cx="42" cy="46" r="3.6" fill="#fff"/>',
    weather: '<circle cx="26" cy="26" r="9" fill="#FFE27A"/><path d="M22 47h22a8 8 0 0 0 0-16 11 11 0 0 0-21-1 8.5 8.5 0 0 0-1 17z" fill="#fff"/>',
  };

  // name → [label, glyph, color top, color bottom]
  const apps = {
    code:     ['Code',      'code',     '#8B6CF0', '#5B3FD0'],
    mail:     ['Mail',      'mail',     '#5BB8FF', '#2E86E8'],
    notes:    ['Notes',     'notes',    '#FFD45C', '#F5A623'],
    calendar: ['Calendar',  'calendar', '#FF8A8A', '#EE5465'],
    files:    ['Files',     'files',    '#FFC24D', '#F59A1B'],
    terminal: ['Terminal',  'terminal', '#4A3A6A', '#2B1B4A'],
    game:     ['Arcade',    'game',     '#FF7AB6', '#E8559A'],
    rocket:   ['Rocket',    'rocket',   '#6E7BFF', '#3F48D8'],
    dice:     ['Dice',      'dice',     '#7FE3C4', '#33B892'],
    star:     ['Starlight', 'star',     '#FFB35C', '#FF7A45'],
    cards:    ['Solitaire', 'cards',    '#5FD08A', '#24A35E'],
    puzzle:   ['Puzzle',    'puzzle',   '#B79CFF', '#8C6AF0'],
    paint:    ['Paint',     'paint',    '#FF9A7A', '#F2615F'],
    photos:   ['Photos',    'photos',   '#7FE3C4', '#3BBFA0'],
    music:    ['Music',     'music',    '#FF7AB6', '#D4458A'],
    video:    ['Video',     'video',    '#FF6B6B', '#D93D5E'],
    chat:     ['Chat',      'chat',     '#7FD1FF', '#3FA5EA'],
    globe:    ['Browser',   'globe',    '#5ED3D0', '#2A9FB5'],
    cart:     ['Shop',      'cart',     '#FFB35C', '#F2853A'],
    weather:  ['Weather',   'weather',  '#7FB2FF', '#4C7EEB'],
  };

  let n = 0;
  function icon(name) {
    const [, g, c1, c2] = apps[name];
    const id = 'pfg' + (n++);
    return '<svg viewBox="0 0 64 64" aria-hidden="true" style="color:' + c2 + '">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>' +
      '<rect x="2" y="2" width="60" height="60" rx="16" fill="url(#' + id + ')"/>' +
      '<rect x="2" y="2" width="60" height="30" rx="16" fill="#fff" opacity=".12"/>' +
      glyphs[g] + '</svg>';
  }

  window.PopIcons = { icon, label: name => apps[name][0], names: Object.keys(apps) };
})();
