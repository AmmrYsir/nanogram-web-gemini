import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Trash2, Share2, Play, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { solveNonogram, generateClues } from '../utils/solver';
import type { Difficulty } from '../utils/solver';
import { PALETTE } from '../utils/presets';

interface LevelCreatorProps {
  onBack: () => void;
  onTestPlay: (customLevel: {
    name: string;
    width: number;
    height: number;
    grid: number[][];
    colors?: string[][];
  }) => void;
}

// Fixed color palette imported from presets

export const LevelCreator: React.FC<LevelCreatorProps> = ({ onBack, onTestPlay }) => {
  const [size, setSize] = useState<5 | 10 | 15>(10);
  const [levelName, setLevelName] = useState('My Pixel Art');
  const [grid, setGrid] = useState<number[][]>(() =>
    Array.from({ length: 10 }, () => new Array(10).fill(0))
  );
  const [colors, setColors] = useState<string[][]>(() =>
    Array.from({ length: 10 }, () => new Array(10).fill(''))
  );
  const [selectedColorIdx, setSelectedColorIdx] = useState(7); // Default to Black (index 7)
  
  // Solvability status
  const [solvability, setSolvability] = useState<{
    checked: boolean;
    solvable: boolean;
    difficulty: Difficulty;
  }>({ checked: false, solvable: false, difficulty: 'unsolvable' });

  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const isDrawing = useRef(false);

  const resetGrid = () => {
    const newGrid = Array.from({ length: size }, () => new Array(size).fill(0));
    const newColors = Array.from({ length: size }, () => new Array(size).fill(''));
    setGrid(newGrid);
    setColors(newColors);
    setSolvability({ checked: false, solvable: false, difficulty: 'unsolvable' });
    setShareUrl('');
    setCopied(false);
  };

  const handleSizeChange = (newSize: 5 | 10 | 15) => {
    setSize(newSize);
    const newGrid = Array.from({ length: newSize }, () => new Array(newSize).fill(0));
    const newColors = Array.from({ length: newSize }, () => new Array(newSize).fill(''));
    setGrid(newGrid);
    setColors(newColors);
    setSolvability({ checked: false, solvable: false, difficulty: 'unsolvable' });
    setShareUrl('');
    setCopied(false);
  };

  // Run solver to see if the current sketch is a logically solvable nonogram
  const checkSolvability = () => {
    // Check if there are any filled cells
    let filledCount = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === 1) filledCount++;
      }
    }

    if (filledCount === 0) {
      setSolvability({ checked: true, solvable: false, difficulty: 'unsolvable' });
      return;
    }

    const { rowClues, colClues } = generateClues(grid);
    const result = solveNonogram(rowClues, colClues, size, size, 15);

    if (result.solvedGrid !== null && result.difficulty !== 'unsolvable') {
      setSolvability({
        checked: true,
        solvable: true,
        difficulty: result.difficulty
      });
    } else {
      setSolvability({
        checked: true,
        solvable: false,
        difficulty: 'unsolvable'
      });
    }
  };

  // Paint a cell
  const handleCellPaint = (r: number, c: number, forceErase = false) => {
    const newGrid = grid.map(row => [...row]);
    const newColors = colors.map(row => [...row]);

    const activeSwatch = PALETTE[selectedColorIdx];
    
    if (activeSwatch.color === 'transparent' || forceErase) {
      newGrid[r][c] = 0;
      newColors[r][c] = '';
    } else {
      newGrid[r][c] = 1;
      newColors[r][c] = activeSwatch.color;
    }

    setGrid(newGrid);
    setColors(newColors);
    
    // Clear solvability and share URL state since board changed
    setSolvability({ checked: false, solvable: false, difficulty: 'unsolvable' });
    setShareUrl('');
    setCopied(false);
  };

  // Drag painting event handlers
  const handleMouseDown = (r: number, c: number, e: React.MouseEvent) => {
    e.preventDefault();
    isDrawing.current = true;
    const isRightClick = e.button === 2;
    handleCellPaint(r, c, isRightClick);
  };

  const handleMouseEnter = (r: number, c: number, e: React.MouseEvent) => {
    if (isDrawing.current) {
      const isRightClick = e.buttons === 2;
      handleCellPaint(r, c, isRightClick);
    }
  };

  const handleMouseUp = () => {
    isDrawing.current = false;
  };

  useEffect(() => {
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // Generate share link
  // Code format: size(2 chars) + name(base64) + ';' + grid color indexes (W*H chars)
  const generateShareLink = () => {
    const sizeStr = size.toString().padStart(2, '0');
    const encodedName = btoa(encodeURIComponent(levelName));
    
    // Flatten grid into string of chars matching PALETTE indices
    let gridStr = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === 0) {
          gridStr += '0';
        } else {
          // Find matching palette color index
          const color = colors[r][c];
          const paletteIdx = PALETTE.findIndex(p => p.color === color);
          gridStr += paletteIdx !== -1 ? paletteIdx.toString() : '7';
        }
      }
    }

    const levelCode = `${sizeStr}${encodedName};${gridStr}`;
    const codeBase64 = btoa(levelCode);
    const url = `${window.location.origin}${window.location.pathname}?level=${codeBase64}`;
    
    setShareUrl(url);
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  // Load custom play
  const handleTestPlay = () => {
    onTestPlay({
      name: levelName,
      width: size,
      height: size,
      grid: grid,
      colors: colors
    });
  };

  return (
    <div className="creator-container">
      <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
        <button className="control-btn" onClick={onBack}>
          <ArrowLeft size={18} />
        </button>
        <h2 style={{ fontSize: '24px', fontWeight: 800 }}>Pixel Art Level Creator</h2>
      </div>

      <div className="creator-panel">
        <div style={{ width: '100%', marginBottom: '20px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px', textTransform: 'uppercase' }}>
            Level Name
          </label>
          <input
            type="text"
            value={levelName}
            onChange={(e) => setLevelName(e.target.value)}
            style={{
              width: '100%',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              padding: '12px 16px',
              borderRadius: '10px',
              fontSize: '16px',
              fontWeight: 600,
              outline: 'none'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          {([5, 10, 15] as const).map((s) => (
            <button
              key={s}
              className={`option-chip ${size === s ? 'active' : ''}`}
              style={{ minWidth: '80px', flex: 'none' }}
              onClick={() => handleSizeChange(s)}
            >
              {s} x {s}
            </button>
          ))}
        </div>

        <div className="palette-container">
          {PALETTE.map((swatch, idx) => (
            <button
              key={swatch.name}
              className={`color-swatch ${selectedColorIdx === idx ? 'active' : ''}`}
              style={{
                backgroundColor: swatch.color === 'transparent' ? '#fff' : swatch.color,
                backgroundImage: swatch.color === 'transparent' ? 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)' : 'none',
                backgroundSize: '8px 8px',
                backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0'
              }}
              onClick={() => setSelectedColorIdx(idx)}
              title={swatch.name}
            >
              {swatch.color === 'transparent' && (
                <Trash2 size={14} color="#333" />
              )}
            </button>
          ))}
        </div>

        <div
          className="creator-grid"
          style={{
            gridTemplateColumns: `repeat(${size}, 1fr)`,
            width: size === 5 ? '200px' : size === 10 ? '340px' : '420px',
            maxWidth: '100%'
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {grid.map((row, r) =>
            row.map((val, c) => (
              <div
                key={`${r}-${c}`}
                className="creator-cell"
                style={{
                  backgroundColor: val === 1 ? colors[r][c] : 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)'
                }}
                onMouseDown={(e) => handleMouseDown(r, c, e)}
                onMouseEnter={(e) => handleMouseEnter(r, c, e)}
              />
            ))
          )}
        </div>

        <div style={{ width: '100%', fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', gap: '6px', alignItems: 'center', justifyContent: 'center', margin: '8px 0' }}>
          <Info size={14} />
          <span>Left-click drag to draw. Right-click drag to erase.</span>
        </div>

        {solvability.checked && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 16px',
              borderRadius: '10px',
              width: '100%',
              margin: '12px 0',
              background: solvability.solvable ? 'rgba(39, 174, 96, 0.15)' : 'rgba(231, 76, 60, 0.15)',
              border: `1px solid ${solvability.solvable ? '#2ecc71' : '#e74c3c'}`,
              color: solvability.solvable ? '#2ecc71' : '#e74c3c'
            }}
          >
            {solvability.solvable ? (
              <>
                <CheckCircle2 size={20} />
                <div>
                  <strong style={{ display: 'block', fontSize: '14px' }}>Logically Solvable!</strong>
                  <span style={{ fontSize: '12px', opacity: 0.9 }}>
                    Difficulty: <span style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>{solvability.difficulty}</span>. Users can solve this logic-only.
                  </span>
                </div>
              </>
            ) : (
              <>
                <AlertTriangle size={20} />
                <div>
                  <strong style={{ display: 'block', fontSize: '14px' }}>Solvability Warning</strong>
                  <span style={{ fontSize: '12px', opacity: 0.9 }}>
                    This layout cannot be solved uniquely by logic alone. Players will need to guess.
                  </span>
                </div>
              </>
            )}
          </div>
        )}

        <div className="creator-actions">
          <button className="action-btn" onClick={resetGrid}>
            <Trash2 size={16} />
            Reset
          </button>
          
          <button className="action-btn" onClick={checkSolvability}>
            Check Solvability
          </button>
        </div>

        <div className="creator-actions">
          <button
            className="action-btn primary"
            onClick={generateShareLink}
            disabled={grid.flat().filter(v => v === 1).length === 0}
          >
            <Share2 size={16} />
            {copied ? 'Copied Link!' : 'Get Share Link'}
          </button>

          <button
            className="action-btn primary"
            onClick={handleTestPlay}
            disabled={grid.flat().filter(v => v === 1).length === 0}
          >
            <Play size={16} fill="#fff" />
            Play Test
          </button>
        </div>

        {shareUrl && (
          <div style={{ marginTop: '16px', width: '100%', wordBreak: 'break-all', fontSize: '12px', background: 'var(--bg-tertiary)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
            <strong>Level Link:</strong> {shareUrl}
          </div>
        )}
      </div>
    </div>
  );
};

// decodeLevel helper is imported from utils/presets.ts
