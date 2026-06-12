import { solveNonogram, generateClues } from './solver';
import type { Difficulty } from './solver';

export type GenStyle = 'symmetric' | 'cellular' | 'geometric' | 'random';

export interface GeneratedLevel {
  grid: number[][];
  rowClues: number[][];
  colClues: number[][];
  difficulty: Difficulty;
  width: number;
  height: number;
}

/**
 * Generates a random boolean grid based on chosen style.
 * 1 = filled, 0 = empty.
 */
function generateCandidateGrid(width: number, height: number, style: GenStyle): number[][] {
  const grid = Array.from({ length: height }, () => new Array(width).fill(0));

  if (style === 'random') {
    const density = 0.45 + Math.random() * 0.1; // 45% - 55%
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        if (Math.random() < density) {
          grid[r][c] = 1;
        }
      }
    }
  } else if (style === 'symmetric') {
    // Vertical symmetry (left/right mirrored)
    const mid = Math.ceil(width / 2);
    const density = 0.42 + Math.random() * 0.1; // slightly lower density since mirroring concentrates cells

    for (let r = 0; r < height; r++) {
      for (let c = 0; c < mid; c++) {
        if (Math.random() < density) {
          grid[r][c] = 1;
          grid[r][width - 1 - c] = 1; // mirror
        }
      }
    }
    
    // Add a chance of horizontal symmetry too
    if (Math.random() < 0.3) {
      for (let r = 0; r < Math.ceil(height / 2); r++) {
        for (let c = 0; c < width; c++) {
          grid[height - 1 - r][c] = grid[r][c];
        }
      }
    }
  } else if (style === 'cellular') {
    // Generate initial noise (55% density for cellular automata to cluster nicely)
    const initialDensity = 0.52;
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        grid[r][c] = Math.random() < initialDensity ? 1 : 0;
      }
    }

    // Run 1 or 2 smoothing steps (Cellular Automata)
    const steps = width > 10 ? 2 : 1;
    for (let step = 0; step < steps; step++) {
      const tempGrid = grid.map(row => [...row]);
      for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
          // Count 8-way neighbors
          let neighbors = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < height && nc >= 0 && nc < width) {
                neighbors += tempGrid[nr][nc];
              }
            }
          }
          // Conway-like rule for clustering
          if (neighbors > 4) {
            grid[r][c] = 1;
          } else if (neighbors < 4) {
            grid[r][c] = 0;
          }
        }
      }
    }
  } else if (style === 'geometric') {
    // Generate geometric lines, frames, or targets, then add noise
    const patternType = Math.floor(Math.random() * 4);
    
    if (patternType === 0) {
      // Concentric borders
      for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
          const depthR = Math.min(r, height - 1 - r);
          const depthC = Math.min(c, width - 1 - c);
          const minDepth = Math.min(depthR, depthC);
          if (minDepth % 2 === 0) {
            grid[r][c] = 1;
          }
        }
      }
    } else if (patternType === 1) {
      // Center cross + outer frame
      const midR = Math.floor(height / 2);
      const midC = Math.floor(width / 2);
      for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
          if (
            r === midR || c === midC || 
            r === midR - 1 || c === midC - 1 ||
            r === 0 || r === height - 1 || 
            c === 0 || c === width - 1
          ) {
            grid[r][c] = 1;
          }
        }
      }
    } else if (patternType === 2) {
      // Checkerboard stripes
      for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
          if ((Math.floor(r / 2) + Math.floor(c / 2)) % 2 === 0) {
            grid[r][c] = 1;
          }
        }
      }
    } else {
      // Diagonal bands
      for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
          if (Math.abs(r - c) % 3 === 0 || Math.abs(r + c - width) % 3 === 0) {
            grid[r][c] = 1;
          }
        }
      }
    }

    // Add 20% random noise (either flip or clear) to make it a puzzle and not too perfect
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        if (Math.random() < 0.22) {
          grid[r][c] = grid[r][c] === 1 ? 0 : 1;
        }
      }
    }
  }

  // Final cleanup: ensure the grid isn't empty and isn't completely filled.
  let filledCount = 0;
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (grid[r][c] === 1) filledCount++;
    }
  }

  const totalCells = width * height;
  if (filledCount < totalCells * 0.15 || filledCount > totalCells * 0.85) {
    // If too empty or too full, run a random baseline
    return generateCandidateGrid(width, height, 'random');
  }

  return grid;
}

/**
 * Tweak a grid to make it more solvable.
 * For example, if the solver got stuck, we flip some cells that are completely isolated.
 */
function tweakGrid(grid: number[][]): number[][] {
  const height = grid.length;
  const width = grid[0].length;
  const newGrid = grid.map(row => [...row]);

  // Find isolated cells and flip them or make them empty
  for (let r = 1; r < height - 1; r++) {
    for (let c = 1; c < width - 1; c++) {
      const cell = grid[r][c];
      const sumNeighbors =
        grid[r - 1][c] + grid[r + 1][c] + grid[r][c - 1] + grid[r][c + 1];
      if (cell === 1 && sumNeighbors === 0) {
        // Isolated filled cell -> clear it (makes it easier)
        newGrid[r][c] = 0;
      } else if (cell === 0 && sumNeighbors === 4) {
        // Isolated empty cell surrounded by filled cells -> fill it
        newGrid[r][c] = 1;
      }
    }
  }

  // Randomly toggle 1-2 random cells
  const toggleCount = Math.floor(Math.random() * 2) + 1;
  for (let i = 0; i < toggleCount; i++) {
    const r = Math.floor(Math.random() * height);
    const c = Math.floor(Math.random() * width);
    newGrid[r][c] = newGrid[r][c] === 1 ? 0 : 1;
  }

  return newGrid;
}

/**
 * Procedurally generates a solvable Nonogram of the given dimensions and style.
 * Runs in a loop generating candidates and solving them.
 */
export function generateSolvableLevel(
  width: number,
  height: number,
  style: GenStyle = 'symmetric',
  maxAttempts: number = 40
): GeneratedLevel {
  let attempts = 0;
  let grid = generateCandidateGrid(width, height, style);

  while (attempts < maxAttempts) {
    attempts++;

    // Generate clues for this grid
    const { rowClues, colClues } = generateClues(grid);

    // Run solver (use a smaller contradiction limit to keep generation fast)
    const maxContradictionLimit = width > 15 ? 12 : 8;
    const result = solveNonogram(rowClues, colClues, width, height, maxContradictionLimit);

    if (result.solvedGrid !== null && result.difficulty !== 'unsolvable') {
      // Success! Found a uniquely solvable grid!
      return {
        grid,
        rowClues,
        colClues,
        difficulty: result.difficulty,
        width,
        height
      };
    }

    // Solvability check failed. Tweak the grid or regenerate.
    if (attempts % 4 === 0) {
      // Every 4th attempt, start fresh with a different style or random seed
      const styles: GenStyle[] = ['symmetric', 'cellular', 'geometric', 'random'];
      const chosenStyle = attempts % 8 === 0 ? style : styles[Math.floor(Math.random() * styles.length)];
      grid = generateCandidateGrid(width, height, chosenStyle);
    } else {
      // Otherwise, slightly tweak the current grid to try to make it solvable
      grid = tweakGrid(grid);
    }
  }

  // Fallback in the rare case that we exceed maxAttempts.
  // We construct a simple checkerboard or guaranteed-solvable heart-like pattern.
  const fallbackGrid = Array.from({ length: height }, (_, r) =>
    Array.from({ length: width }, (_, c) => {
      // Simple diamond pattern
      const midR = Math.floor(height / 2);
      const midC = Math.floor(width / 2);
      return Math.abs(r - midR) + Math.abs(c - midC) <= Math.min(midR, midC) ? 1 : 0;
    })
  );

  const { rowClues, colClues } = generateClues(fallbackGrid);
  return {
    grid: fallbackGrid,
    rowClues,
    colClues,
    difficulty: 'easy',
    width,
    height
  };
}
