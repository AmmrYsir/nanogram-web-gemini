/**
 * Nonogram Solver
 * Implements a DP-based line solver and an iterative queue-based grid solver.
 * Also supports look-ahead contradiction solving for harder levels.
 */

// Cell States
// 0 = Unknown, 1 = Filled, 2 = Crossed/Empty
export type CellState = 0 | 1 | 2;
export type Difficulty = 'easy' | 'medium' | 'hard' | 'unsolvable';

interface SolverResult {
  solvedGrid: number[][] | null;
  difficulty: Difficulty;
}

/**
 * Solves a single row/column using dynamic programming.
 * Returns arrays indicating whether each cell can be filled and/or empty.
 * Returns null if no valid configuration exists.
 */
export function solveRow(rowState: number[], clues: number[]): { canBeFilled: boolean[], canBeEmpty: boolean[] } | null {
  const N = rowState.length;
  const K = clues.length;

  // Prefix sums of 1s (filled) and 2s (empty) for O(1) range queries
  const numFilledBefore = new Int32Array(N + 1);
  const numEmptyBefore = new Int32Array(N + 1);
  for (let i = 0; i < N; i++) {
    numFilledBefore[i + 1] = numFilledBefore[i] + (rowState[i] === 1 ? 1 : 0);
    numEmptyBefore[i + 1] = numEmptyBefore[i] + (rowState[i] === 2 ? 1 : 0);
  }

  const canBeEmptyRange = (start: number, end: number): boolean => {
    if (start > end) return true;
    return (numFilledBefore[end + 1] - numFilledBefore[start]) === 0;
  };

  const canBeFilledRange = (start: number, end: number): boolean => {
    if (start > end) return true;
    return (numEmptyBefore[end + 1] - numEmptyBefore[start]) === 0;
  };

  // If there are no clues, the entire row must be empty.
  if (K === 0) {
    if (canBeEmptyRange(0, N - 1)) {
      return {
        canBeFilled: new Array(N).fill(false),
        canBeEmpty: new Array(N).fill(true)
      };
    }
    return null;
  }

  // dp[i][j] = can suffix rowState[i...N-1] match clues[j...K-1]
  const dp: boolean[][] = Array.from({ length: N + 2 }, () => new Array(K + 1).fill(false));

  // Base cases
  for (let i = N; i >= 0; i--) {
    dp[i][K] = canBeEmptyRange(i, N - 1);
  }

  for (let i = N - 1; i >= 0; i--) {
    for (let j = K - 1; j >= 0; j--) {
      // Option 1: cell i is empty
      let opt1 = false;
      if (rowState[i] !== 1) {
        opt1 = dp[i + 1][j];
      }

      // Option 2: block of size clues[j] starts at i
      let opt2 = false;
      const len = clues[j];
      if (i + len <= N && canBeFilledRange(i, i + len - 1)) {
        if (j === K - 1) {
          opt2 = dp[i + len][K];
        } else {
          if (i + len < N && rowState[i + len] !== 1) {
            opt2 = dp[i + len + 1][j + 1];
          }
        }
      }
      dp[i][j] = opt1 || opt2;
    }
  }

  // If no solution is possible
  if (!dp[0][0]) return null;

  // fdp[i][j] = can prefix rowState[0...i-1] match clues[0...j-1]
  const fdp: boolean[][] = Array.from({ length: N + 2 }, () => new Array(K + 1).fill(false));
  fdp[0][0] = true;

  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= K; j++) {
      if (!fdp[i][j]) continue;

      // Transition empty cell
      if (i < N && rowState[i] !== 1) {
        fdp[i + 1][j] = true;
      }

      // Transition block
      if (j < K) {
        const len = clues[j];
        if (i + len <= N && canBeFilledRange(i, i + len - 1)) {
          if (j === K - 1) {
            fdp[i + len][K] = true;
          } else {
            if (i + len < N && rowState[i + len] !== 1) {
              fdp[i + len + 1][j + 1] = true;
            }
          }
        }
      }
    }
  }

  // Calculate cell possibilities
  const canBeFilled = new Array(N).fill(false);
  const canBeEmpty = new Array(N).fill(false);

  for (let x = 0; x < N; x++) {
    // 1. Can cell x be empty?
    if (rowState[x] !== 1) {
      for (let j = 0; j <= K; j++) {
        if (fdp[x][j] && dp[x + 1][j]) {
          canBeEmpty[x] = true;
          break;
        }
      }
    }

    // 2. Can cell x be filled?
    if (rowState[x] !== 2) {
      for (let j = 0; j < K; j++) {
        const len = clues[j];
        const minStart = Math.max(0, x - len + 1);
        const maxStart = Math.min(x, N - len);
        for (let start = minStart; start <= maxStart; start++) {
          if (canBeFilledRange(start, start + len - 1)) {
            // Check prefix
            let prefixOk = false;
            if (start === 0) {
              prefixOk = (j === 0);
            } else if (rowState[start - 1] !== 1) {
              prefixOk = fdp[start - 1][j];
            }

            // Check suffix
            let suffixOk = false;
            if (start + len === N) {
              suffixOk = (j === K - 1);
            } else if (rowState[start + len] !== 1) {
              suffixOk = dp[start + len + 1][j + 1];
            }

            if (prefixOk && suffixOk) {
              canBeFilled[x] = true;
              break;
            }
          }
        }
        if (canBeFilled[x]) break;
      }
    }
  }

  return { canBeFilled, canBeEmpty };
}

/**
 * Solves a complete Nonogram grid.
 * @param rowClues Clues for rows
 * @param colClues Clues for columns
 * @param width Grid width
 * @param height Grid height
 * @param maxContradictions Max number of contradiction checks allowed (prevents CPU lock)
 */
export function solveNonogram(
  rowClues: number[][],
  colClues: number[][],
  width: number,
  height: number,
  maxContradictions: number = 20
): SolverResult {
  // Initialize grid with 0 (unknown)
  const grid: CellState[][] = Array.from({ length: height }, () => new Array(width).fill(0));

  // Track queue states
  const rowQueued = new Array(height).fill(true);
  const colQueued = new Array(width).fill(true);
  const rowQueue: number[] = Array.from({ length: height }, (_, i) => i);
  const colQueue: number[] = Array.from({ length: width }, (_, i) => i);

  let iterations = 0;

  // Helper to run queue-based solver
  const runQueueSolver = (): boolean => {
    while (rowQueue.length > 0 || colQueue.length > 0) {
      iterations++;
      
      // Process a row
      if (rowQueue.length > 0) {
        const r = rowQueue.shift()!;
        rowQueued[r] = false;

        const rowState = grid[r];
        const res = solveRow(rowState, rowClues[r]);
        if (!res) return false; // Contradiction found

        const { canBeFilled, canBeEmpty } = res;
        for (let c = 0; c < width; c++) {
          if (grid[r][c] === 0) {
            if (canBeFilled[c] && !canBeEmpty[c]) {
              grid[r][c] = 1;
              if (!colQueued[c]) {
                colQueued[c] = true;
                colQueue.push(c);
              }
            } else if (!canBeFilled[c] && canBeEmpty[c]) {
              grid[r][c] = 2;
              if (!colQueued[c]) {
                colQueued[c] = true;
                colQueue.push(c);
              }
            } else if (!canBeFilled[c] && !canBeEmpty[c]) {
              return false; // Impossible cell
            }
          }
        }
      }

      // Process a column
      if (colQueue.length > 0) {
        const c = colQueue.shift()!;
        colQueued[c] = false;

        const colState = grid.map(row => row[c]);
        const res = solveRow(colState, colClues[c]);
        if (!res) return false; // Contradiction found

        const { canBeFilled, canBeEmpty } = res;
        for (let r = 0; r < height; r++) {
          if (grid[r][c] === 0) {
            if (canBeFilled[r] && !canBeEmpty[r]) {
              grid[r][c] = 1;
              if (!rowQueued[r]) {
                rowQueued[r] = true;
                rowQueue.push(r);
              }
            } else if (!canBeFilled[r] && canBeEmpty[r]) {
              grid[r][c] = 2;
              if (!rowQueued[r]) {
                rowQueued[r] = true;
                rowQueue.push(r);
              }
            } else if (!canBeFilled[r] && !canBeEmpty[r]) {
              return false; // Impossible cell
            }
          }
        }
      }
    }
    return true;
  };

  // Run the basic solver
  const success = runQueueSolver();
  if (!success) {
    return { solvedGrid: null, difficulty: 'unsolvable' };
  }

  // Check if fully solved
  let unsolvedCount = 0;
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (grid[r][c] === 0) unsolvedCount++;
    }
  }

  if (unsolvedCount === 0) {
    // If it was solved in a single clean sweeps pass, it is easy.
    // (If the number of queue steps is roughly equal to width + height, it's easy)
    const difficulty: Difficulty = iterations <= (width + height) ? 'easy' : 'medium';
    return { solvedGrid: grid, difficulty };
  }

  // If we have unsolved cells, try contradiction checking (look-ahead 1 step)
  // This is used for Hard difficulty.
  let contradictionsChecked = 0;
  let madeProgress = true;

  while (unsolvedCount > 0 && madeProgress && contradictionsChecked < maxContradictions) {
    madeProgress = false;

    // Find all unsolved cells
    const unsolvedCells: { r: number, c: number }[] = [];
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        if (grid[r][c] === 0) {
          unsolvedCells.push({ r, c });
        }
      }
    }

    // Sort cells by how many clues intersect them (more clues -> higher chance to constrain)
    unsolvedCells.sort((a, b) => {
      const cluesA = rowClues[a.r].length + colClues[a.c].length;
      const cluesB = rowClues[b.r].length + colClues[b.c].length;
      return cluesB - cluesA;
    });

    for (const cell of unsolvedCells) {
      if (contradictionsChecked >= maxContradictions) break;
      contradictionsChecked++;

      // Try setting cell to 1
      const testGrid1 = grid.map(row => [...row]);
      testGrid1[cell.r][cell.c] = 1;
      const subSolver1 = solveWithPresetGrid(testGrid1, rowClues, colClues, cell.r, cell.c);
      
      if (subSolver1.contradiction) {
        // Setting it to 1 is impossible, so it MUST be 2!
        grid[cell.r][cell.c] = 2;
        rowQueue.push(cell.r);
        rowQueued[cell.r] = true;
        colQueue.push(cell.c);
        colQueued[cell.c] = true;
        
        const ok = runQueueSolver();
        if (!ok) return { solvedGrid: null, difficulty: 'unsolvable' };
        
        madeProgress = true;
        break;
      }

      // Try setting cell to 2
      const testGrid2 = grid.map(row => [...row]);
      testGrid2[cell.r][cell.c] = 2;
      const subSolver2 = solveWithPresetGrid(testGrid2, rowClues, colClues, cell.r, cell.c);
      
      if (subSolver2.contradiction) {
        // Setting it to 2 is impossible, so it MUST be 1!
        grid[cell.r][cell.c] = 1;
        rowQueue.push(cell.r);
        rowQueued[cell.r] = true;
        colQueue.push(cell.c);
        colQueued[cell.c] = true;

        const ok = runQueueSolver();
        if (!ok) return { solvedGrid: null, difficulty: 'unsolvable' };

        madeProgress = true;
        break;
      }
    }

    // Recompute unsolved count
    unsolvedCount = 0;
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        if (grid[r][c] === 0) unsolvedCount++;
      }
    }
  }

  if (unsolvedCount === 0) {
    return { solvedGrid: grid, difficulty: 'hard' };
  }

  return { solvedGrid: null, difficulty: 'unsolvable' };
}

/**
 * Helper solver that runs a quick check on a grid to see if it causes an immediate contradiction.
 */
function solveWithPresetGrid(
  grid: CellState[][],
  rowClues: number[][],
  colClues: number[][],
  triggerR: number,
  triggerC: number
): { contradiction: boolean } {
  const height = grid.length;
  const width = grid[0].length;

  const rowQueued = new Array(height).fill(false);
  const colQueued = new Array(width).fill(false);
  const rowQueue: number[] = [triggerR];
  const colQueue: number[] = [triggerC];
  rowQueued[triggerR] = true;
  colQueued[triggerC] = true;

  // Cap steps to keep look-ahead checks very fast
  let steps = 0;
  const maxSteps = 25;

  while ((rowQueue.length > 0 || colQueue.length > 0) && steps < maxSteps) {
    steps++;
    if (rowQueue.length > 0) {
      const r = rowQueue.shift()!;
      rowQueued[r] = false;
      const res = solveRow(grid[r], rowClues[r]);
      if (!res) return { contradiction: true };

      const { canBeFilled, canBeEmpty } = res;
      for (let c = 0; c < width; c++) {
        if (grid[r][c] === 0) {
          if (canBeFilled[c] && !canBeEmpty[c]) {
            grid[r][c] = 1;
            if (!colQueued[c]) { colQueued[c] = true; colQueue.push(c); }
          } else if (!canBeFilled[c] && canBeEmpty[c]) {
            grid[r][c] = 2;
            if (!colQueued[c]) { colQueued[c] = true; colQueue.push(c); }
          } else if (!canBeFilled[c] && !canBeEmpty[c]) {
            return { contradiction: true };
          }
        }
      }
    }

    if (colQueue.length > 0) {
      const c = colQueue.shift()!;
      colQueued[c] = false;
      const colState = grid.map(row => row[c]);
      const res = solveRow(colState, colClues[c]);
      if (!res) return { contradiction: true };

      const { canBeFilled, canBeEmpty } = res;
      for (let r = 0; r < height; r++) {
        if (grid[r][c] === 0) {
          if (canBeFilled[r] && !canBeEmpty[r]) {
            grid[r][c] = 1;
            if (!rowQueued[r]) { rowQueued[r] = true; rowQueue.push(r); }
          } else if (!canBeFilled[r] && canBeEmpty[r]) {
            grid[r][c] = 2;
            if (!rowQueued[r]) { rowQueued[r] = true; rowQueue.push(r); }
          } else if (!canBeFilled[r] && !canBeEmpty[r]) {
            return { contradiction: true };
          }
        }
      }
    }
  }

  return { contradiction: false };
}

/**
 * Utility to extract row and column clues from a solved grid.
 * Grid must contain 0/2 for empty and 1 for filled.
 */
export function generateClues(grid: number[][]): { rowClues: number[][], colClues: number[][] } {
  const height = grid.length;
  const width = grid[0].length;

  const rowClues: number[][] = [];
  for (let r = 0; r < height; r++) {
    const clues: number[] = [];
    let run = 0;
    for (let c = 0; c < width; c++) {
      if (grid[r][c] === 1) {
        run++;
      } else {
        if (run > 0) {
          clues.push(run);
          run = 0;
        }
      }
    }
    if (run > 0) clues.push(run);
    rowClues.push(clues);
  }

  const colClues: number[][] = [];
  for (let c = 0; c < width; c++) {
    const clues: number[] = [];
    let run = 0;
    for (let r = 0; r < height; r++) {
      if (grid[r][c] === 1) {
        run++;
      } else {
        if (run > 0) {
          clues.push(run);
          run = 0;
        }
      }
    }
    if (run > 0) clues.push(run);
    colClues.push(clues);
  }

  return { rowClues, colClues };
}
