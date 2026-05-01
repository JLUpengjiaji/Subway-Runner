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
  BARRIER = 'BARRIER',
  JUMPABLE = 'JUMPABLE',
  SLIDEABLE = 'SLIDEABLE'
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
}

export interface Obstacle {
  id: number;
  type: ObstacleType;
  track: Track;
  z: number;
  passed: boolean;
}

export interface Coin {
  id: number;
  track: Track;
  z: number;
  collected: boolean;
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
