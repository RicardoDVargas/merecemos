// Ilustrações em pixel art (SVG gerado de grades). X = cor principal, o = cor secundária.
const ART = {
  skull: ['..XXXXXXXX..', '.XXXXXXXXXX.', 'XXXXXXXXXXXX', 'XX..XXXX..XX', 'XX..XXXX..XX', 'XXXXXXXXXXXX', 'XXXXX..XXXXX', '.XXXXXXXXXX.', '..XoXoXoXX..', '..XXXXXXXX..', '...X.X.X....'],
  heart: ['.XX...XX.', 'XoXX.XXXX', 'XoXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'],
  eye: ['...XXXXX...', '.XX.....XX.', 'X...ooo...X', 'X..ooXoo..X', 'X...ooo...X', '.XX.....XX.', '...XXXXX...'],
  flame: ['.....X.....', '....XX.....', '....XXX..X.', '...XXXX.XX.', '..XXXoXXXX.', '.XXXooXXXXX', '.XXooooXXXX', 'XXXooooooXX', 'XXooooooooX', 'XXooooooooX', '.XXooooooX.', '..XXXXXXXX.'],
  joystick: ['....XX....', '...XXXX...', '...XXXX...', '....XX....', '....oo....', '....oo....', '.XXXXXXXX.', 'XXooXXXXXX', 'XXXXXXXXXX'],
};
const PALETTE = {
  NAO_MERECEM: { art: 'skull', X: '#ff2e55', o: '#2a0010' },
  CAOS_DOMESTICO: { art: 'flame', X: '#ff5a1f', o: '#ffd23f' },
  LIBERADOS: { art: 'heart', X: '#3dff8f', o: '#eafff3' },
  OBSERVACAO: { art: 'eye', X: '#ffe14d', o: '#a259ff' },
  idle: { art: 'joystick', X: '#a259ff', o: '#ff2e55' },
};

export function pixelSvg(kind) {
  const p = PALETTE[kind] || PALETTE.idle;
  const grid = ART[p.art];
  const w = Math.max(...grid.map((r) => r.length));
  const size = Math.max(w, grid.length);
  const ox = (size - w) / 2;
  const oy = (size - grid.length) / 2;
  let rects = '';
  grid.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === 'X' || c === 'o') rects += `<rect x="${x + ox}" y="${y + oy}" width="1.02" height="1.02" fill="${p[c]}"/>`;
  }));
  return `<svg class="pixel" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="filter:drop-shadow(0 0 4px ${p.X}66)">${rects}</svg>`;
}
