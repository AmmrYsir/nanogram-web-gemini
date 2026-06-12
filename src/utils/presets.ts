export interface PresetLevel {
  id: string;
  name: string;
  width: number;
  height: number;
  grid: number[][];
  colors?: string[][]; // Custom hex colors for cells when completed
  difficulty: 'easy' | 'medium' | 'hard';
}
export const PALETTE = [
  { name: 'Eraser', color: 'transparent', char: '0' },
  { name: 'Red', color: '#ff4d4d', char: '1' },
  { name: 'Yellow', color: '#ffcc00', char: '2' },
  { name: 'Green', color: '#2ecc71', char: '3' },
  { name: 'Blue', color: '#3498db', char: '4' },
  { name: 'Purple', color: '#9b59b6', char: '5' },
  { name: 'Orange', color: '#e67e22', char: '6' },
  { name: 'Black', color: '#1a1a1a', char: '7' },
  { name: 'White', color: '#ffffff', char: '8' }
];

export function decodeLevel(code: string) {
  try {
    const rawCode = atob(code);
    const size = parseInt(rawCode.substring(0, 2));
    const separatorIdx = rawCode.indexOf(';');
    if (isNaN(size) || separatorIdx === -1) return null;

    const base64Name = rawCode.substring(2, separatorIdx);
    const levelName = decodeURIComponent(atob(base64Name));

    const gridStr = rawCode.substring(separatorIdx + 1);
    if (gridStr.length !== size * size) return null;

    const grid: number[][] = Array.from({ length: size }, () => new Array(size).fill(0));
    const colors: string[][] = Array.from({ length: size }, () => new Array(size).fill(''));

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const char = gridStr[r * size + c];
        const val = char === '0' ? 0 : 1;
        grid[r][c] = val;
        
        if (val === 1) {
          const colorIdx = parseInt(char);
          const swatch = PALETTE[colorIdx];
          colors[r][c] = swatch ? swatch.color : '#1a1a1a';
        }
      }
    }

    return {
      name: levelName,
      width: size,
      height: size,
      grid,
      colors
    };
  } catch (e) {
    console.error('Decoding level failed', e);
    return null;
  }
}

const R = '#ff4d4d'; // Red
const Y = '#ffcc00'; // Yellow
const W = '#ffffff'; // White
const B = '#1a1a1a'; // Black/Dark Grey
const G = '#2ecc71'; // Green
const O = '#e67e22'; // Orange
const U = '#3498db'; // Blue
const P = '#9b59b6'; // Purple
const K = '#ff7675'; // Pink
const N = '#8b5a2b'; // Brown
const _ = '';        // Transparent / empty

export const PRESET_LEVELS: PresetLevel[] = [
  // ================= 5x5 LEVELS =================
  {
    id: 'smile',
    name: 'Happy Face',
    width: 5,
    height: 5,
    difficulty: 'easy',
    grid: [
      [0, 1, 0, 1, 0],
      [0, 0, 0, 0, 0],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 0, 0, 0]
    ],
    colors: [
      [_, Y, _, Y, _],
      [_, _, _, _, _],
      [Y, _, _, _, Y],
      [_, Y, Y, Y, _],
      [_, _, _, _, _]
    ]
  },
  {
    id: 'heart',
    name: 'Sweet Heart',
    width: 5,
    height: 5,
    difficulty: 'easy',
    grid: [
      [0, 1, 0, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0]
    ],
    colors: [
      [_, R, _, R, _],
      [R, R, R, R, R],
      [R, R, R, R, R],
      [_, R, R, R, _],
      [_, _, R, _, _]
    ]
  },
  {
    id: 'flower',
    name: 'Tulip Bloom',
    width: 5,
    height: 5,
    difficulty: 'medium',
    grid: [
      [1, 0, 1, 0, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
      [0, 1, 1, 0, 0]
    ],
    colors: [
      [K, _, K, _, K],
      [K, K, K, K, K],
      [_, K, K, K, _],
      [_, _, G, _, _],
      [_, G, G, _, _]
    ]
  },
  {
    id: 'duck',
    name: 'Little Duck',
    width: 5,
    height: 5,
    difficulty: 'medium',
    grid: [
      [0, 1, 1, 1, 0],
      [0, 1, 1, 0, 0],
      [1, 1, 1, 1, 0],
      [0, 1, 1, 1, 1],
      [0, 0, 1, 1, 0]
    ],
    colors: [
      [_, Y, Y, Y, _],
      [_, B, Y, _, _],
      [Y, Y, Y, Y, _],
      [_, Y, Y, Y, O],
      [_, _, Y, Y, _]
    ]
  },

  // ================= 10x10 LEVELS =================
  {
    id: 'invader',
    name: 'Space Invader',
    width: 10,
    height: 10,
    difficulty: 'medium',
    grid: [
      [0, 0, 1, 0, 0, 0, 0, 1, 0, 0],
      [0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
      [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
      [0, 1, 1, 0, 1, 1, 0, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 1, 1, 1, 1, 1, 1, 0, 1],
      [1, 0, 1, 0, 0, 0, 0, 1, 0, 1],
      [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
      [0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
      [0, 1, 1, 0, 0, 0, 0, 1, 1, 0]
    ],
    colors: [
      [_, _, P, _, _, _, _, P, _, _],
      [_, _, _, P, _, _, P, _, _, _],
      [_, _, P, P, P, P, P, P, _, _],
      [_, P, P, W, P, P, W, P, P, _],
      [P, P, P, P, P, P, P, P, P, P],
      [P, _, P, P, P, P, P, P, _, P],
      [P, _, P, _, _, _, _, P, _, P],
      [_, _, _, P, P, P, P, _, _, _],
      [_, _, P, P, _, _, P, P, _, _],
      [_, P, P, _, _, _, _, P, P, _]
    ]
  },
  {
    id: 'mushroom',
    name: 'Pixel Mushroom',
    width: 10,
    height: 10,
    difficulty: 'medium',
    grid: [
      [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
      [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
      [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
      [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
      [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
      [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
      [0, 0, 0, 1, 1, 1, 1, 0, 0, 0]
    ],
    colors: [
      [_, _, _, R, R, R, R, _, _, _],
      [_, _, R, W, W, R, R, R, _, _],
      [_, R, R, W, W, R, W, W, R, _],
      [_, R, R, R, R, R, W, W, R, _],
      [R, R, R, W, W, R, R, R, R, R],
      [R, R, R, W, W, R, R, R, R, R],
      [_, _, Y, Y, Y, Y, Y, Y, _, _],
      [_, _, Y, B, Y, Y, B, Y, _, _],
      [_, _, Y, Y, Y, Y, Y, Y, _, _],
      [_, _, _, Y, Y, Y, Y, _, _, _]
    ]
  },
  {
    id: 'sword',
    name: 'Hero Sword',
    width: 10,
    height: 10,
    difficulty: 'easy',
    grid: [
      [0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [0, 0, 0, 0, 0, 0, 0, 1, 1, 0],
      [0, 0, 0, 0, 0, 0, 1, 1, 0, 0],
      [0, 0, 0, 0, 0, 1, 1, 0, 0, 0],
      [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
      [0, 0, 0, 1, 1, 0, 0, 0, 0, 0],
      [0, 0, 1, 1, 0, 0, 0, 0, 0, 0],
      [0, 1, 1, 0, 0, 0, 0, 0, 0, 0],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ],
    colors: [
      [_, _, _, _, _, _, _, _, U, U],
      [_, _, _, _, _, _, _, U, U, _],
      [_, _, _, _, _, _, U, U, _, _],
      [_, _, _, _, _, U, U, _, _, _],
      [_, _, _, _, U, U, _, _, _, _],
      [_, _, _, U, U, _, _, _, _, _],
      [_, _, O, O, _, _, _, _, _, _],
      [_, N, N, _, _, _, _, _, _, _],
      [N, N, _, _, _, _, _, _, _, _],
      [N, _, _, _, _, _, _, _, _, _]
    ]
  },
  {
    id: 'tree',
    name: 'Pine Tree',
    width: 10,
    height: 10,
    difficulty: 'medium',
    grid: [
      [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
      [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
      [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
      [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
      [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
      [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
      [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 1, 0, 0, 0, 0]
    ],
    colors: [
      [_, _, _, _, G, G, _, _, _, _],
      [_, _, _, G, G, G, G, _, _, _],
      [_, _, _, G, G, G, G, _, _, _],
      [_, _, G, G, G, G, G, G, _, _],
      [_, _, G, G, G, G, G, G, _, _],
      [_, G, G, G, G, G, G, G, G, _],
      [_, G, G, G, G, G, G, G, G, _],
      [G, G, G, G, G, G, G, G, G, G],
      [_, _, _, _, N, N, _, _, _, _],
      [_, _, _, _, N, N, _, _, _, _]
    ]
  },

  // ================= 15x15 LEVELS =================
  {
    id: 'rocket',
    name: 'Retro Rocket',
    width: 15,
    height: 15,
    difficulty: 'hard',
    grid: [
      [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
      [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
      [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
      [0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0],
      [0, 0, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0],
      [0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0]
    ],
    colors: [
      [_, _, _, _, _, _, _, R, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, R, R, R, _, _, _, _, _, _],
      [_, _, _, _, _, _, R, R, R, _, _, _, _, _, _],
      [_, _, _, _, _, U, U, U, U, U, _, _, _, _, _],
      [_, _, _, _, _, U, U, W, U, U, _, _, _, _, _],
      [_, _, _, _, _, U, U, W, U, U, _, _, _, _, _],
      [_, _, _, _, _, U, U, U, U, U, _, _, _, _, _],
      [_, _, _, _, R, U, U, U, U, U, R, _, _, _, _],
      [_, _, _, _, R, U, U, U, U, U, R, _, _, _, _],
      [_, _, _, R, R, U, U, U, U, U, R, R, _, _, _],
      [_, _, R, R, R, U, U, U, U, U, R, R, R, _, _],
      [_, _, R, R, _, U, U, U, U, U, _, R, R, _, _],
      [_, _, R, _, _, U, U, U, U, U, _, _, R, _, _],
      [_, _, _, _, _, _, O, O, O, _, _, _, _, _, _],
      [_, _, _, _, _, Y, Y, Y, Y, Y, _, _, _, _, _]
    ]
  },
  {
    id: 'cat',
    name: 'Playful Cat',
    width: 15,
    height: 15,
    difficulty: 'hard',
    grid: [
      [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
      [0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0],
      [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
      [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
      [0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0],
      [0, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0],
      [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
      [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1],
      [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
      [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
      [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
      [0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0],
      [0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0],
      [0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0]
    ],
    colors: [
      [_, O, _, _, _, _, _, _, _, _, _, _, O, _, _],
      [_, O, O, _, _, _, _, _, _, _, _, O, O, _, _],
      [_, O, O, O, O, O, O, O, O, O, O, O, O, _, _],
      [_, O, W, O, O, O, O, O, O, O, O, W, O, _, _],
      [_, O, _, B, O, O, O, O, O, O, B, _, O, _, _],
      [_, O, O, O, K, K, _, _, K, K, O, O, O, _, _],
      [_, _, O, O, O, O, O, O, O, O, O, O, _, _, _],
      [_, _, _, O, O, O, O, O, O, O, O, _, _, _, O],
      [_, _, O, O, O, O, O, O, O, O, O, O, _, O, O],
      [_, O, O, O, O, O, O, O, O, O, O, O, O, O, _],
      [_, O, O, O, O, O, O, O, O, O, O, O, O, _, _],
      [_, _, O, O, O, O, O, O, O, O, O, O, _, _, _],
      [_, _, O, O, _, _, _, _, _, _, O, O, _, _, _],
      [_, O, O, _, _, _, _, _, _, _, _, O, O, _, _],
      [_, O, O, _, _, _, _, _, _, _, _, O, O, _, _]
    ]
  }
];
