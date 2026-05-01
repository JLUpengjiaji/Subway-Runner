import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';
import { Renderer } from '../game/Renderer';
import { GameState, PowerUpType, ActivePowerUp } from '../game/types';
import { StartScreen } from './StartScreen';
import { PauseScreen } from './PauseScreen';
import { GameOverScreen } from './GameOverScreen';
import { Instructions } from './Instructions';
import { Leaderboard } from './Leaderboard';
import { useLocalStorage } from '../hooks/useLocalStorage';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;

export const Game: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [isNewHighScore, setIsNewHighScore] = useState(false);
  const [uiData, setUiData] = useState({
    score: 0,
    coins: 0,
    lives: 3,
    speed: 5,
    powerUps: [] as ActivePowerUp[]
  });
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const gameEngineRef = useRef<GameEngine | null>(null);
  const animationFrameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const uiUpdateTimerRef = useRef<number>(0);
  
  const { leaderboard, loadLeaderboard, saveScore, clearLeaderboard } = useLocalStorage();

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  useEffect(() => {
    if (canvasRef.current && !rendererRef.current) {
      console.log('Initializing Renderer...');
      rendererRef.current = new Renderer(canvasRef.current);
      console.log('Renderer initialized');
    }
  }, []);

  const initGameEngine = useCallback(() => {
    console.log('Initializing GameEngine...');
    gameEngineRef.current = new GameEngine();
    console.log('GameEngine initialized');
    
    setUiData({
      score: 0,
      coins: 0,
      lives: 3,
      speed: 5,
      powerUps: []
    });
  }, []);

  const performRender = useCallback(() => {
    if (!rendererRef.current || !gameEngineRef.current) {
      console.log('Cannot render: renderer or engine not ready');
      return;
    }
    
    const engine = gameEngineRef.current;
    
    try {
      rendererRef.current.render(
        engine.getPlayer(),
        engine.getObstacles(),
        engine.getCoins(),
        engine.getPowerUps(),
        engine.getSegments(),
        engine.getTrains(),
        engine.getGameData().speed
      );
    } catch (e) {
      console.error('Render error:', e);
    }
  }, []);

  const gameLoop = useCallback((currentTime: number) => {
    if (gameState !== GameState.PLAYING) {
      return;
    }

    if (!gameEngineRef.current) {
      console.log('Game loop: engine not ready');
      animationFrameRef.current = requestAnimationFrame(gameLoop);
      return;
    }

    const deltaTime = lastTimeRef.current ? currentTime - lastTimeRef.current : 16;
    lastTimeRef.current = currentTime;

    try {
      const engine = gameEngineRef.current;
      const result = engine.update(deltaTime);
      
      performRender();
      
      uiUpdateTimerRef.current += deltaTime;
      if (uiUpdateTimerRef.current > 50) {
        const gameData = engine.getGameData();
        setUiData({
          score: gameData.score,
          coins: gameData.coins,
          lives: gameData.lives,
          speed: gameData.speed,
          powerUps: gameData.powerUps
        });
        uiUpdateTimerRef.current = 0;
      }
      
      if (result.isGameOver) {
        console.log('Game Over detected');
        const finalData = engine.getGameData();
        
        const highScore = leaderboard.length > 0 ? leaderboard[0].score : 0;
        const isNew = Math.floor(finalData.score) > highScore;
        setIsNewHighScore(isNew);
        
        saveScore(finalData.score, finalData.coins);
        setGameState(GameState.GAME_OVER);
        return;
      }
      
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    } catch (error) {
      console.error('Game loop error:', error);
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    }
  }, [gameState, leaderboard, saveScore, performRender]);

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      console.log('Starting game loop...');
      lastTimeRef.current = 0;
      uiUpdateTimerRef.current = 0;
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    }
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [gameState, gameLoop]);

  useEffect(() => {
    if (gameState === GameState.PAUSED && rendererRef.current && gameEngineRef.current) {
      performRender();
    }
  }, [gameState, performRender]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      if (gameState === GameState.PLAYING) {
        setGameState(GameState.PAUSED);
      } else if (gameState === GameState.PAUSED) {
        setGameState(GameState.PLAYING);
      }
      return;
    }

    if (gameState !== GameState.PLAYING || !gameEngineRef.current) return;

    const engine = gameEngineRef.current;
    
    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        console.log('Left pressed');
        engine.moveLeft();
        break;
      case 'ArrowRight':
        e.preventDefault();
        console.log('Right pressed');
        engine.moveRight();
        break;
      case 'ArrowUp':
        e.preventDefault();
        console.log('Up pressed - Jump');
        engine.jump();
        break;
      case 'ArrowDown':
        e.preventDefault();
        console.log('Down pressed - Slide');
        engine.slide();
        break;
    }
  }, [gameState]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  const startGame = useCallback(() => {
    console.log('Start Game clicked');
    initGameEngine();
    setGameState(GameState.PLAYING);
  }, [initGameEngine]);

  const pauseGame = useCallback(() => {
    if (gameState === GameState.PLAYING) {
      setGameState(GameState.PAUSED);
    } else if (gameState === GameState.PAUSED) {
      setGameState(GameState.PLAYING);
    }
  }, [gameState]);

  const resumeGame = useCallback(() => {
    setGameState(GameState.PLAYING);
  }, []);

  const restartGame = useCallback(() => {
    console.log('Restart Game clicked');
    initGameEngine();
    setGameState(GameState.PLAYING);
  }, [initGameEngine]);

  const goToMainMenu = useCallback(() => {
    setGameState(GameState.START);
    setShowInstructions(false);
    setShowLeaderboard(false);
  }, []);

  const getPowerUpName = (type: PowerUpType): string => {
    switch (type) {
      case PowerUpType.MAGNET: return '磁铁';
      case PowerUpType.SHIELD: return '护盾';
      case PowerUpType.DOUBLE_SCORE: return '双倍积分';
      default: return '';
    }
  };

  const getPowerUpColor = (type: PowerUpType): string => {
    switch (type) {
      case PowerUpType.MAGNET: return '#ff00ff';
      case PowerUpType.SHIELD: return '#00ff00';
      case PowerUpType.DOUBLE_SCORE: return '#00ffff';
      default: return '#ffffff';
    }
  };

  const highScore = leaderboard.length > 0 ? leaderboard[0] : null;

  return (
    <div className="game-container">
      <div className="game-canvas-wrapper">
        <canvas 
          ref={canvasRef} 
          className="game-canvas"
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          style={{ width: '100%', height: '100%', maxWidth: '1200px', maxHeight: '800px' }}
        />
        
        {gameState === GameState.START && (
          <StartScreen
            onStart={startGame}
            onShowInstructions={() => setShowInstructions(true)}
            onShowLeaderboard={() => setShowLeaderboard(true)}
            highScore={highScore}
          />
        )}
        
        {(gameState === GameState.PLAYING || gameState === GameState.PAUSED) && (
          <div className="hud-overlay">
            <div className="hud-top">
              <div className="hud-left">
                <div className="hud-stat">
                  <div className="hud-label">得分</div>
                  <div className="hud-value hud-value--score">{Math.floor(uiData.score).toLocaleString()}</div>
                </div>
                <div className="hud-stat">
                  <span className="coin-icon">$</span>
                  <span className="hud-value">{uiData.coins}</span>
                </div>
              </div>
              
              <div className="hud-right">
                <div className="hud-stat">
                  <div className="hud-label">生命</div>
                  <div className="lives-container">
                    {[0, 1, 2].map(i => (
                      <span 
                        key={i} 
                        className={`life-heart ${i < uiData.lives ? 'life-heart--active' : ''}`}
                      >
                        ❤
                      </span>
                    ))}
                  </div>
                </div>
                <div className="hud-stat">
                  <div className="hud-label">速度</div>
                  <div className="hud-value hud-value--speed">{uiData.speed.toFixed(1)}x</div>
                </div>
              </div>
            </div>

            {uiData.powerUps.length > 0 && (
              <div className="power-ups-bar">
                {uiData.powerUps.map((powerUp, index) => (
                  <div 
                    key={index} 
                    className="power-up-item"
                    style={{ borderColor: getPowerUpColor(powerUp.type) }}
                  >
                    <div className="power-up-name">{getPowerUpName(powerUp.type)}</div>
                    <div className="power-up-timer">
                      <div 
                        className="power-up-progress"
                        style={{ 
                          width: `${(powerUp.remainingTime / powerUp.duration) * 100}%`,
                          backgroundColor: getPowerUpColor(powerUp.type)
                        }}
                      />
                    </div>
                    <div className="power-up-time">
                      {(powerUp.remainingTime / 1000).toFixed(1)}s
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="controls-hint">
              <div className="key-hints">
                <span className="key-box">←</span><span className="hint-text">左移</span>
                <span className="key-box">→</span><span className="hint-text">右移</span>
                <span className="key-box">↑</span><span className="hint-text">跳跃</span>
                <span className="key-box">↓</span><span className="hint-text">下滑</span>
                <span className="key-box">ESC</span><span className="hint-text">暂停</span>
              </div>
            </div>

            <button 
              className="pause-button"
              onClick={pauseGame}
            >
              {gameState === GameState.PAUSED ? '▶ 继续' : '⏸ 暂停'}
            </button>
          </div>
        )}
        
        {gameState === GameState.PAUSED && (
          <PauseScreen
            onResume={resumeGame}
            onRestart={restartGame}
            onMainMenu={goToMainMenu}
          />
        )}

        {gameState === GameState.GAME_OVER && (
          <GameOverScreen
            score={uiData.score}
            coins={uiData.coins}
            isNewHighScore={isNewHighScore}
            onRestart={restartGame}
            onMainMenu={goToMainMenu}
          />
        )}
      </div>

      {showInstructions && (
        <Instructions onClose={() => setShowInstructions(false)} />
      )}

      {showLeaderboard && (
        <Leaderboard
          scores={leaderboard}
          onClose={() => setShowLeaderboard(false)}
          onClear={clearLeaderboard}
        />
      )}
    </div>
  );
};
