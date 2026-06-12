import { useState, useEffect } from 'react';
import { Sparkles, Volume2, VolumeX, Palette } from 'lucide-react';
import { soundManager } from './utils/sound';
import { PRESET_LEVELS } from './utils/presets';
import type { PresetLevel } from './utils/presets';
import type { GeneratedLevel } from './utils/generator';
import type { Difficulty } from './utils/solver';
import { LevelSelector } from './components/LevelSelector';
import { LevelCreator } from './components/LevelCreator';
import { decodeLevel } from './utils/presets';
import { GameGrid } from './components/GameGrid';
import { WinScreen } from './components/WinScreen';
import './App.css';

type Screen = 'SELECTOR' | 'GAMEPLAY' | 'CREATOR';
type Theme = 'midnight' | 'cyberpunk' | 'forest' | 'sunset' | 'slate';

// Helper to parse URL for shared level codes
const getInitialConfig = () => {
  if (typeof window === 'undefined') {
    return { screen: 'SELECTOR' as Screen, activeLevel: null };
  }
  const params = new URLSearchParams(window.location.search);
  const code = params.get('level');
  if (code) {
    const decoded = decodeLevel(code);
    if (decoded) {
      // Clean URL query parameters to avoid reloading custom level on page refresh
      window.history.replaceState({}, document.title, window.location.pathname);
      return {
        screen: 'GAMEPLAY' as Screen,
        activeLevel: {
          id: 'custom_shared',
          name: decoded.name || 'Shared Custom Level',
          width: decoded.width,
          height: decoded.height,
          grid: decoded.grid,
          colors: decoded.colors,
          isCustom: true,
          isCampaign: false
        }
      };
    }
  }
  return { screen: 'SELECTOR' as Screen, activeLevel: null };
};

function App() {
  const initialConfig = getInitialConfig();
  const [screen, setScreen] = useState<Screen>(initialConfig.screen);
  
  // Theme & Sound Globals
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('nonogram_theme');
    return (saved as Theme) || 'midnight';
  });
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem('nonogram_sound_enabled');
    return saved === null ? true : saved === 'true';
  });

  const [showThemeMenu, setShowThemeMenu] = useState(false);

  // Active Level Data
  const [activeLevel, setActiveLevel] = useState<{
    id: string;
    name: string;
    width: number;
    height: number;
    grid: number[][];
    colors?: string[][];
    isCustom: boolean;
    isCampaign: boolean;
    difficulty?: Difficulty;
  } | null>(initialConfig.activeLevel);

  // Win Stats Modal
  const [showWinScreen, setShowWinScreen] = useState(false);
  const [winStats, setWinStats] = useState<{
    timeTaken: number;
    mistakes: number;
    hintsUsed: number;
  } | null>(null);

  // Apply Theme on load/change
  useEffect(() => {
    document.documentElement.className = `theme-${theme}`;
    localStorage.setItem('nonogram_theme', theme);
  }, [theme]);

  // Apply Sound Config
  useEffect(() => {
    soundManager.setEnabled(soundEnabled);
    localStorage.setItem('nonogram_sound_enabled', String(soundEnabled));
  }, [soundEnabled]);

  // Preset selected
  const handleSelectPreset = (preset: PresetLevel) => {
    setActiveLevel({
      id: preset.id,
      name: preset.name,
      width: preset.width,
      height: preset.height,
      grid: preset.grid,
      colors: preset.colors,
      isCustom: false,
      isCampaign: true,
      difficulty: preset.difficulty
    });
    setScreen('GAMEPLAY');
  };

  // Procedural selected
  const handleSelectProcedural = (level: GeneratedLevel) => {
    setActiveLevel({
      id: `procedural_${Date.now()}`,
      name: `Procedural ${level.width}x${level.height}`,
      width: level.width,
      height: level.height,
      grid: level.grid,
      isCustom: false,
      isCampaign: false,
      difficulty: level.difficulty
    });
    setScreen('GAMEPLAY');
  };

  // Test Play custom selected
  const handleTestPlay = (custom: {
    name: string;
    width: number;
    height: number;
    grid: number[][];
    colors?: string[][];
  }) => {
    setActiveLevel({
      id: 'custom_creator',
      name: custom.name,
      width: custom.width,
      height: custom.height,
      grid: custom.grid,
      colors: custom.colors,
      isCustom: true,
      isCampaign: false
    });
    setScreen('GAMEPLAY');
  };

  // Win Handlers
  const handleWin = (stats: { timeTaken: number; mistakes: number; hintsUsed: number }) => {
    setWinStats(stats);
    setShowWinScreen(true);

    // If campaign, save to localStorage
    if (activeLevel && activeLevel.isCampaign) {
      try {
        const saved = localStorage.getItem('nonogram_completed_campaigns');
        const completed = saved ? JSON.parse(saved) : [];
        if (!completed.includes(activeLevel.id)) {
          completed.push(activeLevel.id);
          localStorage.setItem('nonogram_completed_campaigns', JSON.stringify(completed));
        }
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Check next level availability
  const getNextLevelInfo = (): { hasNext: boolean; nextPreset?: PresetLevel } => {
    if (!activeLevel || !activeLevel.isCampaign) return { hasNext: false };
    const currentIdx = PRESET_LEVELS.findIndex(level => level.id === activeLevel.id);
    if (currentIdx !== -1 && currentIdx < PRESET_LEVELS.length - 1) {
      return { hasNext: true, nextPreset: PRESET_LEVELS[currentIdx + 1] };
    }
    return { hasNext: false };
  };

  const handleNextLevel = () => {
    const { hasNext, nextPreset } = getNextLevelInfo();
    if (hasNext && nextPreset) {
      setShowWinScreen(false);
      setWinStats(null);
      handleSelectPreset(nextPreset);
    }
  };

  const handleRestartLevel = () => {
    setShowWinScreen(false);
    setWinStats(null);
    // Force re-renders GameGrid by recreating the activeLevel identity
    if (activeLevel) {
      setActiveLevel({ ...activeLevel });
    }
  };

  const handleHomeMenu = () => {
    setShowWinScreen(false);
    setWinStats(null);
    setActiveLevel(null);
    setScreen('SELECTOR');
  };

  const { hasNext: campaignHasNext } = getNextLevelInfo();

  return (
    <div className="app-container">
      {/* Global Header */}
      <header className="app-header">
        <div className="logo-container" onClick={handleHomeMenu} style={{ cursor: 'pointer' }}>
          <Sparkles className="logo-icon" size={26} />
          <h1>NanoLogic</h1>
        </div>

        <div className="header-controls">
          {/* Sound Toggle */}
          <button
            className="control-btn"
            onClick={() => setSoundEnabled(s => !s)}
            title={soundEnabled ? 'Mute Sounds' : 'Unmute Sounds'}
          >
            {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>

          {/* Theme Switcher Dropdown */}
          <div className="theme-dropdown">
            <button
              className="control-btn"
              onClick={() => setShowThemeMenu(m => !m)}
              title="Change Theme"
            >
              <Palette size={20} />
            </button>

            {showThemeMenu && (
              <>
                <div style={{ position: 'fixed', inset: 0, zIndex: 90 }} onClick={() => setShowThemeMenu(false)} />
                <div className="theme-menu">
                  {(['midnight', 'cyberpunk', 'forest', 'sunset', 'slate'] as Theme[]).map((t) => (
                    <button
                      key={t}
                      className={`theme-option ${theme === t ? 'active' : ''}`}
                      onClick={() => {
                        setTheme(t);
                        setShowThemeMenu(false);
                      }}
                    >
                      <span style={{ textTransform: 'capitalize' }}>
                        {t === 'midnight' ? 'Midnight Neon' : t === 'slate' ? 'Slate Light' : t}
                      </span>
                      <span
                        className="theme-dot"
                        style={{
                          background:
                            t === 'midnight' ? '#bc6cff' :
                            t === 'cyberpunk' ? '#1affc4' :
                            t === 'forest' ? '#27ae60' :
                            t === 'sunset' ? '#ffab40' : '#1e293b'
                        }}
                      />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Screen Orchestrator */}
      {screen === 'SELECTOR' && (
        <LevelSelector
          onSelectPreset={handleSelectPreset}
          onSelectProcedural={handleSelectProcedural}
          onGoToCreator={() => setScreen('CREATOR')}
        />
      )}

      {screen === 'CREATOR' && (
        <LevelCreator
          onBack={handleHomeMenu}
          onTestPlay={handleTestPlay}
        />
      )}

      {screen === 'GAMEPLAY' && activeLevel && (
        <GameGrid
          levelName={activeLevel.name}
          width={activeLevel.width}
          height={activeLevel.height}
          solutionGrid={activeLevel.grid}
          colorsGrid={activeLevel.colors}
          difficulty={activeLevel.difficulty}
          isCustom={activeLevel.isCustom}
          isCampaign={activeLevel.isCampaign}
          onBack={handleHomeMenu}
          onWin={handleWin}
        />
      )}

      {/* Victory Celebration Overlay */}
      {showWinScreen && winStats && activeLevel && (
        <WinScreen
          levelName={activeLevel.name}
          width={activeLevel.width}
          height={activeLevel.height}
          solutionGrid={activeLevel.grid}
          colorsGrid={activeLevel.colors}
          timeTaken={winStats.timeTaken}
          mistakes={winStats.mistakes}
          hintsUsed={winStats.hintsUsed}
          isCustom={activeLevel.isCustom}
          isCampaign={activeLevel.isCampaign}
          difficulty={activeLevel.difficulty}
          hasNextLevel={campaignHasNext}
          onNextLevel={handleNextLevel}
          onRestart={handleRestartLevel}
          onHome={handleHomeMenu}
        />
      )}
    </div>
  );
}

export default App;
