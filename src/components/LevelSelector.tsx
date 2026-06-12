import React, { useState } from 'react';
import { Sparkles, BookOpen, PenTool, Play, CheckCircle, Flame } from 'lucide-react';
import { PRESET_LEVELS } from '../utils/presets';
import type { PresetLevel } from '../utils/presets';
import { generateSolvableLevel } from '../utils/generator';
import type { GenStyle, GeneratedLevel } from '../utils/generator';

interface LevelSelectorProps {
  onSelectPreset: (preset: PresetLevel) => void;
  onSelectProcedural: (level: GeneratedLevel) => void;
  onGoToCreator: () => void;
}

export const LevelSelector: React.FC<LevelSelectorProps> = ({
  onSelectPreset,
  onSelectProcedural,
  onGoToCreator
}) => {
  const [activeTab, setActiveTab] = useState<'procedural' | 'campaign'>('procedural');
  
  // Procedural Settings
  const [gridSize, setGridSize] = useState<5 | 10 | 15 | 20>(10);
  const [genStyle, setGenStyle] = useState<GenStyle>('symmetric');
  const [generating, setGenerating] = useState(false);

  // Local storage for completed levels
  const [completedLevels] = useState<string[]>(() => {
    const saved = localStorage.getItem('nonogram_completed_campaigns');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return [];
  });

  const handleGenerate = () => {
    setGenerating(true);
    // Use setTimeout to yield the thread so the UI updates to show generating state
    setTimeout(() => {
      try {
        const level = generateSolvableLevel(gridSize, gridSize, genStyle);
        onSelectProcedural(level);
      } catch (e) {
        console.error('Generation failed', e);
      } finally {
        setGenerating(false);
      }
    }, 100);
  };

  return (
    <div className="dashboard">
      <div className="dashboard-hero">
        <h2>Choose Your Puzzle</h2>
        <p>Solve logically generated Nonograms or complete handcrafted pixel art.</p>
      </div>

      <div className="menu-tabs">
        <button
          className={`tab-btn ${activeTab === 'procedural' ? 'active' : ''}`}
          onClick={() => setActiveTab('procedural')}
        >
          <Sparkles size={18} />
          Procedural Generator
        </button>
        <button
          className={`tab-btn ${activeTab === 'campaign' ? 'active' : ''}`}
          onClick={() => setActiveTab('campaign')}
        >
          <BookOpen size={18} />
          Handcrafted Campaign
        </button>
      </div>

      {activeTab === 'procedural' ? (
        <div className="procedural-config">
          <div className="config-section">
            <h3>Grid Size</h3>
            <div className="config-options">
              {([5, 10, 15, 20] as const).map((size) => (
                <button
                  key={size}
                  className={`option-chip ${gridSize === size ? 'active' : ''}`}
                  onClick={() => setGridSize(size)}
                >
                  {size} x {size}
                </button>
              ))}
            </div>
          </div>

          <div className="config-section">
            <h3>Generation Style</h3>
            <div className="config-options">
              {(['symmetric', 'cellular', 'geometric', 'random'] as GenStyle[]).map((style) => (
                <button
                  key={style}
                  className={`option-chip ${genStyle === style ? 'active' : ''}`}
                  onClick={() => setGenStyle(style)}
                  style={{ textTransform: 'capitalize' }}
                >
                  {style === 'symmetric' ? 'Symmetric (Looks Good)' : style === 'cellular' ? 'Organic Blobs' : style === 'geometric' ? 'Geometric' : 'Pure Random'}
                </button>
              ))}
            </div>
          </div>

          <button
            className="start-btn"
            onClick={handleGenerate}
            disabled={generating}
          >
            {generating ? (
              <>Generating Solvable Level...</>
            ) : (
              <>
                <Play size={20} fill="#fff" />
                Generate and Play
              </>
            )}
          </button>

          <button
            className="action-btn"
            style={{ gridColumn: '1 / -1', marginTop: '16px' }}
            onClick={onGoToCreator}
          >
            <PenTool size={18} />
            Draw Custom Level & Get Share Link
          </button>
        </div>
      ) : (
        <div>
          <div className="level-grid">
            {PRESET_LEVELS.map((level) => {
              const isCompleted = completedLevels.includes(level.id);
              return (
                <div
                  key={level.id}
                  className="level-card"
                  onClick={() => onSelectPreset(level)}
                >
                  {isCompleted && (
                    <div style={{ position: 'absolute', top: 12, right: 12, color: 'var(--accent)' }}>
                      <CheckCircle size={20} fill="rgba(var(--accent-rgb), 0.2)" />
                    </div>
                  )}
                  <div className="preview-icon">
                    {isCompleted ? (
                      <Flame size={26} fill="var(--accent)" />
                    ) : (
                      <BookOpen size={26} />
                    )}
                  </div>
                  <h4>{level.name}</h4>
                  <div className="size-tag">{level.width} x {level.height}</div>
                  <span className={`diff-badge ${level.difficulty}`}>
                    {level.difficulty}
                  </span>
                </div>
              );
            })}
          </div>

          <div style={{ textAlign: 'center', marginTop: '40px' }}>
            <button className="action-btn" onClick={onGoToCreator}>
              <PenTool size={18} />
              Go to Custom Level Creator
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default LevelSelector;
