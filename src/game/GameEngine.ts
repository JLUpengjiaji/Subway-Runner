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
  TRACK_WIDTH,
  TRACK_SPACING,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_SLIDE_HEIGHT,
  INITIAL_SPEED,
  MAX_SPEED,
  SPEED_INCREMENT,
  JUMP_DURATION,
  JUMP_HEIGHT,
  SLIDE_DURATION,
  OBSTACLE_SPAWN_INTERVAL,
  COIN_SPAWN_INTERVAL,
  POWERUP_SPAWN_INTERVAL,
  POWERUP_DURATION,
  SCORE_PER_METER,
  SCORE_PER_COIN,
  INITIAL_LIVES,
  SEGMENT_LENGTH,
  VISIBLE_SEGMENTS
} from './constants';

export class GameEngine {
  private player: Player;
  private obstacles: Obstacle[];
  private coins: Coin[];
  private powerUps: PowerUp[];
  private activePowerUps: ActivePowerUp[];
  private segments: Segment[];
  
  private gameData: GameData;
  private lastObstacleZ: number;
  private lastCoinZ: number;
  private lastPowerUpZ: number;
  private segmentCounter: number;
  
  private idCounter: number;
  private jumpStartTime: number;
  private slideStartTime: number;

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
    this.segments = [];

    this.gameData = {
      score: 0,
      coins: 0,
      lives: INITIAL_LIVES,
      speed: INITIAL_SPEED,
      distance: 0,
      powerUps: []
    };

    this.lastObstacleZ = 0;
    this.lastCoinZ = 0;
    this.lastPowerUpZ = 0;
    this.segmentCounter = 0;
    this.idCounter = 0;
    this.jumpStartTime = 0;
    this.slideStartTime = 0;

    this.initializeSegments();
  }

  private initializeSegments(): void {
    for (let i = 0; i < VISIBLE_SEGMENTS; i++) {
      this.addSegment(i * SEGMENT_LENGTH);
    }
  }

  private addSegment(z: number): void {
    const segment: Segment = {
      id: this.segmentCounter++,
      z: z,
      hasObstacle: false,
      hasCoin: false,
      hasPowerUp: false
    };
    this.segments.push(segment);
  }

  private getRandomTrack(): Track {
    const tracks = [Track.LEFT, Track.CENTER, Track.RIGHT];
    return tracks[Math.floor(Math.random() * tracks.length)];
  }

  private spawnObstacle(z: number): void {
    if (z - this.lastObstacleZ < OBSTACLE_SPAWN_INTERVAL) return;
    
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
    
    this.lastObstacleZ = z;
  }

  private spawnCoin(z: number): void {
    if (z - this.lastCoinZ < COIN_SPAWN_INTERVAL) return;
    
    const track = this.getRandomTrack();
    
    this.coins.push({
      id: this.idCounter++,
      track,
      z,
      collected: false
    });
    
    this.lastCoinZ = z;
  }

  private spawnPowerUp(z: number): void {
    if (z - this.lastPowerUpZ < POWERUP_SPAWN_INTERVAL) return;
    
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
    
    this.lastPowerUpZ = z;
  }

  private updatePlayer(deltaTime: number): void {
    if (this.player.isJumping) {
      const elapsed = Date.now() - this.jumpStartTime;
      this.player.jumpProgress = Math.min(1, elapsed / JUMP_DURATION);
      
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
      const elapsed = Date.now() - this.slideStartTime;
      this.player.slideProgress = Math.min(1, elapsed / SLIDE_DURATION);
      
      if (this.player.slideProgress >= 1) {
        this.player.isSliding = false;
        this.player.slideProgress = 0;
      }
    }
  }

  private updateGameObjects(deltaTime: number): void {
    const speed = this.gameData.speed;
    
    this.obstacles.forEach(obstacle => {
      obstacle.z -= speed;
    });
    
    this.coins.forEach(coin => {
      coin.z -= speed;
    });
    
    this.powerUps.forEach(powerUp => {
      powerUp.z -= speed;
    });
    
    this.segments.forEach(segment => {
      segment.z -= speed;
    });

    this.obstacles = this.obstacles.filter(o => o.z > -500);
    this.coins = this.coins.filter(c => c.z > -500);
    this.powerUps = this.powerUps.filter(p => p.z > -500);
    this.segments = this.segments.filter(s => s.z > -SEGMENT_LENGTH);

    const furthestSegment = this.segments.length > 0 
      ? this.segments[this.segments.length - 1].z 
      : 0;
    
    while (furthestSegment < VISIBLE_SEGMENTS * SEGMENT_LENGTH) {
      const newZ = furthestSegment + SEGMENT_LENGTH;
      this.addSegment(newZ);
      
      if (Math.random() < 0.3) this.spawnObstacle(newZ);
      if (Math.random() < 0.5) this.spawnCoin(newZ);
      if (Math.random() < 0.1) this.spawnPowerUp(newZ);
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

  private checkCollision(
    objTrack: Track,
    objZ: number,
    isPlayerJumping: boolean,
    isPlayerSliding: boolean
  ): boolean {
    if (this.player.track !== objTrack) return false;
    
    const collisionRange = 50;
    const zDiff = Math.abs(objZ);
    
    if (zDiff > collisionRange) return false;
    
    return true;
  }

  private checkCollisions(): void {
    const hasShield = this.hasActivePowerUp(PowerUpType.SHIELD);
    
    for (const obstacle of this.obstacles) {
      if (obstacle.passed) continue;
      
      const collided = this.checkCollision(
        obstacle.track,
        obstacle.z,
        this.player.isJumping,
        this.player.isSliding
      );
      
      if (collided) {
        if (obstacle.type === ObstacleType.JUMPABLE && this.player.isJumping && this.player.y > 50) {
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
          throw new Error('Game Over');
        }
      }
    }
    
    const hasMagnet = this.hasActivePowerUp(PowerUpType.MAGNET);
    const magnetRange = hasMagnet ? 200 : 50;
    
    for (const coin of this.coins) {
      if (coin.collected) continue;
      
      if (hasMagnet) {
        const distance = Math.sqrt(
          Math.pow((coin.track - this.player.track) * (TRACK_WIDTH + TRACK_SPACING), 2) +
          Math.pow(coin.z, 2)
        );
        
        if (distance < magnetRange) {
          coin.track = this.player.track;
        }
      }
      
      const collected = this.checkCollision(
        coin.track,
        coin.z,
        false,
        false
      );
      
      if (collected) {
        coin.collected = true;
        this.gameData.coins++;
        
        const hasDoubleScore = this.hasActivePowerUp(PowerUpType.DOUBLE_SCORE);
        this.gameData.score += SCORE_PER_COIN * (hasDoubleScore ? 2 : 1);
      }
    }
    
    for (const powerUp of this.powerUps) {
      if (powerUp.collected) continue;
      
      const collected = this.checkCollision(
        powerUp.track,
        powerUp.z,
        false,
        false
      );
      
      if (collected) {
        powerUp.collected = true;
        
        const duration = POWERUP_DURATION[powerUp.type];
        const existing = this.activePowerUps.find(p => p.type === powerUp.type);
        
        if (existing) {
          existing.remainingTime = duration;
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

  update(deltaTime: number): void {
    this.updatePlayer(deltaTime);
    this.updateGameObjects(deltaTime);
    this.updateActivePowerUps(deltaTime);
    
    this.gameData.distance += this.gameData.speed * deltaTime / 1000;
    
    const hasDoubleScore = this.hasActivePowerUp(PowerUpType.DOUBLE_SCORE);
    const scoreIncrement = SCORE_PER_METER * (this.gameData.speed / 100) * deltaTime / 1000;
    this.gameData.score += scoreIncrement * (hasDoubleScore ? 2 : 1);
    
    if (this.gameData.speed < MAX_SPEED) {
      this.gameData.speed += SPEED_INCREMENT * deltaTime;
    }
    
    this.checkCollisions();
  }

  moveLeft(): void {
    if (this.player.targetTrack > Track.LEFT) {
      this.player.targetTrack--;
      this.player.track = this.player.targetTrack;
    }
  }

  moveRight(): void {
    if (this.player.targetTrack < Track.RIGHT) {
      this.player.targetTrack++;
      this.player.track = this.player.targetTrack;
    }
  }

  jump(): void {
    if (!this.player.isJumping && !this.player.isSliding) {
      this.player.isJumping = true;
      this.player.jumpProgress = 0;
      this.jumpStartTime = Date.now();
    }
  }

  slide(): void {
    if (!this.player.isSliding && !this.player.isJumping) {
      this.player.isSliding = true;
      this.player.slideProgress = 0;
      this.slideStartTime = Date.now();
    }
  }

  getPlayer(): Player {
    return { ...this.player };
  }

  getObstacles(): Obstacle[] {
    return this.obstacles.map(o => ({ ...o }));
  }

  getCoins(): Coin[] {
    return this.coins.filter(c => !c.collected).map(c => ({ ...c }));
  }

  getPowerUps(): PowerUp[] {
    return this.powerUps.filter(p => !p.collected).map(p => ({ ...p }));
  }

  getSegments(): Segment[] {
    return this.segments.map(s => ({ ...s }));
  }

  getGameData(): GameData {
    return { ...this.gameData };
  }
}
