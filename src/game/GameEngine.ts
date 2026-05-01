import {
  Track,
  PlayerState,
  ObstacleType,
  PowerUpType,
  Player,
  Obstacle,
  Coin,
  PowerUp,
  ActivePowerUp,
  Segment,
  GameData
} from './types';
import {
  INITIAL_SPEED,
  MAX_SPEED,
  SPEED_INCREMENT,
  JUMP_DURATION,
  JUMP_HEIGHT,
  SLIDE_DURATION,
  POWERUP_DURATION,
  SCORE_PER_METER,
  SCORE_PER_COIN,
  INITIAL_LIVES,
  SEGMENT_LENGTH
} from './constants';

export class GameEngine {
  private player: Player;
  private obstacles: Obstacle[];
  private coins: Coin[];
  private powerUps: PowerUp[];
  private activePowerUps: ActivePowerUp[];
  
  private gameData: GameData;
  private lastObstacleSpawnZ: number;
  private lastCoinSpawnZ: number;
  private lastPowerUpSpawnZ: number;
  private idCounter: number;
  
  private isGameOver: boolean;

  constructor() {
    this.reset();
  }

  reset(): void {
    this.player = {
      track: Track.CENTER,
      targetTrack: Track.CENTER,
      state: PlayerState.RUNNING,
      jumpProgress: 0,
      slideProgress: 0,
      y: 0,
      isJumping: false,
      isSliding: false
    };

    this.obstacles = [];
    this.coins = [];
    this.powerUps = [];
    this.activePowerUps = [];

    this.gameData = {
      score: 0,
      coins: 0,
      lives: INITIAL_LIVES,
      speed: INITIAL_SPEED,
      distance: 0,
      powerUps: []
    };

    this.lastObstacleSpawnZ = 500;
    this.lastCoinSpawnZ = 300;
    this.lastPowerUpSpawnZ = 800;
    this.idCounter = 0;
    this.isGameOver = false;

    this.initializeObjects();
  }

  private initializeObjects(): void {
    for (let z = 400; z < 1500; z += 200) {
      if (Math.random() < 0.35) {
        this.spawnObstacle(z);
      }
      if (Math.random() < 0.4) {
        this.spawnCoin(z);
      }
      if (Math.random() < 0.08) {
        this.spawnPowerUp(z);
      }
    }
  }

  private getRandomTrack(): Track {
    const tracks = [Track.LEFT, Track.CENTER, Track.RIGHT];
    return tracks[Math.floor(Math.random() * tracks.length)];
  }

  private spawnObstacle(z: number): void {
    if (z - this.lastObstacleSpawnZ < 180) return;
    
    const track = this.getRandomTrack();
    const types = [ObstacleType.BARRIER, ObstacleType.JUMPABLE, ObstacleType.SLIDEABLE];
    const type = types[Math.floor(Math.random() * types.length)];
    
    this.obstacles.push({
      id: this.idCounter++,
      type,
      track,
      z,
      passed: false
    });
    
    this.lastObstacleSpawnZ = z;
  }

  private spawnCoin(z: number): void {
    if (z - this.lastCoinSpawnZ < 80) return;
    
    const track = this.getRandomTrack();
    
    this.coins.push({
      id: this.idCounter++,
      track,
      z,
      collected: false
    });
    
    this.lastCoinSpawnZ = z;
  }

  private spawnPowerUp(z: number): void {
    if (z - this.lastPowerUpSpawnZ < 400) return;
    
    const track = this.getRandomTrack();
    const types = [PowerUpType.MAGNET, PowerUpType.SHIELD, PowerUpType.DOUBLE_SCORE];
    const type = types[Math.floor(Math.random() * types.length)];
    
    this.powerUps.push({
      id: this.idCounter++,
      type,
      track,
      z,
      collected: false
    });
    
    this.lastPowerUpSpawnZ = z;
  }

  private updatePlayer(deltaTime: number): void {
    if (this.player.isJumping) {
      this.player.jumpProgress += deltaTime / JUMP_DURATION;
      
      if (this.player.jumpProgress < 0.5) {
        this.player.y = JUMP_HEIGHT * Math.sin(this.player.jumpProgress * Math.PI);
      } else {
        this.player.y = JUMP_HEIGHT * Math.sin(this.player.jumpProgress * Math.PI);
      }
      
      if (this.player.jumpProgress >= 1) {
        this.player.isJumping = false;
        this.player.y = 0;
        this.player.jumpProgress = 0;
      }
    }

    if (this.player.isSliding) {
      this.player.slideProgress += deltaTime / SLIDE_DURATION;
      
      if (this.player.slideProgress >= 1) {
        this.player.isSliding = false;
        this.player.slideProgress = 0;
      }
    }
  }

  private updateGameObjects(deltaTime: number): void {
    const speed = this.gameData.speed;
    const distanceMoved = speed * deltaTime / 16;
    
    this.obstacles.forEach(obstacle => {
      obstacle.z -= distanceMoved;
    });
    
    this.coins.forEach(coin => {
      coin.z -= distanceMoved;
    });
    
    this.powerUps.forEach(powerUp => {
      powerUp.z -= distanceMoved;
    });

    this.obstacles = this.obstacles.filter(o => o.z > -200);
    this.coins = this.coins.filter(c => c.z > -200 && !c.collected);
    this.powerUps = this.powerUps.filter(p => p.z > -200 && !p.collected);

    const maxZ = Math.max(
      this.obstacles.length > 0 ? Math.max(...this.obstacles.map(o => o.z)) : 0,
      this.coins.length > 0 ? Math.max(...this.coins.map(c => c.z)) : 0,
      this.powerUps.length > 0 ? Math.max(...this.powerUps.map(p => p.z)) : 0,
      200
    );

    if (maxZ < 1200) {
      const spawnZ = maxZ + 100 + Math.random() * 100;
      
      if (Math.random() < 0.3) {
        this.spawnObstacle(spawnZ);
      }
      if (Math.random() < 0.45) {
        this.spawnCoin(spawnZ + 50);
      }
      if (Math.random() < 0.1) {
        this.spawnPowerUp(spawnZ + 100);
      }
    }
  }

  private updateActivePowerUps(deltaTime: number): void {
    this.activePowerUps = this.activePowerUps
      .map(powerUp => ({
        ...powerUp,
        remainingTime: powerUp.remainingTime - deltaTime
      }))
      .filter(powerUp => powerUp.remainingTime > 0);
    
    this.gameData.powerUps = [...this.activePowerUps];
  }

  private hasActivePowerUp(type: PowerUpType): boolean {
    return this.activePowerUps.some(p => p.type === type);
  }

  private checkCollision(objTrack: Track, objZ: number): boolean {
    if (this.player.track !== objTrack) return false;
    
    const collisionRange = 60;
    const zDiff = Math.abs(objZ);
    
    if (zDiff > collisionRange) return false;
    
    return true;
  }

  private checkCollisions(): void {
    const hasShield = this.hasActivePowerUp(PowerUpType.SHIELD);
    
    for (const obstacle of this.obstacles) {
      if (obstacle.passed || obstacle.z > 100 || obstacle.z < -100) continue;
      
      const collided = this.checkCollision(obstacle.track, obstacle.z);
      
      if (collided) {
        if (obstacle.type === ObstacleType.JUMPABLE && this.player.isJumping && this.player.y > 40) {
          obstacle.passed = true;
          continue;
        }
        
        if (obstacle.type === ObstacleType.SLIDEABLE && this.player.isSliding) {
          obstacle.passed = true;
          continue;
        }
        
        if (hasShield) {
          this.activePowerUps = this.activePowerUps.filter(p => p.type !== PowerUpType.SHIELD);
          obstacle.passed = true;
          continue;
        }
        
        this.gameData.lives--;
        obstacle.passed = true;
        
        if (this.gameData.lives <= 0) {
          this.isGameOver = true;
        }
      }
    }
    
    const hasMagnet = this.hasActivePowerUp(PowerUpType.MAGNET);
    
    for (const coin of this.coins) {
      if (coin.collected || coin.z > 100 || coin.z < -100) continue;
      
      if (hasMagnet) {
        const trackDiff = Math.abs(coin.track - this.player.track);
        const zDiff = Math.abs(coin.z);
        if (trackDiff <= 1 && zDiff < 150) {
          if (coin.track !== this.player.track) {
            coin.track = this.player.track;
          }
        }
      }
      
      const collected = this.checkCollision(coin.track, coin.z);
      
      if (collected) {
        coin.collected = true;
        this.gameData.coins++;
        
        const hasDoubleScore = this.hasActivePowerUp(PowerUpType.DOUBLE_SCORE);
        this.gameData.score += SCORE_PER_COIN * (hasDoubleScore ? 2 : 1);
      }
    }
    
    for (const powerUp of this.powerUps) {
      if (powerUp.collected || powerUp.z > 100 || powerUp.z < -100) continue;
      
      const collected = this.checkCollision(powerUp.track, powerUp.z);
      
      if (collected) {
        powerUp.collected = true;
        
        const duration = POWERUP_DURATION[powerUp.type];
        const existing = this.activePowerUps.find(p => p.type === powerUp.type);
        
        if (existing) {
          existing.remainingTime = Math.max(existing.remainingTime, duration);
        } else {
          this.activePowerUps.push({
            type: powerUp.type,
            duration,
            remainingTime: duration
          });
        }
      }
    }
  }

  update(deltaTime: number): { isGameOver: boolean } {
    if (this.isGameOver) {
      return { isGameOver: true };
    }

    const clampedDelta = Math.min(deltaTime, 50);

    this.updatePlayer(clampedDelta);
    this.updateGameObjects(clampedDelta);
    this.updateActivePowerUps(clampedDelta);
    
    this.gameData.distance += this.gameData.speed * clampedDelta / 1000;
    
    const hasDoubleScore = this.hasActivePowerUp(PowerUpType.DOUBLE_SCORE);
    const scoreIncrement = SCORE_PER_METER * (this.gameData.speed / 100) * clampedDelta / 1000;
    this.gameData.score += scoreIncrement * (hasDoubleScore ? 2 : 1);
    
    if (this.gameData.speed < MAX_SPEED) {
      this.gameData.speed += SPEED_INCREMENT * clampedDelta;
    }
    
    this.checkCollisions();

    return { isGameOver: this.isGameOver };
  }

  moveLeft(): void {
    if (this.player.track > Track.LEFT) {
      this.player.track--;
    }
  }

  moveRight(): void {
    if (this.player.track < Track.RIGHT) {
      this.player.track++;
    }
  }

  jump(): void {
    if (!this.player.isJumping && !this.player.isSliding) {
      this.player.isJumping = true;
      this.player.jumpProgress = 0;
    }
  }

  slide(): void {
    if (!this.player.isSliding && !this.player.isJumping) {
      this.player.isSliding = true;
      this.player.slideProgress = 0;
    }
  }

  getPlayer(): Player {
    return { ...this.player };
  }

  getObstacles(): Obstacle[] {
    return [...this.obstacles];
  }

  getCoins(): Coin[] {
    return this.coins.filter(c => !c.collected);
  }

  getPowerUps(): PowerUp[] {
    return this.powerUps.filter(p => !p.collected);
  }

  getSegments(): Segment[] {
    const segments: Segment[] = [];
    for (let i = 0; i < 15; i++) {
      segments.push({
        id: i,
        z: i * 100 - 200,
        hasObstacle: false,
        hasCoin: false,
        hasPowerUp: false
      });
    }
    return segments;
  }

  getGameData(): GameData {
    return { ...this.gameData };
  }

  getIsGameOver(): boolean {
    return this.isGameOver;
  }
}
