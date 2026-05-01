import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';
import { GameState, Player, Obstacle, Coin, PowerUp, Segment, GameData } from '../game/types';
import { GameCanvas } from './GameCanvas';
import { HUD } from './HUD';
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
  
  const gameEngineRef = useRef<GameEngine>(new GameEngine());
  const animationFrameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  
  const [player, setPlayer] = useState<Player>(gameEngineRef.current.getPlayer());
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [coins, setCoins] = useState<Coin[]>([]);
  const [powerUps, setPowerUps] = useState<PowerUp[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [gameData, setGameData] = useState<GameData>(gameEngineRef.current.getGameData());
  
  const { leaderboard, loadLeaderboard, saveScore, clearLeaderboard } = useLocalStorage();

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (gameState !== GameState.PLAYING) {
      if (e.key === 'Escape' && gameState === GameState.PAUSED) {
        setGameState(GameState.PLAYING);
      }
      return;
    }

    const engine = gameEngineRef.current;
    
    switch (e.key) {
      case 'ArrowLeft':
        engine.moveLeft();
        break;
      case 'ArrowRight':
        engine.moveRight();
        break;
      case 'ArrowUp':
        engine.jump();
        break;
      case 'ArrowDown':
        engine.slide();
        break;
      case 'Escape':
      case 'p':
      case 'P':
        setGameState(GameState.PAUSED);
        break;
    }
  }, [gameState]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    // 可以在这里处理按键释放的逻辑
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  const gameLoop = useCallback((currentTime: number) => {
    if (gameState !== GameState.PLAYING) {
      return;
    }

    const deltaTime = lastTimeRef.current ? currentTime - lastTimeRef.current : 16;
    lastTimeRef.current = currentTime;

    try {
      const engine = gameEngineRef.current;
      engine.update(deltaTime);
      
      setPlayer(engine.getPlayer());
      setObstacles(engine.getObstacles());
      setCoins(engine.getCoins());
      setPowerUps(engine.getPowerUps());
      setSegments(engine.getSegments());
      setGameData(engine.getGameData());
      
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    } catch (error) {
      if (error instanceof Error && error.message === 'Game Over') {
        const finalData = gameEngineRef.current.getGameData();
        
        const highScore = leaderboard.length > 0 ? leaderboard[0].score : 0;
        const isNew = Math.floor(finalData.score) > highScore;
        setIsNewHighScore(isNew);
        
        saveScore(finalData.score, finalData.coins);
        setGameState(GameState.GAME_OVER);
      }
    }
  }, [gameState, leaderboard, saveScore]);

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      lastTimeRef.current = 0;
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    }
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [gameState, gameLoop]);

  const startGame = () => {
    gameEngineRef.current = new GameEngine();
    setPlayer(gameEngineRef.current.getPlayer());
    setObstacles([]);
    setCoins([]);
    setPowerUps([]);
    setSegments([]);
    setGameData(gameEngineRef.current.getGameData());
    setGameState(GameState.PLAYING);
  };

  const pauseGame = () => {
    if (gameState === GameState.PLAYING) {
      setGameState(GameState.PAUSED);
    } else if (gameState === GameState.PAUSED) {
      setGameState(GameState.PLAYING);
    }
  };

  const resumeGame = () => {
    setGameState(GameState.PLAYING);
  };

  const restartGame = () => {
    gameEngineRef.current = new GameEngine();
    setPlayer(gameEngineRef.current.getPlayer());
    setObstacles([]);
    setCoins([]);
    setPowerUps([]);
    setSegments([]);
    setGameData(gameEngineRef.current.getGameData());
    setGameState(GameState.PLAYING);
  };

  const goToMainMenu = () => {
    setGameState(GameState.START);
    setShowInstructions(false);
    setShowLeaderboard(false);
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

      {(gameState === GameState.PLAYING || gameState === GameState.PAUSED) && (
        <>
          <GameCanvas
            player={player}
            obstacles={obstacles}
            coins={coins}
            powerUps={powerUps}
            segments={segments}
          />
          
          <HUD
            score={gameData.score}
            coins={gameData.coins}
            lives={gameData.lives}
            speed={gameData.speed}
            powerUps={gameData.powerUps}
            isPaused={gameState === GameState.PAUSED}
            onPause={pauseGame}
          />
          
          {gameState === GameState.PAUSED && (
            <PauseScreen
              onResume={resumeGame}
              onRestart={restartGame}
              onMainMenu={goToMainMenu}
            />
          )}
        </>
      )}

      {gameState === GameState.GAME_OVER && (
        <>
          <GameCanvas
            player={player}
            obstacles={obstacles}
            coins={coins}
            powerUps={powerUps}
            segments={segments}
          />
          
          <GameOverScreen
            score={gameData.score}
            coins={gameData.coins}
            isNewHighScore={isNewHighScore}
            onRestart={restartGame}
            onMainMenu={goToMainMenu}
          />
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
