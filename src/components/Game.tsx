import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';
import { GameState, PowerUpType, ActivePowerUp } from '../game/types';
import { Renderer } from '../game/Renderer';
import { StartScreen } from './StartScreen';
import { PauseScreen } from './PauseScreen';
import { GameOverScreen } from './GameOverScreen';
import { Instructions } from './Instructions';
import { Leaderboard } from './Leaderboard';
import { useLocalStorage } from '../hooks/useLocalStorage';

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
  const gameEngineRef = useRef<GameEngine>(new GameEngine());
  const animationFrameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const uiUpdateTimerRef = useRef<number>(0);
  
  const { leaderboard, loadLeaderboard, saveScore, clearLeaderboard } = useLocalStorage();

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  useEffect(() => {
    if (canvasRef.current && !rendererRef.current) {
      rendererRef.current = new Renderer(canvasRef.current);
      
      const updateSize = () => {
        if (rendererRef.current && canvasRef.current) {
          const container = canvasRef.current.parentElement;
          if (container) {
            rendererRef.current.resize(container.clientWidth, container.clientHeight);
          }
        }
      };

      updateSize();
      window.addEventListener('resize', updateSize);
      
      return () => {
        window.removeEventListener('resize', updateSize);
      };
    }
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      if (gameState === GameState.PLAYING) {
        setGameState(GameState.PAUSED);
      } else if (gameState === GameState.PAUSED) {
        setGameState(GameState.PLAYING);
      }
      return;
    }

    if (gameState !== GameState.PLAYING) return;

    const engine = gameEngineRef.current;
    
    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        engine.moveLeft();
        break;
      case 'ArrowRight':
        e.preventDefault();
        engine.moveRight();
        break;
      case 'ArrowUp':
        e.preventDefault();
        engine.jump();
        break;
      case 'ArrowDown':
        e.preventDefault();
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

  const gameLoop = useCallback((currentTime: number) => {
    if (gameState !== GameState.PLAYING) {
      return;
    }

    const deltaTime = lastTimeRef.current ? currentTime - lastTimeRef.current : 16;
    lastTimeRef.current = currentTime;

    try {
      const engine = gameEngineRef.current;
      const result = engine.update(deltaTime);
      
      if (result.isGameOver) {
        const finalData = engine.getGameData();
        
        const highScore = leaderboard.length > 0 ? leaderboard[0].score : 0;
        const isNew = Math.floor(finalData.score) > highScore;
        setIsNewHighScore(isNew);
        
        saveScore(finalData.score, finalData.coins);
        setGameState(GameState.GAME_OVER);
        return;
      }

      if (rendererRef.current) {
        rendererRef.current.render(
          engine.getPlayer(),
          engine.getObstacles(),
          engine.getCoins(),
          engine.getPowerUps(),
          engine.getSegments()
        );
      }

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
      
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    } catch (error) {
      console.error('Game loop error:', error);
    }
  }, [gameState, leaderboard, saveScore]);

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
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
      const engine = gameEngineRef.current;
      rendererRef.current.render(
        engine.getPlayer(),
        engine.getObstacles(),
        engine.getCoins(),
        engine.getPowerUps(),
        engine.getSegments()
      );
    }
  }, [gameState]);

  const startGame = useCallback(() => {
    gameEngineRef.current = new GameEngine();
    setUiData({
      score: 0,
      coins: 0,
      lives: 3,
      speed: 5,
      powerUps: []
    });
    setGameState(GameState.PLAYING);
  }, []);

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
    gameEngineRef.current = new GameEngine();
    setUiData({
      score: 0,
      coins: 0,
      lives: 3,
      speed: 5,
      powerUps: []
    });
    setGameState(GameState.PLAYING);
  }, []);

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
      {gameState === GameState.START && (
        <StartScreen
          onStart={startGame}
          onShowInstructions={() => setShowInstructions(true)}
          onShowLeaderboard={() => setShowLeaderboard(true)}
          highScore={highScore}
        />
      )}

      {(gameState === GameState.PLAYING || gameState === GameState.PAUSED || gameState === GameState.GAME_OVER) && (
        <>
          <div className="game-canvas-wrapper">
            <canvas 
              ref={canvasRef} 
              className="game-canvas"
            />
            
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
          </div>
          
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
        </>
      )}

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
