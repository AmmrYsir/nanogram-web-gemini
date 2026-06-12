import React, { useState, useEffect, useRef, useMemo } from 'react';
import { RotateCcw, Undo2, Redo2, Lightbulb, Pause, Play, ArrowLeft, Heart } from 'lucide-react';
import { soundManager } from '../utils/sound';
import type { Difficulty } from '../utils/solver';

function getRandomIndex(max: number): number {
  return Math.floor(Math.random() * max);
}

interface GameGridProps {
  levelName: string;
  width: number;
  height: number;
  solutionGrid: number[][]; // 1 = filled, 0 = empty
  colorsGrid?: string[][];
  difficulty?: Difficulty;
  isCustom: boolean;
  isCampaign: boolean;
  onBack: () => void;
  onWin: (stats: { timeTaken: number; mistakes: number; hintsUsed: number }) => void;
}

export const GameGrid: React.FC<GameGridProps> = ({
  levelName,
  width,
  height,
  solutionGrid,
  colorsGrid,
  difficulty,
  isCustom,
  isCampaign,
  onBack,
  onWin
}) => {
  // Game Modes
  const [zenMode, setZenMode] = useState(false);
  const [autoCross, setAutoCross] = useState(true);

  // States
  // 0 = Unknown, 1 = Filled, 2 = Crossed, 3 = Error/Mistake (Classic Mode)
  const [grid, setGrid] = useState<number[][]>(() =>
    Array.from({ length: height }, () => new Array(width).fill(0))
  );

  const [lives, setLives] = useState(3);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [time, setTime] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  // Undo / Redo Stacks
  const [undoStack, setUndoStack] = useState<number[][][]>([]);
  const [redoStack, setRedoStack] = useState<number[][][]>([]);

  // Hover Highlights
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);

  // Clue lists computed from solutionGrid
  const rowClues = useMemo(() => {
    const rClues: number[][] = [];
    for (let r = 0; r < height; r++) {
      const clues: number[] = [];
      let run = 0;
      for (let c = 0; c < width; c++) {
        if (solutionGrid[r][c] === 1) {
          run++;
        } else {
          if (run > 0) {
            clues.push(run);
            run = 0;
          }
        }
      }
      if (run > 0) clues.push(run);
      rClues.push(clues.length === 0 ? [0] : clues);
    }
    return rClues;
  }, [solutionGrid, height, width]);

  const colClues = useMemo(() => {
    const cClues: number[][] = [];
    for (let c = 0; c < width; c++) {
      const clues: number[] = [];
      let run = 0;
      for (let r = 0; r < height; r++) {
        if (solutionGrid[r][c] === 1) {
          run++;
        } else {
          if (run > 0) {
            clues.push(run);
            run = 0;
          }
        }
      }
      if (run > 0) clues.push(run);
      cClues.push(clues.length === 0 ? [0] : clues);
    }
    return cClues;
  }, [solutionGrid, width, height]);

  const [rowCluesCompleted, setRowCluesCompleted] = useState<boolean[][]>(() =>
    rowClues.map(cList => new Array(cList.length).fill(false))
  );
  const [colCluesCompleted, setColCluesCompleted] = useState<boolean[][]>(() =>
    colClues.map(cList => new Array(cList.length).fill(false))
  );

  // Mouse drag states
  const isDragging = useRef(false);
  const dragStartCell = useRef<{ r: number; c: number } | null>(null);
  const dragDirection = useRef<'row' | 'col' | null>(null);
  const dragPaintState = useRef<number | null>(null); // State to paint (1 = filled, 2 = crossed, 0 = erase)

  // Timer Ref
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Timer effect
  useEffect(() => {
    if (hasStarted && !isPaused) {
      timerRef.current = setInterval(() => {
        setTime(t => t + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [hasStarted, isPaused]);

  // Helper to save state for undo
  const saveToUndo = (currentGrid: number[][]) => {
    setUndoStack(prev => [...prev, currentGrid.map(row => [...row])]);
    setRedoStack([]); // Clear redo
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || isPaused) return;
    const prevGrid = undoStack[undoStack.length - 1];
    setUndoStack(prev => prev.slice(0, -1));
    setRedoStack(prev => [...prev, grid.map(row => [...row])]);
    setGrid(prevGrid);
    soundManager.playCross();
  };

  const handleRedo = () => {
    if (redoStack.length === 0 || isPaused) return;
    const nextGrid = redoStack[redoStack.length - 1];
    setRedoStack(prev => prev.slice(0, -1));
    setUndoStack(prev => [...prev, grid.map(row => [...row])]);
    setGrid(nextGrid);
    soundManager.playFill();
  };

  const handleReset = () => {
    if (isPaused) return;
    if (window.confirm('Reset this board? Your progress will be cleared.')) {
      saveToUndo(grid);
      setGrid(Array.from({ length: height }, () => new Array(width).fill(0)));
      setTime(0);
      setHasStarted(false);
      setLives(3);
      setMistakes(0);
      setHintsUsed(0);
    }
  };

  // Clue numbers manual completion toggle
  const toggleRowClueCross = (rIdx: number, cIdx: number) => {
    if (isPaused) return;
    const newCompleted = rowCluesCompleted.map(row => [...row]);
    newCompleted[rIdx][cIdx] = !newCompleted[rIdx][cIdx];
    setRowCluesCompleted(newCompleted);
    soundManager.playCross();
  };

  const toggleColClueCross = (cIdx: number, numIdx: number) => {
    if (isPaused) return;
    const newCompleted = colCluesCompleted.map(col => [...col]);
    newCompleted[cIdx][numIdx] = !newCompleted[cIdx][numIdx];
    setColCluesCompleted(newCompleted);
    soundManager.playCross();
  };

  // Check row/column completion for autocross
  const checkLineCompleted = (currentGrid: number[][], index: number, isRow: boolean): boolean => {
    if (isRow) {
      // Find indices of filled cells in row `index`
      const playerFilled = currentGrid[index].map((val, c) => val === 1 ? c : -1).filter(v => v !== -1);
      const solutionFilled = solutionGrid[index].map((val, c) => val === 1 ? c : -1).filter(v => v !== -1);
      
      if (playerFilled.length !== solutionFilled.length) return false;
      return playerFilled.every((val, i) => val === solutionFilled[i]);
    } else {
      // Columns
      const playerFilled = currentGrid.map(row => row[index]).map((val, r) => val === 1 ? r : -1).filter(v => v !== -1);
      const solutionFilled = solutionGrid.map(row => row[index]).map((val, r) => val === 1 ? r : -1).filter(v => v !== -1);
      
      if (playerFilled.length !== solutionFilled.length) return false;
      return playerFilled.every((val, i) => val === solutionFilled[i]);
    }
  };

  // Perform cell change
  // forceCross is used for right click / Shift click
  const modifyCell = (r: number, c: number, forceCross = false, isFromDrag = false) => {
    if (isPaused || grid[r][c] === 3 || (lives <= 0 && !zenMode)) return;

    if (!hasStarted) {
      setHasStarted(true);
    }

    const currentVal = grid[r][c];
    let newVal = 0;

    // Determine target painting value during drag start, or simple toggle during click
    if (!isFromDrag) {
      if (forceCross) {
        newVal = currentVal === 2 ? 0 : 2;
      } else {
        newVal = currentVal === 1 ? 0 : 1;
      }
      dragPaintState.current = newVal;
    } else {
      newVal = dragPaintState.current!;
    }

    // If newVal is the same as currentVal, do nothing
    if (newVal === currentVal) return;

    // Check classic mode rules
    if (!zenMode && newVal !== 0) {
      const solutionVal = solutionGrid[r][c]; // 1 = filled, 0 = empty
      const isCorrect = (newVal === 1 && solutionVal === 1) || (newVal === 2 && solutionVal === 0);
      
      if (!isCorrect) {
        // Trigger mistake!
        soundManager.playError();
        setMistakes(m => m + 1);
        setLives(l => {
          const nextLives = l - 1;
          if (nextLives <= 0) {
            alert('Game Over! You made too many mistakes. Switching to Zen Mode so you can finish.');
            setZenMode(true);
          }
          return nextLives;
        });

        // Set cell to correct solution state but show mistake briefly or just reveal correct
        const nextGrid = grid.map(row => [...row]);
        // Auto-resolve to correct state: 1 if filled, 2 if empty
        nextGrid[r][c] = solutionVal === 1 ? 1 : 2;
        
        // Save history
        saveToUndo(grid);
        setGrid(nextGrid);
        return;
      }
    }

    // Apply the change
    const nextGrid = grid.map((row, rowIdx) =>
      rowIdx === r ? row.map((cell, colIdx) => colIdx === c ? newVal : cell) : [...row]
    );

    // Save history
    if (!isFromDrag) {
      saveToUndo(grid);
    } else {
      // For drags, we merge with the last undo state if it's the same drag session
      // To keep it simple, we just append to undo stack on mouse up, or save once at drag start.
      // Here we save at the beginning of the drag session.
    }

    // Sound effects
    if (newVal === 1) soundManager.playFill();
    else soundManager.playCross();

    // Auto-cross functionality
    if (autoCross) {
      let lineCompleted = false;
      
      // Check row completion
      if (newVal === 1 && checkLineCompleted(nextGrid, r, true)) {
        lineCompleted = true;
        // Cross out all remaining empty cells in row r
        for (let colIdx = 0; colIdx < width; colIdx++) {
          if (nextGrid[r][colIdx] === 0) {
            nextGrid[r][colIdx] = 2;
          }
        }
      }

      // Check col completion
      if (newVal === 1 && checkLineCompleted(nextGrid, c, false)) {
        lineCompleted = true;
        // Cross out all remaining empty cells in col c
        for (let rowIdx = 0; rowIdx < height; rowIdx++) {
          if (nextGrid[rowIdx][c] === 0) {
            nextGrid[rowIdx][c] = 2;
          }
        }
      }

      if (lineCompleted) {
        soundManager.playRowComplete();
      }
    }

    setGrid(nextGrid);
    checkWinCondition(nextGrid);
  };

  // Check win condition
  const checkWinCondition = (currentGrid: number[][]) => {
    // A player wins if all cells that are filled (1) match the solution grid filled cells,
    // and no cells that should be empty are filled.
    // (Note: crosses don't need to match perfectly, but no filled cell can be placed incorrectly).
    let isWon = true;
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        const solutionFilled = solutionGrid[r][c] === 1;
        const playerFilled = currentGrid[r][c] === 1;
        if (solutionFilled !== playerFilled) {
          isWon = false;
          break;
        }
      }
      if (!isWon) break;
    }

    if (isWon) {
      if (timerRef.current) clearInterval(timerRef.current);
      soundManager.playWin();
      setTimeout(() => {
        onWin({
          timeTaken: time,
          mistakes,
          hintsUsed
        });
      }, 600);
    }
  };

  // Hint reveals one correct cell
  const handleRevealHint = () => {
    if (isPaused) return;

    // Find all unknown or incorrect cells
    const potentialCells: { r: number; c: number }[] = [];
    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        const currentVal = grid[r][c];
        const correctVal = solutionGrid[r][c] === 1 ? 1 : 2;
        if (currentVal === 0 || (currentVal !== correctVal && currentVal !== 3)) {
          potentialCells.push({ r, c });
        }
      }
    }

    if (potentialCells.length === 0) return;

    // Select random cell
    const randCellIdx = getRandomIndex(potentialCells.length);
    const randCell = potentialCells[randCellIdx];
    const correctVal = solutionGrid[randCell.r][randCell.c] === 1 ? 1 : 2;

    saveToUndo(grid);
    
    const nextGrid = grid.map((row, rowIdx) =>
      rowIdx === randCell.r 
        ? row.map((cell, colIdx) => colIdx === randCell.c ? correctVal : cell) 
        : [...row]
    );

    // Check if auto-cross triggers
    if (autoCross) {
      let lineCompleted = false;
      if (correctVal === 1 && checkLineCompleted(nextGrid, randCell.r, true)) {
        lineCompleted = true;
        nextGrid[randCell.r] = nextGrid[randCell.r].map(val => val === 0 ? 2 : val);
      }
      if (correctVal === 1 && checkLineCompleted(nextGrid, randCell.c, false)) {
        lineCompleted = true;
        for (let rowIdx = 0; rowIdx < height; rowIdx++) {
          if (nextGrid[rowIdx][randCell.c] === 0) {
            nextGrid[rowIdx] = nextGrid[rowIdx].map((val, colIdx) => colIdx === randCell.c ? 2 : val);
          }
        }
      }
      if (lineCompleted) {
        soundManager.playRowComplete();
      }
    }

    setGrid(nextGrid);
    setHintsUsed(h => h + 1);
    soundManager.playFill();
    checkWinCondition(nextGrid);
  };

  // Mouse Drag Events
  const handleMouseDown = (r: number, c: number, e: React.MouseEvent) => {
    if (isPaused) return;
    e.preventDefault();

    isDragging.current = true;
    dragStartCell.current = { r, c };
    dragDirection.current = null;

    const forceCross = e.button === 2 || e.shiftKey;
    saveToUndo(grid); // save once at the start of drag
    modifyCell(r, c, forceCross, false);
  };

  const handleMouseEnter = (r: number, c: number) => {
    setHoveredRow(r);
    setHoveredCol(c);

    if (isDragging.current && dragStartCell.current) {
      const start = dragStartCell.current;

      // Lock direction if not set yet
      if (dragDirection.current === null) {
        if (r !== start.r && c === start.c) {
          dragDirection.current = 'col';
        } else if (c !== start.c && r === start.r) {
          dragDirection.current = 'row';
        }
      }

      // Paint only if matching locked direction
      if (dragDirection.current === 'row' && r === start.r) {
        modifyCell(r, c, false, true);
      } else if (dragDirection.current === 'col' && c === start.c) {
        modifyCell(r, c, false, true);
      } else if (dragDirection.current === null) {
        // Just in case diagonal jitter
        modifyCell(r, c, false, true);
      }
    }
  };

  const handleMouseUp = () => {
    isDragging.current = false;
    dragStartCell.current = null;
    dragDirection.current = null;
  };

  useEffect(() => {
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const formatTime = (secs: number): string => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Cell size helper based on grid complexity
  const getCellSize = () => {
    if (width <= 5) return 46;
    if (width <= 10) return 36;
    if (width <= 15) return 28;
    return 22;
  };

  const cellSize = getCellSize();
  const maxCluesRowLength = Math.max(...rowClues.map(c => c.length), 1);
  const maxCluesColHeight = Math.max(...colClues.map(c => c.length), 1);

  return (
    <div className="game-container">
      {/* Top Bar Navigation */}
      <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button className="control-btn" onClick={onBack}>
          <ArrowLeft size={18} />
        </button>
        <h2 style={{ fontSize: '20px', fontWeight: 800 }}>{levelName}</h2>
        <div style={{ width: '44px' }}></div> {/* spacer */}
      </div>

      {/* Stats Header */}
      <div className="game-info-panel">
        <div className="info-item">
          <span className="info-label">Mode</span>
          <span className="info-value" style={{ textTransform: 'capitalize', fontSize: '15px' }}>
            {isCampaign ? 'Campaign' : isCustom ? 'Custom' : `Procedural (${difficulty || 'medium'})`} ({zenMode ? 'Zen' : 'Classic'})
          </span>
        </div>

        {!zenMode && (
          <div className="info-item">
            <span className="info-label">Hearts</span>
            <span className="info-value">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Heart
                  key={idx}
                  size={16}
                  fill={idx < lives ? '#e74c3c' : 'transparent'}
                  className={idx < lives ? 'heart-icon' : ''}
                  style={{ color: idx < lives ? '#e74c3c' : 'var(--text-secondary)' }}
                />
              ))}
            </span>
          </div>
        )}

        <div className="info-item">
          <span className="info-label">Timer</span>
          <span className="info-value">
            {formatTime(time)}
            <button
              onClick={() => setIsPaused(p => !p)}
              style={{ background: 'transparent', border: 'none', color: 'var(--accent)', marginLeft: '8px', cursor: 'pointer' }}
              disabled={!hasStarted}
            >
              {isPaused ? <Play size={16} fill="var(--accent)" /> : <Pause size={16} />}
            </button>
          </span>
        </div>
      </div>

      {/* Main Game Board */}
      <div className="board-outer-container">
        {isPaused ? (
          <div
            style={{
              width: `${(width + maxCluesRowLength) * cellSize + 20}px`,
              height: `${(height + maxCluesColHeight) * cellSize + 20}px`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--bg-secondary)',
              borderRadius: '16px'
            }}
          >
            <h3 style={{ marginBottom: '12px', fontSize: '20px' }}>Game Paused</h3>
            <button className="action-btn primary" onClick={() => setIsPaused(false)} style={{ flex: 'none', width: '150px' }}>
              <Play size={16} fill="#fff" />
              Resume
            </button>
          </div>
        ) : (
          <div
            className="nonogram-grid-wrapper"
            style={{
              gridTemplateColumns: `[row-clues] ${maxCluesRowLength * 22}px [board] ${width * cellSize}px`,
              gridTemplateRows: `[col-clues] ${maxCluesColHeight * 22}px [board] ${height * cellSize}px`
            }}
          >
            {/* Top-Left Corner Spacer */}
            <div style={{ gridColumn: 'row-clues', gridRow: 'col-clues', borderRight: '2px solid var(--border-color)', borderBottom: '2px solid var(--border-color)', height: '100%', width: '100%' }} />

            {/* Column Clues */}
            <div
              className="clue-col-bar"
              style={{
                gridColumn: 'board',
                gridRow: 'col-clues',
                gridTemplateColumns: `repeat(${width}, 1fr)`
              }}
            >
              {colClues.map((clueList, cIdx) => {
                const paddingCount = maxCluesColHeight - clueList.length;
                const paddedClues = [...new Array(paddingCount).fill(null), ...clueList];
                const isHovered = hoveredCol === cIdx;
                
                return (
                  <div
                    key={`col-clue-${cIdx}`}
                    className={`col-clue-cell ${cIdx % 5 === 4 ? 'fifth-col' : ''} ${isHovered ? 'highlight-line' : ''}`}
                  >
                    {paddedClues.map((clueNum, idx) => {
                      if (clueNum === null) return <div key={`empty-${idx}`} style={{ height: '18px' }} />;
                      const clueIdx = idx - paddingCount;
                      const isCompleted = colCluesCompleted[cIdx]?.[clueIdx];
                      return (
                        <span
                          key={`col-clue-${cIdx}-${idx}`}
                          className={`col-clue-number ${isCompleted ? 'completed' : ''}`}
                          onClick={() => toggleColClueCross(cIdx, clueIdx)}
                          title="Click to cross off"
                        >
                          {clueNum}
                        </span>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Row Clues */}
            <div
              className="clue-row-bar"
              style={{
                gridColumn: 'row-clues',
                gridRow: 'board',
                gridTemplateRows: `repeat(${height}, 1fr)`,
                height: `${height * cellSize}px`
              }}
            >
              {rowClues.map((clueList, rIdx) => {
                const paddingCount = maxCluesRowLength - clueList.length;
                const paddedClues = [...new Array(paddingCount).fill(null), ...clueList];
                const isHovered = hoveredRow === rIdx;

                return (
                  <div
                    key={`row-clue-${rIdx}`}
                    className={`row-clue-cell ${rIdx % 5 === 4 ? 'fifth-row' : ''} ${isHovered ? 'highlight-line' : ''}`}
                    style={{ height: `${cellSize}px` }}
                  >
                    {paddedClues.map((clueNum, idx) => {
                      if (clueNum === null) return <span key={`empty-${idx}`} style={{ width: '14px' }} />;
                      const clueIdx = idx - paddingCount;
                      const isCompleted = rowCluesCompleted[rIdx]?.[clueIdx];
                      return (
                        <span
                          key={`row-clue-${rIdx}-${idx}`}
                          className={`row-clue-number ${isCompleted ? 'completed' : ''}`}
                          onClick={() => toggleRowClueCross(rIdx, clueIdx)}
                          title="Click to cross off"
                        >
                          {clueNum}
                        </span>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Board Cells */}
            <div
              className="board-grid"
              style={{
                gridColumn: 'board',
                gridRow: 'board',
                gridTemplateColumns: `repeat(${width}, 1fr)`,
                gridTemplateRows: `repeat(${height}, 1fr)`,
                height: `${height * cellSize}px`
              }}
              onContextMenu={(e) => e.preventDefault()} // prevent browser context menu
            >
              {grid.map((row, r) =>
                row.map((val, c) => {
                  const isRowFifth = r % 5 === 4;
                  const isColFifth = c % 5 === 4;
                  
                  // Construct dynamic cell classes
                  let cellClass = 'board-cell';
                  if (isColFifth) cellClass += ' fifth-col';
                  if (isRowFifth) cellClass += ' fifth-row';
                  if (hoveredRow === r) cellClass += ' highlight-row';
                  if (hoveredCol === c) cellClass += ' highlight-col';
                  
                  if (val === 1) cellClass += ' state-filled';
                  else if (val === 2) cellClass += ' state-crossed';
                  else if (val === 3) cellClass += ' state-error';

                  return (
                    <div
                      key={`cell-${r}-${c}`}
                      className={cellClass}
                      style={{
                        width: `${cellSize}px`,
                        height: `${cellSize}px`,
                        // Apply custom color if solved and preset color is available
                        backgroundColor: val === 1 && colorsGrid && colorsGrid[r]?.[c] ? colorsGrid[r][c] : undefined
                      }}
                      onMouseDown={(e) => handleMouseDown(r, c, e)}
                      onMouseEnter={() => handleMouseEnter(r, c)}
                      onMouseLeave={() => {
                        setHoveredRow(null);
                        setHoveredCol(null);
                      }}
                    />
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Control Buttons */}
      <div className="game-controls">
        <button className="action-btn" onClick={handleUndo} disabled={undoStack.length === 0 || isPaused}>
          <Undo2 size={16} />
          Undo
        </button>
        <button className="action-btn" onClick={handleRedo} disabled={redoStack.length === 0 || isPaused}>
          <Redo2 size={16} />
          Redo
        </button>
        <button className="action-btn" onClick={handleRevealHint} disabled={isPaused}>
          <Lightbulb size={16} />
          Hint
        </button>
        <button className="action-btn" onClick={handleReset} disabled={isPaused}>
          <RotateCcw size={16} />
          Reset
        </button>
      </div>

      {/* Gameplay Settings */}
      <div
        style={{
          display: 'flex',
          gap: '24px',
          marginTop: '20px',
          fontSize: '14px',
          color: 'var(--text-secondary)',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          padding: '12px 24px',
          borderRadius: '12px'
        }}
      >
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={zenMode}
            onChange={(e) => setZenMode(e.target.checked)}
            style={{ accentColor: 'var(--accent)' }}
          />
          Zen Mode (No lives, manual check)
        </label>
        
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={autoCross}
            onChange={(e) => setAutoCross(e.target.checked)}
            style={{ accentColor: 'var(--accent)' }}
          />
          Auto-fill Crosses
        </label>
      </div>
    </div>
  );
};
export default GameGrid;
