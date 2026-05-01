export enum Track {
  LEFT = -1,
  CENTER = 0,
  RIGHT = 1
}

export enum PlayerState {
  RUNNING = 'RUNNING',
  JUMPING = 'JUMPING',
  SLIDING = 'SLIDING'
}

export enum ObstacleType {
  TRAIN = 'TRAIN',
  ONCOMING_TRAIN = 'ONCOMING_TRAIN',
  BARRIER = 'BARRIER',
  JUMPABLE = 'JUMPABLE',
  SLIDEABLE = 'SLIDEABLE',
  DOUBLE_BARRIER = 'DOUBLE_BARRIER',
  CONCRETE_BLOCK = 'CONCRETE_BLOCK',
  RAILING = 'RAILING'
}

export enum PowerUpType {
  MAGNET = 'MAGNET',
  SHIELD = 'SHIELD',
  DOUBLE_SCORE = 'DOUBLE_SCORE'
}

export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER'
}

export interface Player {
  track: Track;
  targetTrack: Track;
  state: PlayerState;
  jumpProgress: number;
  slideProgress: number;
  y: number;
  isJumping: boolean;
  isSliding: boolean;
  trackLerpProgress: number;
  previousTrack: Track;
  isInvincible: boolean;
  invincibleTimer: number;
  runAnimationFrame: number;
  speedLines: SpeedLine[];
}

export interface Obstacle {
  id: number;
  type: ObstacleType;
  track: Track;
  z: number;
  passed: boolean;
  length?: number;
  width?: number;
  height?: number;
}

export interface Coin {
  id: number;
  track: Track;
  z: number;
  collected: boolean;
  yOffset?: number;
  inTrail?: boolean;
  trailIndex?: number;
}

export interface PowerUp {
  id: number;
  type: PowerUpType;
  track: Track;
  z: number;
  collected: boolean;
}

export interface ActivePowerUp {
  type: PowerUpType;
  duration: number;
  remainingTime: number;
}

export interface ScoreEntry {
  score: number;
  coins: number;
  date: string;
}

export interface GameData {
  score: number;
  coins: number;
  lives: number;
  speed: number;
  distance: number;
  powerUps: ActivePowerUp[];
}

export interface Segment {
  id: number;
  z: number;
  hasObstacle: boolean;
  hasCoin: boolean;
  hasPowerUp: boolean;
}

export interface SpeedLine {
  id: number;
  z: number;
  offsetX: number;
  lifetime: number;
  maxLifetime: number;
}

export interface Train {
  id: number;
  track: Track;
  z: number;
  length: number;
  isOncoming: boolean;
  speed: number;
  passed: boolean;
}
