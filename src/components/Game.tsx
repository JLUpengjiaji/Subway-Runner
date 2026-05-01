import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';
import { GameState, PowerUpType, ActivePowerUp, Track, Obstacle, Coin, PowerUp, Player, ObstacleType } from '../game/types';
import { StartScreen } from './StartScreen';
import { PauseScreen } from './PauseScreen';
import { GameOverScreen } from './GameOverScreen';
import { Instructions } from './Instructions';
import { Leaderboard } from './Leaderboard';
import { useLocalStorage } from '../hooks/useLocalStorage';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const VANISHING_X = CANVAS_WIDTH / 2;
const HORIZON_Y = CANVAS_HEIGHT * 0.25;
const GROUND_Y = CANVAS_HEIGHT * 0.92;

function project(z: number, offsetX: number = 0, offsetY: number = 0): { x: number; y: number; scale: number } {
  const depth = Math.max(1, z + 600);
  const scale = 600 / depth;
  
  const x = VANISHING_X + offsetX * scale;
  const y = HORIZON_Y + (GROUND_Y - HORIZON_Y) * scale - offsetY * scale;
  
  return { x, y, scale };
}

function getTrackOffset(track: Track): number {
  return track * 90;
}

function drawBackground(ctx: CanvasRenderingContext2D): void {
  const skyGradient = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 50);
  skyGradient.addColorStop(0, '#0a0a1a');
  skyGradient.addColorStop(0.4, '#141430');
  skyGradient.addColorStop(0.7, '#1a1a40');
  skyGradient.addColorStop(1, '#252550');
  
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, HORIZON_Y + 50);

  for (let i = 0; i < 60; i++) {
    const x = (i * 13 + 7) % CANVAS_WIDTH;
    const y = (i * 11 + 5) % (HORIZON_Y - 20);
    const size = (i % 3) + 1;
    const brightness = 0.3 + 0.5 * Math.sin(i);
    
    ctx.fillStyle = `rgba(255, 255, 255, ${brightness})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }

  const buildingColors = ['#0a0a15', '#0f0f20', '#121228'];
  
  for (let i = 0; i < 20; i++) {
    const width = 20 + 40 * Math.abs(Math.sin(i * 1.7));
    const height = 20 + 70 * Math.abs(Math.cos(i * 2.3));
    const x = i * 45 - 50;
    const y = HORIZON_Y - height;
    
    ctx.fillStyle = buildingColors[i % buildingColors.length];
    ctx.fillRect(x, y, width, height);
    
    for (let j = 0; j < 2; j++) {
      for (let k = 0; k < Math.floor(height / 25); k++) {
        if (Math.abs(Math.sin(i * 3 + j * 2 + k)) > 0.4) {
          ctx.fillStyle = 'rgba(255, 255, 180, 0.7)';
          ctx.fillRect(
            x + 4 + j * (width / 2.5),
            y + 6 + k * 25,
            width / 4,
            12
          );
        }
      }
    }
  }
}

function drawTracks(ctx: CanvasRenderingContext2D): void {
  const groundGradient = ctx.createLinearGradient(0, HORIZON_Y, 0, GROUND_Y);
  groundGradient.addColorStop(0, '#1a1a25');
  groundGradient.addColorStop(0.3, '#151520');
  groundGradient.addColorStop(1, '#101015');
  
  ctx.fillStyle = groundGradient;
  ctx.fillRect(0, HORIZON_Y, CANVAS_WIDTH, GROUND_Y - HORIZON_Y);

  const totalTrackWidth = 280;
  const halfWidth = totalTrackWidth / 2;
  
  const farLeft = project(800, -halfWidth, 0);
  const farRight = project(800, halfWidth, 0);
  const nearLeft = project(-100, -halfWidth, 0);
  const nearRight = project(-100, halfWidth, 0);

  ctx.fillStyle = '#2a2a35';
  ctx.beginPath();
  ctx.moveTo(farLeft.x, farLeft.y);
  ctx.lineTo(farRight.x, farRight.y);
  ctx.lineTo(nearRight.x, nearRight.y);
  ctx.lineTo(nearLeft.x, nearLeft.y);
  ctx.closePath();
  ctx.fill();

  for (let track = -1; track <= 1; track++) {
    const trackOffset = getTrackOffset(track as Track);
    const trackHalfWidth = 38;
    
    const tl = project(800, trackOffset - trackHalfWidth, 0);
    const tr = project(800, trackOffset + trackHalfWidth, 0);
    const bl = project(-100, trackOffset - trackHalfWidth, 0);
    const br = project(-100, trackOffset + trackHalfWidth, 0);

    ctx.fillStyle = '#353545';
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 2;
    
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(80, 80, 100, 0.3)';
  ctx.lineWidth = 1;
  
  for (let z = 0; z < 800; z += 80) {
    const left = project(z, -halfWidth, 0);
    const right = project(z, halfWidth, 0);
    
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(right.x, right.y);
    ctx.stroke();
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, player: Player): void {
  const trackOffset = getTrackOffset(player.track);
  
  const playerHeight = player.isSliding ? 35 : 80;
  const playerY = player.y;
  const playerWidth = 35;
  
  const feet = project(0, trackOffset, playerY);
  const head = project(0, trackOffset, playerY + playerHeight);
  
  const screenWidth = playerWidth * feet.scale;
  const screenHeight = feet.y - head.y;

  ctx.save();

  const bodyColor = player.isSliding ? '#0077cc' : '#0088dd';
  ctx.fillStyle = bodyColor;
  
  if (player.isSliding) {
    const slideWidth = screenWidth * 2;
    ctx.fillRect(
      feet.x - slideWidth / 2,
      feet.y - screenHeight,
      slideWidth,
      screenHeight
    );
    
    ctx.fillStyle = '#005599';
    ctx.beginPath();
    ctx.arc(feet.x - slideWidth / 3, feet.y - screenHeight / 2, screenHeight * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(
      feet.x - screenWidth / 2,
      head.y,
      screenWidth,
      screenHeight * 0.75
    );

    ctx.fillStyle = '#0066aa';
    ctx.fillRect(
      feet.x - screenWidth / 2.5,
      head.y,
      screenWidth * 0.8,
      screenHeight * 0.25
    );

    ctx.fillStyle = '#ffcc66';
    ctx.beginPath();
    ctx.arc(
      feet.x,
      head.y - screenHeight * 0.08,
      screenWidth * 0.45,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.fillStyle = '#cc9933';
    ctx.beginPath();
    ctx.arc(
      feet.x,
      head.y - screenHeight * 0.12,
      screenWidth * 0.48,
      Math.PI,
      Math.PI * 2
    );
    ctx.fill();

    ctx.fillStyle = '#333333';
    ctx.beginPath();
    ctx.arc(feet.x - screenWidth * 0.15, head.y - screenHeight * 0.05, screenWidth * 0.08, 0, Math.PI * 2);
    ctx.arc(feet.x + screenWidth * 0.15, head.y - screenHeight * 0.05, screenWidth * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  if (player.isJumping) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(feet.x, feet.y + 5, screenWidth * 0.6, screenWidth * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawObstacles(ctx: CanvasRenderingContext2D, obstacles: Obstacle[]): void {
  obstacles.forEach(obstacle => {
    if (obstacle.z < -100 || obstacle.z > 1500) return;
    
    const trackOffset = getTrackOffset(obstacle.track);
    
    let height: number;
    let color: string;
    let width: number;
    
    switch (obstacle.type) {
      case ObstacleType.BARRIER:
        height = 90;
        color = '#e63946';
        width = 60;
        break;
      case ObstacleType.JUMPABLE:
        height = 40;
        color = '#ff7f00';
        width = 50;
        break;
      case ObstacleType.SLIDEABLE:
        height = 110;
        color = '#ffaa00';
        width = 65;
        break;
      default:
        height = 80;
        color = '#e63946';
        width = 55;
    }

    const bottom = project(obstacle.z, trackOffset, 0);
    const top = project(obstacle.z, trackOffset, height);
    
    const halfWidth = width / 2 * bottom.scale;
    
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(bottom.x - halfWidth, bottom.y);
    ctx.lineTo(bottom.x + halfWidth, bottom.y);
    ctx.lineTo(top.x + halfWidth * 0.9, top.y);
    ctx.lineTo(top.x - halfWidth * 0.9, top.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (obstacle.type === ObstacleType.BARRIER) {
      const stripeCount = 4;
      const stripeHeight = (bottom.y - top.y) / stripeCount;
      
      for (let i = 0; i < stripeCount; i += 2) {
        const y1 = top.y + i * stripeHeight;
        const y2 = y1 + stripeHeight;
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        ctx.moveTo(bottom.x - halfWidth, y1);
        ctx.lineTo(bottom.x + halfWidth, y1);
        ctx.lineTo(top.x + halfWidth * 0.9, y2);
        ctx.lineTo(top.x - halfWidth * 0.9, y2);
        ctx.closePath();
        ctx.fill();
      }
    }

    if (obstacle.type === ObstacleType.JUMPABLE) {
      ctx.fillStyle = '#cc5500';
      ctx.fillRect(
        bottom.x - halfWidth,
        bottom.y - (bottom.y - top.y) * 0.3,
        halfWidth * 2,
        (bottom.y - top.y) * 0.3
      );
    }

    if (obstacle.type === ObstacleType.SLIDEABLE) {
      ctx.fillStyle = '#cc8800';
      ctx.fillRect(
        top.x - halfWidth * 0.8,
        top.y,
        halfWidth * 1.6,
        (bottom.y - top.y) * 0.25
      );
    }
  });
}

function drawCoins(ctx: CanvasRenderingContext2D, coins: Coin[], time: number): void {
  coins.forEach(coin => {
    if (coin.z < -100 || coin.z > 1500) return;
    
    const trackOffset = getTrackOffset(coin.track);
    const coinY = 40;
    const pos = project(coin.z, trackOffset, coinY);
    
    const radius = 12 * pos.scale;
    const bobOffset = Math.sin(time * 3 + coin.id) * 3 * pos.scale;
    const bobY = pos.y + bobOffset;
    
    const gradient = ctx.createRadialGradient(
      pos.x - radius * 0.3, bobY - radius * 0.3, 0,
      pos.x, bobY, radius
    );
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.3, '#ffff66');
    gradient.addColorStop(0.7, '#ffcc00');
    gradient.addColorStop(1, '#cc9900');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(pos.x, bobY, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#cc9900';
    ctx.lineWidth = 2 * pos.scale;
    ctx.stroke();

    ctx.fillStyle = '#cc9900';
    ctx.font = `bold ${Math.floor(radius * 0.9)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', pos.x, bobY);
  });
}

function drawPowerUps(ctx: CanvasRenderingContext2D, powerUps: PowerUp[], time: number): void {
  powerUps.forEach(powerUp => {
    if (powerUp.z < -100 || powerUp.z > 1500) return;
    
    const trackOffset = getTrackOffset(powerUp.track);
    const powerUpY = 50;
    const pos = project(powerUp.z, trackOffset, powerUpY);
    
    const radius = 16 * pos.scale;
    const bobOffset = Math.sin(time * 4 + powerUp.id) * 5 * pos.scale;
    const bobY = pos.y + bobOffset;
    
    let color: string;
    let glowColor: string;
    let symbol: string;
    
    switch (powerUp.type) {
      case 'MAGNET':
        color = '#ff00ff';
        glowColor = 'rgba(255, 0, 255, 0.5)';
        symbol = 'M';
        break;
      case 'SHIELD':
        color = '#00ff66';
        glowColor = 'rgba(0, 255, 102, 0.5)';
        symbol = 'S';
        break;
      case 'DOUBLE_SCORE':
        color = '#00ffff';
        glowColor = 'rgba(0, 255, 255, 0.5)';
        symbol = 'x2';
        break;
      default:
        color = '#ffffff';
        glowColor = 'rgba(255, 255, 255, 0.5)';
        symbol = '?';
    }

    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 15 * pos.scale;

    const gradient = ctx.createRadialGradient(
      pos.x - radius * 0.3, bobY - radius * 0.3, 0,
      pos.x, bobY, radius
    );
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.5, color);
    gradient.addColorStop(1, color);
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(pos.x, bobY, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2 * pos.scale;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.floor(radius * 0.7)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, pos.x, bobY);
  });
}

function renderGame(
  ctx: CanvasRenderingContext2D,
  player: Player,
  obstacles: Obstacle[],
  coins: Coin[],
  powerUps: PowerUp[],
  time: number
): void {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  
  drawBackground(ctx);
  drawTracks(ctx);
  
  const allObjects = [
    ...obstacles.map(o => ({ ...o, objType: 'obstacle' as const })),
    ...coins.map(c => ({ ...c, objType: 'coin' as const })),
    ...powerUps.map(p => ({ ...p, objType: 'powerup' as const }))
  ];
  
  const drawOrder = allObjects.sort((a, b) => b.z - a.z);
  
  let playerDrawn = false;
  
  for (const obj of drawOrder) {
    if (!playerDrawn && obj.z < 30) {
      drawPlayer(ctx, player);
      playerDrawn = true;
    }
    
    if (obj.objType === 'obstacle') {
      drawObstacles(ctx, [obj as any]);
    } else if (obj.objType === 'coin') {
      drawCoins(ctx, [obj as any], time);
    } else if (obj.objType === 'powerup') {
      drawPowerUps(ctx, [obj as any], time);
    }
  }
  
  if (!playerDrawn) {
    drawPlayer(ctx, player);
  }
}

function drawStartScreen(ctx: CanvasRenderingContext2D): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, '#0a0a1a');
  gradient.addColorStop(0.5, '#141430');
  gradient.addColorStop(1, '#1a1a40');
  
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  
  drawBackground(ctx);
  drawTracks(ctx);
  
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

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
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const gameEngineRef = useRef<GameEngine | null>(null);
  const animationFrameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const uiUpdateTimerRef = useRef<number>(0);
  
  const { leaderboard, loadLeaderboard, saveScore, clearLeaderboard } = useLocalStorage();

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  useEffect(() => {
    if (canvasRef.current && !ctxRef.current) {
      console.log('Initializing canvas context...');
      ctxRef.current = canvasRef.current.getContext('2d');
      console.log('Canvas context initialized:', !!ctxRef.current);
      
      if (ctxRef.current) {
        drawStartScreen(ctxRef.current);
      }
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

  const performRender = useCallback((time: number) => {
    if (!ctxRef.current || !gameEngineRef.current) {
      console.log('Cannot render: ctx or engine not ready');
      return;
    }
    
    const engine = gameEngineRef.current;
    
    try {
      renderGame(
        ctxRef.current,
        engine.getPlayer(),
        engine.getObstacles(),
        engine.getCoins(),
        engine.getPowerUps(),
        time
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
      
      performRender(currentTime / 1000);
      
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
    if (gameState === GameState.PAUSED && ctxRef.current && gameEngineRef.current) {
      performRender(Date.now() / 1000);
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
    
    if (ctxRef.current) {
      drawStartScreen(ctxRef.current);
    }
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
