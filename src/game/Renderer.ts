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

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const VANISHING_X = CANVAS_WIDTH / 2;
const HORIZON_Y = CANVAS_HEIGHT * 0.25;
const GROUND_Y = CANVAS_HEIGHT * 0.92;
const TRACK_COUNT = 3;

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.canvas.width = CANVAS_WIDTH;
    this.canvas.height = CANVAS_HEIGHT;
  }

  private project(z: number, offsetX: number = 0, offsetY: number = 0): { x: number; y: number; scale: number } {
    const depth = Math.max(1, z + 600);
    const scale = 600 / depth;
    
    const x = VANISHING_X + offsetX * scale;
    const y = HORIZON_Y + (GROUND_Y - HORIZON_Y) * (1 - scale) - offsetY * scale;
    
    return { x, y, scale };
  }

  private getTrackOffset(track: Track): number {
    const trackSpacing = 90;
    return track * trackSpacing;
  }

  private drawBackground(): void {
    const ctx = this.ctx;
    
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
      const brightness = 0.3 + Math.random() * 0.5;
      
      ctx.fillStyle = `rgba(255, 255, 255, ${brightness})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    const buildingColors = ['#0a0a15', '#0f0f20', '#121228'];
    
    for (let i = 0; i < 20; i++) {
      const width = 20 + Math.random() * 50;
      const height = 20 + Math.random() * 80;
      const x = i * 45 - 50;
      const y = HORIZON_Y - height;
      
      ctx.fillStyle = buildingColors[i % buildingColors.length];
      ctx.fillRect(x, y, width, height);
      
      for (let j = 0; j < 2; j++) {
        for (let k = 0; k < Math.floor(height / 25); k++) {
          if (Math.random() > 0.4) {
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

  private drawTracks(): void {
    const ctx = this.ctx;
    
    const groundGradient = ctx.createLinearGradient(0, HORIZON_Y, 0, GROUND_Y);
    groundGradient.addColorStop(0, '#1a1a25');
    groundGradient.addColorStop(0.3, '#151520');
    groundGradient.addColorStop(1, '#101015');
    
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, HORIZON_Y, CANVAS_WIDTH, GROUND_Y - HORIZON_Y);

    const totalTrackWidth = 280;
    const halfWidth = totalTrackWidth / 2;
    
    const farLeft = this.project(800, -halfWidth, 0);
    const farRight = this.project(800, halfWidth, 0);
    const nearLeft = this.project(-100, -halfWidth, 0);
    const nearRight = this.project(-100, halfWidth, 0);

    ctx.fillStyle = '#2a2a35';
    ctx.beginPath();
    ctx.moveTo(farLeft.x, farLeft.y);
    ctx.lineTo(farRight.x, farRight.y);
    ctx.lineTo(nearRight.x, nearRight.y);
    ctx.lineTo(nearLeft.x, nearLeft.y);
    ctx.closePath();
    ctx.fill();

    for (let track = -1; track <= 1; track++) {
      const trackOffset = this.getTrackOffset(track as Track);
      const trackHalfWidth = 38;
      
      const tl = this.project(800, trackOffset - trackHalfWidth, 0);
      const tr = this.project(800, trackOffset + trackHalfWidth, 0);
      const bl = this.project(-100, trackOffset - trackHalfWidth, 0);
      const br = this.project(-100, trackOffset + trackHalfWidth, 0);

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
      const left = this.project(z, -halfWidth, 0);
      const right = this.project(z, halfWidth, 0);
      
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.stroke();
    }
  }

  private drawPlayer(player: Player): void {
    const ctx = this.ctx;
    const trackOffset = this.getTrackOffset(player.track);
    
    const playerHeight = player.isSliding ? 35 : 80;
    const playerY = player.y;
    const playerWidth = 35;
    
    const feet = this.project(0, trackOffset, playerY);
    const head = this.project(0, trackOffset, playerY + playerHeight);
    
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

  private drawObstacles(obstacles: Obstacle[]): void {
    const ctx = this.ctx;
    
    obstacles.forEach(obstacle => {
      if (obstacle.z < -50 || obstacle.z > 800) return;
      
      const trackOffset = this.getTrackOffset(obstacle.track);
      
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

      const bottom = this.project(obstacle.z, trackOffset, 0);
      const top = this.project(obstacle.z, trackOffset, height);
      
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

  private drawCoins(coins: Coin[]): void {
    const ctx = this.ctx;
    const time = Date.now() / 1000;
    
    coins.forEach(coin => {
      if (coin.z < -50 || coin.z > 800) return;
      
      const trackOffset = this.getTrackOffset(coin.track);
      const coinY = 40;
      const pos = this.project(coin.z, trackOffset, coinY);
      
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

  private drawPowerUps(powerUps: PowerUp[]): void {
    const ctx = this.ctx;
    const time = Date.now() / 1000;
    
    powerUps.forEach(powerUp => {
      if (powerUp.z < -50 || powerUp.z > 800) return;
      
      const trackOffset = this.getTrackOffset(powerUp.track);
      const powerUpY = 50;
      const pos = this.project(powerUp.z, trackOffset, powerUpY);
      
      const radius = 16 * pos.scale;
      const bobOffset = Math.sin(time * 4 + powerUp.id) * 5 * pos.scale;
      const bobY = pos.y + bobOffset;
      
      let color: string;
      let glowColor: string;
      let symbol: string;
      
      switch (powerUp.type) {
        case PowerUpType.MAGNET:
          color = '#ff00ff';
          glowColor = 'rgba(255, 0, 255, 0.5)';
          symbol = 'M';
          break;
        case PowerUpType.SHIELD:
          color = '#00ff66';
          glowColor = 'rgba(0, 255, 102, 0.5)';
          symbol = 'S';
          break;
        case PowerUpType.DOUBLE_SCORE:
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

  render(
    player: Player,
    obstacles: Obstacle[],
    coins: Coin[],
    powerUps: PowerUp[],
    _segments: Segment[]
  ): void {
    const ctx = this.ctx;
    
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    this.drawBackground();
    this.drawTracks();
    
    const drawOrder = [...obstacles, ...coins, ...powerUps].sort((a, b) => b.z - a.z);
    
    let playerDrawn = false;
    
    for (const obj of drawOrder) {
      if (!playerDrawn && obj.z < 30) {
        this.drawPlayer(player);
        playerDrawn = true;
      }
      
      if ('type' in obj && 'passed' in obj) {
        this.drawObstacles([obj as Obstacle]);
      } else if ('collected' in obj && !('type' in obj && (obj as any).type.includes)) {
        this.drawCoins([obj as Coin]);
      } else if ('type' in obj) {
        this.drawPowerUps([obj as PowerUp]);
      }
    }
    
    if (!playerDrawn) {
      this.drawPlayer(player);
    }
  }

  resize(width: number, height: number): void {
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
  }
}
