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
  GameData,
  Train,
  SpeedLine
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
  OBSTACLE_SPAWN_MIN_INTERVAL,
  COIN_SPAWN_INTERVAL,
  COIN_TRAIL_LENGTH,
  POWERUP_SPAWN_INTERVAL,
  TRAIN_LENGTH,
  TRAIN_SPAWN_INTERVAL,
  ONCOMING_TRAIN_SPEED,
  INVINCIBLE_DURATION,
  TRACK_LERP_DURATION,
  SPEED_LINE_COUNT,
  SPEED_LINE_MIN_SPEED
} from './constants';

export class GameEngine {
  private player!: Player;
  private obstacles!: Obstacle[];
  private coins!: Coin[];
  private powerUps!: PowerUp[];
  private activePowerUps!: ActivePowerUp[];
  private trains!: Train[];
  private speedLines!: SpeedLine[];
  
  private gameData!: GameData;
  private lastObstacleSpawnZ!: number;
  private lastCoinSpawnZ!: number;
  private lastPowerUpSpawnZ!: number;
  private lastTrainSpawnZ!: number;
  private idCounter!: number;
  
  private isGameOver!: boolean;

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
      isSliding: false,
      trackLerpProgress: 1,
      previousTrack: Track.CENTER,
      isInvincible: false,
      invincibleTimer: 0,
      runAnimationFrame: 0,
      speedLines: []
    };

    this.obstacles = [];
    this.coins = [];
    this.powerUps = [];
    this.activePowerUps = [];
    this.trains = [];
    this.speedLines = [];

    this.gameData = {
      score: 0,
      coins: 0,
      lives: INITIAL_LIVES,
      speed: INITIAL_SPEED,
      distance: 0,
      powerUps: []
    };

    this.lastObstacleSpawnZ = -300;
    this.lastCoinSpawnZ = -300;
    this.lastPowerUpSpawnZ = -300;
    this.lastTrainSpawnZ = -500;
    this.idCounter = 0;
    this.isGameOver = false;

    this.initializeObjects();
    this.initializeSpeedLines();
  }

  private initializeObjects(): void {
    for (let z = 300; z < 1800; z += 100) {
      const spawnRoll = Math.random();
      
      if (spawnRoll < 0.35) {
        this.spawnObstacle(z);
      } else if (spawnRoll < 0.75) {
        this.spawnCoinTrail(z);
      }
      
      if (Math.random() < 0.05) {
        this.spawnPowerUp(z + 50);
      }
      
      if (Math.random() < 0.08 && z > 800) {
        this.spawnTrain(z);
      }
    }
  }

  private initializeSpeedLines(): void {
    for (let i = 0; i < SPEED_LINE_COUNT; i++) {
      this.speedLines.push({
        id: this.idCounter++,
        z: Math.random() * 800 + 100,
        offsetX: (Math.random() - 0.5) * 600,
        lifetime: Math.random(),
        maxLifetime: 1
      });
    }
  }

  private getRandomTrack(): Track {
    const tracks = [Track.LEFT, Track.CENTER, Track.RIGHT];
    return tracks[Math.floor(Math.random() * tracks.length)];
  }

  private getRandomTrackExcluding(exclude: Track): Track {
    const tracks = [Track.LEFT, Track.CENTER, Track.RIGHT].filter(t => t !== exclude);
    return tracks[Math.floor(Math.random() * tracks.length)];
  }

  private spawnObstacle(z: number): void {
    if (z - this.lastObstacleSpawnZ < OBSTACLE_SPAWN_MIN_INTERVAL) return;
    
    const track = this.getRandomTrack();
    
    const types = [
      ObstacleType.BARRIER,
      ObstacleType.JUMPABLE,
      ObstacleType.SLIDEABLE,
      ObstacleType.CONCRETE_BLOCK,
      ObstacleType.RAILING
    ];
    
    const typeWeights = [0.25, 0.2, 0.2, 0.2, 0.15];
    const roll = Math.random();
    let cumulative = 0;
    let type = types[0];
    
    for (let i = 0; i < types.length; i++) {
      cumulative += typeWeights[i];
      if (roll < cumulative) {
        type = types[i];
        break;
      }
    }

    let height: number | undefined;
    let width: number | undefined;
    
    switch (type) {
      case ObstacleType.BARRIER:
        height = 90;
        width = 60;
        break;
      case ObstacleType.JUMPABLE:
        height = 45;
        width = 50;
        break;
      case ObstacleType.SLIDEABLE:
        height = 120;
        width = 65;
        break;
      case ObstacleType.CONCRETE_BLOCK:
        height = 60;
        width = 55;
        break;
      case ObstacleType.RAILING:
        height = 100;
        width = 70;
        break;
    }
    
    this.obstacles.push({
      id: this.idCounter++,
      type,
      track,
      z,
      passed: false,
      height,
      width
    });
    
    if (Math.random() < 0.3) {
      const secondTrack = this.getRandomTrackExcluding(track);
      this.obstacles.push({
        id: this.idCounter++,
        type: type === ObstacleType.JUMPABLE ? ObstacleType.SLIDEABLE : 
              type === ObstacleType.SLIDEABLE ? ObstacleType.JUMPABLE : type,
        track: secondTrack,
        z: z + 30,
        passed: false,
        height,
        width
      });
    }
    
    this.lastObstacleSpawnZ = z;
  }

  private spawnCoinTrail(startZ: number): void {
    const track = this.getRandomTrack();
    const trailLength = Math.floor(Math.random() * 3) + COIN_TRAIL_LENGTH - 1;
    const yPattern = Math.random();
    
    for (let i = 0; i < trailLength; i++) {
      let yOffset = 40;
      
      if (yPattern < 0.3) {
        yOffset = 40;
      } else if (yPattern < 0.6) {
        yOffset = 40 + Math.sin(i * 0.8) * 25;
      } else {
        yOffset = 40 + i * 8;
      }
      
      this.coins.push({
        id: this.idCounter++,
        track,
        z: startZ + i * COIN_SPAWN_INTERVAL,
        collected: false,
        yOffset,
        inTrail: true,
        trailIndex: i
      });
    }
    
    this.lastCoinSpawnZ = startZ + trailLength * COIN_SPAWN_INTERVAL;
  }

  private spawnPowerUp(z: number): void {
    if (z - this.lastPowerUpSpawnZ < POWERUP_SPAWN_INTERVAL) return;
    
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

  private spawnTrain(z: number): void {
    if (z - this.lastTrainSpawnZ < TRAIN_SPAWN_INTERVAL) return;
    
    const track = this.getRandomTrack();
    const isOncoming = Math.random() < 0.5;
    
    this.trains.push({
      id: this.idCounter++,
      track,
      z,
      length: TRAIN_LENGTH + Math.random() * 200,
      isOncoming,
      speed: isOncoming ? ONCOMING_TRAIN_SPEED : 0,
      passed: false
    });
    
    this.lastTrainSpawnZ = z;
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

    if (this.player.trackLerpProgress < 1) {
      this.player.trackLerpProgress += deltaTime / TRACK_LERP_DURATION;
      if (this.player.trackLerpProgress > 1) {
        this.player.trackLerpProgress = 1;
      }
    }

    if (this.player.isInvincible) {
      this.player.invincibleTimer -= deltaTime;
      if (this.player.invincibleTimer <= 0) {
        this.player.isInvincible = false;
        this.player.invincibleTimer = 0;
      }
    }

    this.player.runAnimationFrame = (this.player.runAnimationFrame + deltaTime * 0.02) % 4;
  }

  private updateSpeedLines(deltaTime: number): void {
    const speed = this.gameData.speed;
    
    if (speed < SPEED_LINE_MIN_SPEED) return;
    
    const speedFactor = (speed - SPEED_LINE_MIN_SPEED) / (MAX_SPEED - SPEED_LINE_MIN_SPEED);
    
    this.speedLines.forEach(line => {
      line.lifetime -= deltaTime * 0.001 * speedFactor;
      
      if (line.lifetime <= 0) {
        line.z = 800 + Math.random() * 400;
        line.offsetX = (Math.random() - 0.5) * 800;
        line.lifetime = 1;
        line.maxLifetime = 1;
      }
    });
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

    this.trains.forEach(train => {
      if (train.isOncoming) {
        train.z -= (distanceMoved + train.speed * deltaTime / 16);
      } else {
        train.z -= distanceMoved;
      }
    });

    this.obstacles = this.obstacles.filter(o => o.z > -300);
    this.coins = this.coins.filter(c => c.z > -300 && !c.collected);
    this.powerUps = this.powerUps.filter(p => p.z > -300 && !p.collected);
    this.trains = this.trains.filter(t => t.z > -600);

    const maxZ = Math.max(
      this.obstacles.length > 0 ? Math.max(...this.obstacles.map(o => o.z)) : 0,
      this.coins.length > 0 ? Math.max(...this.coins.map(c => c.z)) : 0,
      this.powerUps.length > 0 ? Math.max(...this.powerUps.map(p => p.z)) : 0,
      this.trains.length > 0 ? Math.max(...this.trains.map(t => t.z)) : 0,
      200
    );

    if (maxZ < 1500) {
      const spawnZ = maxZ + 80 + Math.random() * 80;
      const roll = Math.random();
      
      if (roll < 0.35) {
        this.spawnObstacle(spawnZ);
      } else if (roll < 0.75) {
        this.spawnCoinTrail(spawnZ);
      }
      
      if (Math.random() < 0.08) {
        this.spawnPowerUp(spawnZ + 100);
      }
      
      if (Math.random() < 0.1) {
        this.spawnTrain(spawnZ + 200);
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

  private getPlayerTrackPosition(): number {
    const t = this.player.trackLerpProgress;
    const easedT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    return this.player.previousTrack + (this.player.track - this.player.previousTrack) * easedT;
  }

  private checkCollision(objTrack: Track, objZ: number, collisionRange: number = 60): boolean {
    const playerTrackPos = this.getPlayerTrackPosition();
    const trackDiff = Math.abs(playerTrackPos - objTrack);
    
    if (trackDiff > 0.6) return false;
    
    const zDiff = Math.abs(objZ);
    
    if (zDiff > collisionRange) return false;
    
    return true;
  }

  private checkTrainCollision(train: Train): boolean {
    if (this.player.isInvincible) return false;
    
    const playerTrackPos = this.getPlayerTrackPosition();
    const trackDiff = Math.abs(playerTrackPos - train.track);
    
    if (trackDiff > 0.6) return false;
    
    const trainFront = train.z;
    const trainBack = train.z - train.length;
    
    if (trainFront > -50 && trainBack < 80) {
      return true;
    }
    
    return false;
  }

  private checkCollisions(): void {
    const hasShield = this.hasActivePowerUp(PowerUpType.SHIELD);
    
    for (const obstacle of this.obstacles) {
      if (obstacle.passed || obstacle.z > 120 || obstacle.z < -80) continue;
      
      const collided = this.checkCollision(obstacle.track, obstacle.z);
      
      if (collided) {
        if (obstacle.type === ObstacleType.JUMPABLE && this.player.isJumping && this.player.y > 50) {
          obstacle.passed = true;
          continue;
        }
        
        if (obstacle.type === ObstacleType.SLIDEABLE && this.player.isSliding) {
          obstacle.passed = true;
          continue;
        }
        
        if (obstacle.type === ObstacleType.CONCRETE_BLOCK && this.player.isJumping && this.player.y > 60) {
          obstacle.passed = true;
          continue;
        }
        
        if (obstacle.type === ObstacleType.RAILING && this.player.isSliding) {
          obstacle.passed = true;
          continue;
        }
        
        if (this.player.isInvincible) {
          obstacle.passed = true;
          continue;
        }
        
        if (hasShield) {
          this.activePowerUps = this.activePowerUps.filter(p => p.type !== PowerUpType.SHIELD);
          obstacle.passed = true;
          continue;
        }
        
        this.handleDamage();
        obstacle.passed = true;
      }
    }
    
    for (const train of this.trains) {
      if (train.passed) continue;
      
      if (this.checkTrainCollision(train)) {
        if (this.player.isInvincible) {
          train.passed = true;
          continue;
        }
        
        if (hasShield) {
          this.activePowerUps = this.activePowerUps.filter(p => p.type !== PowerUpType.SHIELD);
          train.passed = true;
          continue;
        }
        
        this.handleDamage();
        train.passed = true;
      }
    }
    
    const hasMagnet = this.hasActivePowerUp(PowerUpType.MAGNET);
    
    for (const coin of this.coins) {
      if (coin.collected || coin.z > 150 || coin.z < -80) continue;
      
      if (hasMagnet) {
        const trackDiff = Math.abs(coin.track - this.getPlayerTrackPosition());
        const zDiff = Math.abs(coin.z);
        if (trackDiff <= 1.5 && zDiff < 200) {
          const pullStrength = 0.15;
          coin.track = coin.track + (this.player.track - coin.track) * pullStrength as Track;
        }
      }
      
      const collected = this.checkCollision(Math.round(coin.track) as Track, coin.z, 50);
      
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

  private handleDamage(): void {
    this.gameData.lives--;
    this.player.isInvincible = true;
    this.player.invincibleTimer = INVINCIBLE_DURATION;
    
    if (this.gameData.lives <= 0) {
      this.isGameOver = true;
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
    this.updateSpeedLines(clampedDelta);
    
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
      this.player.previousTrack = this.player.track;
      this.player.track--;
      this.player.trackLerpProgress = 0;
    }
  }

  moveRight(): void {
    if (this.player.track < Track.RIGHT) {
      this.player.previousTrack = this.player.track;
      this.player.track++;
      this.player.trackLerpProgress = 0;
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

  getTrains(): Train[] {
    return [...this.trains];
  }

  getSpeedLines(): SpeedLine[] {
    return [...this.speedLines];
  }

  getSegments(): Segment[] {
    const segments: Segment[] = [];
    for (let i = 0; i < 20; i++) {
      segments.push({
        id: i,
        z: i * 80 - 200,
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
