import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, Clock, RefreshCw, Home, ArrowRight } from 'lucide-react';
import type { Difficulty } from '../utils/solver';

interface WinScreenProps {
  levelName: string;
  width: number;
  height: number;
  solutionGrid: number[][];
  colorsGrid?: string[][];
  timeTaken: number; // in seconds
  mistakes: number;
  hintsUsed: number;
  isCustom: boolean;
  isCampaign: boolean;
  difficulty?: Difficulty;
  hasNextLevel: boolean;
  onNextLevel?: () => void;
  onRestart: () => void;
  onHome: () => void;
}

export const WinScreen: React.FC<WinScreenProps> = ({
  levelName,
  width,
  height,
  solutionGrid,
  colorsGrid,
  timeTaken,
  mistakes,
  hintsUsed,
  isCustom,
  isCampaign,
  difficulty,
  hasNextLevel,
  onNextLevel,
  onRestart,
  onHome
}) => {
  useEffect(() => {
    // Pop a beautiful confetti shower!
    const duration = 2.5 * 1000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#aa3bff', '#bc6cff', '#1affc4', '#ff007f', '#ffcc00']
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#aa3bff', '#bc6cff', '#1affc4', '#ff007f', '#ffcc00']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    
    frame();
  }, []);

  const formatTime = (secs: number): string => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="win-screen-overlay">
      <div className="win-card glass">
        <div style={{ display: 'inline-flex', padding: '16px', background: 'rgba(var(--accent-rgb), 0.1)', borderRadius: '50%', marginBottom: '16px', color: 'var(--accent)' }}>
          <Trophy size={48} className="logo-icon" />
        </div>
        
        <h2 className="win-title">Puzzle Solved!</h2>
        <p className="win-subtitle">
          {levelName} • {width}x{height} {difficulty && difficulty !== 'unsolvable' ? `• ${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}` : ''}
        </p>

        {/* Reveal Pixel Art */}
        <div className="art-reveal-container">
          <div
            className="reveal-grid"
            style={{
              gridTemplateColumns: `repeat(${width}, 1fr)`,
              width: width === 5 ? '120px' : width === 10 ? '200px' : '260px',
              maxWidth: '100%'
            }}
          >
            {solutionGrid.map((row, r) =>
              row.map((val, c) => {
                const cellColor = val === 1 && colorsGrid && colorsGrid[r]?.[c] 
                  ? colorsGrid[r][c] 
                  : (val === 1 ? 'var(--cell-filled)' : 'transparent');
                return (
                  <div
                    key={`${r}-${c}`}
                    className="reveal-cell"
                    style={{
                      backgroundColor: cellColor
                    }}
                  />
                );
              })
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-box">
            <div className="stat-val">
              <Clock size={16} style={{ marginRight: '6px', verticalAlign: 'middle', color: 'var(--accent)' }} />
              <span>{formatTime(timeTaken)}</span>
            </div>
            <div className="stat-lbl">Time</div>
          </div>
          
          <div className="stat-box">
            <div className="stat-val" style={{ color: mistakes > 0 ? '#e74c3c' : 'inherit' }}>
              {mistakes}
            </div>
            <div className="stat-lbl">Mistakes</div>
          </div>

          <div className="stat-box">
            <div className="stat-val">
              {hintsUsed}
            </div>
            <div className="stat-lbl">Hints</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {isCampaign && hasNextLevel && onNextLevel && (
            <button className="action-btn primary" onClick={onNextLevel}>
              Next Level
              <ArrowRight size={18} />
            </button>
          )}

          {!isCampaign && !isCustom && (
            <button className="action-btn primary" onClick={onRestart}>
              <RefreshCw size={16} />
              Generate Another
            </button>
          )}

          <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
            <button className="action-btn" onClick={onRestart}>
              <RefreshCw size={16} />
              Play Again
            </button>
            <button className="action-btn" onClick={onHome}>
              <Home size={16} />
              Home Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default WinScreen;
