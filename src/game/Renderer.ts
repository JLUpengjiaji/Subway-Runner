import {
  Player,
  Obstacle,
  Coin,
  PowerUp,
  Segment,
  ObstacleType,
  PowerUpType,
  Track
} from './types';
import {
  TRACK_WIDTH,
  TRACK_SPACING,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
  PLAYER_SLIDE_HEIGHT,
  SEGMENT_LENGTH
} from './constants';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const VANISHING_POINT = { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT * 0.3 };
const HORIZON_Y = CANVAS_HEIGHT * 0.3;
const GROUND_Y = CANVAS_HEIGHT * 0.9;

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.canvas.width = CANVAS_WIDTH;
    this.canvas.height = CANVAS_HEIGHT;
  }

  private getTrackCenter(track: Track): number {
    const trackOffset = track * (TRACK_WIDTH + TRACK_SPACING);
    return CANVAS_WIDTH / 2 + trackOffset;
  }

  private project3D(x: number, y: number, z: number): { x: number; y: number; scale: number } {
    const depth = Math.max(1, z + 500);
    const scale = 500 / depth;
    
    const screenX = VANISHING_POINT.x + (x - VANISHING_POINT.x) * scale;
    const screenY = HORIZON_Y + (GROUND_Y - HORIZON_Y) * (1 - scale) - y * scale;
    
    return { x: screenX, y: screenY, scale };
  }

  private drawTrack(): void {
    const ctx = this.ctx;
    
    const gradient = ctx.createLinearGradient(0, HORIZON_Y, 0, GROUND_Y);
    gradient.addColorStop(0, '#2a2a2a');
    gradient.addColorStop(1, '#1a1a1a');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, HORIZON_Y, CANVAS_WIDTH, GROUND_Y - HORIZON_Y);

    const trackCount = 3;
    const totalTrackWidth = trackCount * TRACK_WIDTH + (trackCount - 1) * TRACK_SPACING;
    
    for (let track = -1; track <= 1; track++) {
      const trackCenter = this.getTrackCenter(track as Track);
      
      const topLeft = this.project3D(trackCenter - TRACK_WIDTH / 2, 0, 800);
      const topRight = this.project3D(trackCenter + TRACK_WIDTH / 2, 0, 800);
      const bottomLeft = this.project3D(trackCenter - TRACK_WIDTH / 2, 0, 0);
      const bottomRight = this.project3D(trackCenter + TRACK_WIDTH / 2, 0, 0);

      ctx.fillStyle = '#3d3d3d';
      ctx.beginPath();
      ctx.moveTo(topLeft.x, topLeft.y);
      ctx.lineTo(topRight.x, topRight.y);
      ctx.lineTo(bottomRight.x, bottomRight.y);
      ctx.lineTo(bottomLeft.x, bottomLeft.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffff00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(topLeft.x, topLeft.y);
      ctx.lineTo(bottomLeft.x, bottomLeft.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(topRight.x, topRight.y);
      ctx.lineTo(bottomRight.x, bottomRight.y);
      ctx.stroke();
    }
  }

  private drawSegments(segments: Segment[]): void {
    const ctx = this.ctx;
    
    segments.forEach(segment => {
      for (let track = -1; track <= 1; track++) {
        const trackCenter = this.getTrackCenter(track as Track);
        
        const topLeft = this.project3D(trackCenter - TRACK_WIDTH / 2, 0, segment.z + SEGMENT_LENGTH);
        const topRight = this.project3D(trackCenter + TRACK_WIDTH / 2, 0, segment.z + SEGMENT_LENGTH);
        const bottomLeft = this.project3D(trackCenter - TRACK_WIDTH / 2, 0, segment.z);
        const bottomRight = this.project3D(trackCenter + TRACK_WIDTH / 2, 0, segment.z);

        const isLight = (Math.floor(segment.z / SEGMENT_LENGTH) + track + 1) % 2 === 0;
        ctx.fillStyle = isLight ? '#4a4a4a' : '#3d3d3d';
        ctx.beginPath();
        ctx.moveTo(topLeft.x, topLeft.y);
        ctx.lineTo(topRight.x, topRight.y);
        ctx.lineTo(bottomRight.x, bottomRight.y);
        ctx.lineTo(bottomLeft.x, bottomLeft.y);
        ctx.closePath();
        ctx.fill();
      }
    });
  }

  private drawPlayer(player: Player): void {
    const ctx = this.ctx;
    const trackCenter = this.getTrackCenter(player.track);
    
    const playerHeight = player.isSliding ? PLAYER_SLIDE_HEIGHT : PLAYER_HEIGHT;
    const playerY = player.y;
    
    const leftFoot = this.project3D(trackCenter - PLAYER_WIDTH / 2, playerY, 0);
    const rightFoot = this.project3D(trackCenter + PLAYER_WIDTH / 2, playerY, 0);
    const top = this.project3D(trackCenter, playerY + playerHeight, 0);
    
    const screenWidth = rightFoot.x - leftFoot.x;
    const screenHeight = rightFoot.y - top.y;

    ctx.save();
    
    if (player.isJumping) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 10;
    }

    ctx.fillStyle = '#00aaff';
    ctx.beginPath();
    ctx.moveTo(leftFoot.x, leftFoot.y);
    ctx.lineTo(rightFoot.x, rightFoot.y);
    ctx.lineTo(rightFoot.x, rightFoot.y - screenHeight);
    ctx.lineTo(leftFoot.x, leftFoot.y - screenHeight);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0088cc';
    ctx.fillRect(
      leftFoot.x + screenWidth * 0.2,
      leftFoot.y - screenHeight,
      screenWidth * 0.6,
      screenHeight * 0.3
    );

    ctx.fillStyle = '#ffcc00';
    ctx.beginPath();
    ctx.arc(
      (leftFoot.x + rightFoot.x) / 2,
      leftFoot.y - screenHeight - screenHeight * 0.1,
      screenWidth * 0.3,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.restore();
  }

  private drawObstacles(obstacles: Obstacle[]): void {
    const ctx = this.ctx;
    
    obstacles.forEach(obstacle => {
      if (obstacle.z < 0 || obstacle.z > 800) return;
      
      const trackCenter = this.getTrackCenter(obstacle.track);
      
      let color: string;
      let height: number;
      
      switch (obstacle.type) {
        case ObstacleType.BARRIER:
          color = '#ff4444';
          height = 100;
          break;
        case ObstacleType.JUMPABLE:
          color = '#ff8800';
          height = 60;
          break;
        case ObstacleType.SLIDEABLE:
          color = '#ffaa00';
          height = 120;
          break;
        default:
          color = '#ff4444';
          height = 100;
      }

      const bottomLeft = this.project3D(trackCenter - TRACK_WIDTH * 0.4, 0, obstacle.z);
      const bottomRight = this.project3D(trackCenter + TRACK_WIDTH * 0.4, 0, obstacle.z);
      const topLeft = this.project3D(trackCenter - TRACK_WIDTH * 0.4, height, obstacle.z);
      const topRight = this.project3D(trackCenter + TRACK_WIDTH * 0.4, height, obstacle.z);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(topLeft.x, topLeft.y);
      ctx.lineTo(topRight.x, topRight.y);
      ctx.lineTo(bottomRight.x, bottomRight.y);
      ctx.lineTo(bottomLeft.x, bottomLeft.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (obstacle.type === ObstacleType.BARRIER) {
        const stripeHeight = (bottomLeft.y - topLeft.y) / 6;
        for (let i = 0; i < 6; i += 2) {
          const y1 = topLeft.y + i * stripeHeight;
          const y2 = topLeft.y + (i + 1) * stripeHeight;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(topLeft.x, y1, topRight.x - topLeft.x, stripeHeight);
        }
      }
    });
  }

  private drawCoins(coins: Coin[]): void {
    const ctx = this.ctx;
    
    coins.forEach(coin => {
      if (coin.z < 0 || coin.z > 800) return;
      
      const trackCenter = this.getTrackCenter(coin.track);
      const pos = this.project3D(trackCenter, 40, coin.z);
      
      const radius = 15 * pos.scale;
      
      const gradient = ctx.createRadialGradient(
        pos.x - radius * 0.3, pos.y - radius * 0.3, 0,
        pos.x, pos.y, radius
      );
      gradient.addColorStop(0, '#ffff00');
      gradient.addColorStop(0.5, '#ffcc00');
      gradient.addColorStop(1, '#ff9900');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#cc9900';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#cc9900';
      ctx.font = `bold ${Math.floor(radius)}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', pos.x, pos.y);
    });
  }

  private drawPowerUps(powerUps: PowerUp[]): void {
    const ctx = this.ctx;
    
    powerUps.forEach(powerUp => {
      if (powerUp.z < 0 || powerUp.z > 800) return;
      
      const trackCenter = this.getTrackCenter(powerUp.track);
      const pos = this.project3D(trackCenter, 50, powerUp.z);
      
      const size = 20 * pos.scale;
      
      let color: string;
      let symbol: string;
      
      switch (powerUp.type) {
        case PowerUpType.MAGNET:
          color = '#ff00ff';
          symbol = 'M';
          break;
        case PowerUpType.SHIELD:
          color = '#00ff00';
          symbol = 'S';
          break;
        case PowerUpType.DOUBLE_SCORE:
          color = '#00ffff';
          symbol = 'x2';
          break;
        default:
          color = '#ffffff';
          symbol = '?';
      }

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, size, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.floor(size * 0.8)}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, pos.x, pos.y);
    });
  }

  private drawBackground(): void {
    const ctx = this.ctx;
    
    const skyGradient = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
    skyGradient.addColorStop(0, '#1a1a2e');
    skyGradient.addColorStop(0.5, '#16213e');
    skyGradient.addColorStop(1, '#0f3460');
    
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, HORIZON_Y);

    for (let i = 0; i < 50; i++) {
      const x = (i * 17 + 10) % CANVAS_WIDTH;
      const y = (i * 13 + 5) % HORIZON_Y;
      const size = (i % 3) + 1;
      
      ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + Math.random() * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    const buildingColors = ['#1a1a2e', '#16213e', '#0f3460'];
    
    for (let i = 0; i < 15; i++) {
      const width = 30 + Math.random() * 60;
      const height = 50 + Math.random() * 100;
      const x = i * 60 - 100;
      const y = HORIZON_Y - height;
      
      ctx.fillStyle = buildingColors[i % buildingColors.length];
      ctx.fillRect(x, y, width, height);
      
      for (let j = 0; j < 3; j++) {
        for (let k = 0; k < Math.floor(height / 30); k++) {
          if (Math.random() > 0.3) {
            ctx.fillStyle = 'rgba(255, 255, 200, 0.8)';
            ctx.fillRect(
              x + 5 + j * (width / 3),
              y + 10 + k * 30,
              width / 4,
              15
            );
          }
        }
      }
    }
  }

  render(
    player: Player,
    obstacles: Obstacle[],
    coins: Coin[],
    powerUps: PowerUp[],
    segments: Segment[]
  ): void {
    this.ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    this.drawBackground();
    this.drawTrack();
    this.drawSegments(segments);
    this.drawObstacles(obstacles);
    this.drawCoins(coins);
    this.drawPowerUps(powerUps);
    this.drawPlayer(player);
  }

  resize(width: number, height: number): void {
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
  }
}
