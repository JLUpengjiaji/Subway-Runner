import {
  Player,
  Obstacle,
  Coin,
  PowerUp,
  Segment,
  ObstacleType,
  PowerUpType,
  Train
} from './types';
import {
  MAX_SPEED,
  TRAIN_WIDTH,
  TRAIN_HEIGHT,
  SPEED_LINE_MIN_SPEED,
  INITIAL_SPEED
} from './constants';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const VANISHING_X = CANVAS_WIDTH / 2;
const HORIZON_Y = CANVAS_HEIGHT * 0.22;
const GROUND_Y = CANVAS_HEIGHT * 0.95;

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private starPositions: { x: number; y: number; size: number; brightness: number; twinkle: number }[] = [];
  private buildingData: { width: number; height: number; x: number; windows: { lit: boolean; x: number; y: number }[] }[] = [];
  private frameCount: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.canvas.width = CANVAS_WIDTH;
    this.canvas.height = CANVAS_HEIGHT;
    this.initializeBackgroundElements();
  }

  private initializeBackgroundElements(): void {
    for (let i = 0; i < 80; i++) {
      this.starPositions.push({
        x: (i * 13 + 7) % CANVAS_WIDTH,
        y: (i * 11 + 5) % (HORIZON_Y - 10),
        size: (i % 3) + 1,
        brightness: 0.3 + Math.random() * 0.5,
        twinkle: Math.random() * Math.PI * 2
      });
    }

    for (let i = 0; i < 25; i++) {
      const width = 25 + Math.random() * 55;
      const height = 30 + Math.random() * 100;
      const x = i * 40 - 50;
      
      const windows: { lit: boolean; x: number; y: number }[] = [];
      const windowCols = Math.floor(width / 18);
      const windowRows = Math.floor(height / 22);
      
      for (let col = 0; col < windowCols; col++) {
        for (let row = 0; row < windowRows; row++) {
          if (Math.random() > 0.35) {
            windows.push({
              lit: Math.random() > 0.4,
              x: 6 + col * 18,
              y: 8 + row * 22
            });
          }
        }
      }
      
      this.buildingData.push({ width, height, x, windows });
    }
  }

  private project(z: number, offsetX: number = 0, offsetY: number = 0): { x: number; y: number; scale: number } {
    const depth = Math.max(1, z + 700);
    const scale = 700 / depth;
    
    const x = VANISHING_X + offsetX * scale;
    const y = HORIZON_Y + (GROUND_Y - HORIZON_Y) * scale - offsetY * scale;
    
    return { x, y, scale };
  }

  private getTrackOffset(track: number): number {
    const trackSpacing = 95;
    return track * trackSpacing;
  }

  private getPlayerTrackOffset(player: Player): number {
    const t = player.trackLerpProgress;
    const easedT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const currentTrack = player.previousTrack + (player.track - player.previousTrack) * easedT;
    return this.getTrackOffset(currentTrack);
  }

  private drawSpeedLines(speed: number): void {
    if (speed < SPEED_LINE_MIN_SPEED) return;
    
    const ctx = this.ctx;
    const speedFactor = (speed - SPEED_LINE_MIN_SPEED) / (MAX_SPEED - SPEED_LINE_MIN_SPEED);
    const lineCount = Math.floor(12 * speedFactor);
    
    ctx.save();
    
    for (let i = 0; i < lineCount; i++) {
      const seed = (this.frameCount * 0.05 + i * 1.3) % 1;
      const z = 200 + seed * 500;
      const offsetX = (Math.sin(i * 2.7 + this.frameCount * 0.01) - 0.5) * 500;
      
      const near = this.project(z, offsetX, 0);
      const far = this.project(z + 150, offsetX, 0);
      
      const alpha = (1 - seed) * 0.4 * speedFactor;
      
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 1 + speedFactor * 2;
      ctx.beginPath();
      ctx.moveTo(far.x, far.y);
      ctx.lineTo(near.x, near.y);
      ctx.stroke();
    }
    
    ctx.restore();
  }

  private drawBackground(speed: number): void {
    const ctx = this.ctx;
    this.frameCount++;
    
    const skyGradient = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 80);
    skyGradient.addColorStop(0, '#050512');
    skyGradient.addColorStop(0.3, '#0a0a25');
    skyGradient.addColorStop(0.6, '#141435');
    skyGradient.addColorStop(1, '#1f1f50');
    
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, HORIZON_Y + 80);

    this.starPositions.forEach((star) => {
      const twinkleOffset = Math.sin(this.frameCount * 0.03 + star.twinkle) * 0.3 + 0.7;
      const brightness = star.brightness * twinkleOffset;
      
      ctx.fillStyle = `rgba(255, 255, 255, ${brightness})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    });

    const buildingColors = ['#080812', '#0c0c1a', '#101022'];
    
    for (let layer = 0; layer < 3; layer++) {
      const layerScale = 1 - layer * 0.15;
      const layerY = HORIZON_Y - (2 - layer) * 5;
      
      this.buildingData.forEach((building, i) => {
        if ((i + layer) % 3 !== 0) return;
        
        const width = building.width * layerScale;
        const height = building.height * layerScale;
        const x = building.x - (this.frameCount * 0.1 * (layer + 1)) % (CANVAS_WIDTH + 200) + 100;
        const y = layerY - height;
        
        ctx.fillStyle = buildingColors[layer];
        ctx.fillRect(x, y, width, height);
        
        if (layer === 2) {
          building.windows.forEach(window => {
            if (window.lit) {
              const winX = x + window.x * layerScale;
              const winY = y + window.y * layerScale;
              const winW = 10 * layerScale;
              const winH = 12 * layerScale;
              
              ctx.fillStyle = 'rgba(255, 255, 180, 0.8)';
              ctx.fillRect(winX, winY, winW, winH);
            }
          });
        }
      });
    }

    if (speed > 8) {
      this.drawSpeedLines(speed);
    }
  }

  private drawTracks(_speed: number): void {
    const ctx = this.ctx;
    
    const groundGradient = ctx.createLinearGradient(0, HORIZON_Y, 0, GROUND_Y);
    groundGradient.addColorStop(0, '#151525');
    groundGradient.addColorStop(0.4, '#101018');
    groundGradient.addColorStop(1, '#080810');
    
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, HORIZON_Y, CANVAS_WIDTH, GROUND_Y - HORIZON_Y);

    const totalTrackWidth = 320;
    const halfWidth = totalTrackWidth / 2;
    
    const farLeft = this.project(1200, -halfWidth, 0);
    const farRight = this.project(1200, halfWidth, 0);
    const nearLeft = this.project(-150, -halfWidth, 0);
    const nearRight = this.project(-150, halfWidth, 0);

    ctx.fillStyle = '#1f1f30';
    ctx.beginPath();
    ctx.moveTo(farLeft.x, farLeft.y);
    ctx.lineTo(farRight.x, farRight.y);
    ctx.lineTo(nearRight.x, nearRight.y);
    ctx.lineTo(nearLeft.x, nearLeft.y);
    ctx.closePath();
    ctx.fill();

    for (let track = -1; track <= 1; track++) {
      const trackOffset = this.getTrackOffset(track);
      const trackHalfWidth = 42;
      
      const tl = this.project(1200, trackOffset - trackHalfWidth, 0);
      const tr = this.project(1200, trackOffset + trackHalfWidth, 0);
      const bl = this.project(-150, trackOffset - trackHalfWidth, 0);
      const br = this.project(-150, trackOffset + trackHalfWidth, 0);

      const trackGradient = ctx.createLinearGradient(tl.x, tl.y, bl.x, bl.y);
      trackGradient.addColorStop(0, '#252535');
      trackGradient.addColorStop(1, '#2a2a3a');
      
      ctx.fillStyle = trackGradient;
      ctx.beginPath();
      ctx.moveTo(tl.x, tl.y);
      ctx.lineTo(tr.x, tr.y);
      ctx.lineTo(br.x, br.y);
      ctx.lineTo(bl.x, bl.y);
      ctx.closePath();
      ctx.fill();

      const railOffset = trackHalfWidth * 0.7;
      const leftRailTL = this.project(1200, trackOffset - railOffset, 0);
      const leftRailBL = this.project(-150, trackOffset - railOffset, 0);
      const rightRailTL = this.project(1200, trackOffset + railOffset, 0);
      const rightRailBL = this.project(-150, trackOffset + railOffset, 0);

      ctx.strokeStyle = '#444466';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(leftRailTL.x, leftRailTL.y);
      ctx.lineTo(leftRailBL.x, leftRailBL.y);
      ctx.stroke();
      
      ctx.beginPath();
      ctx.moveTo(rightRailTL.x, rightRailTL.y);
      ctx.lineTo(rightRailBL.x, rightRailBL.y);
      ctx.stroke();
    }

    const trackEdgeGradient = ctx.createLinearGradient(0, HORIZON_Y, 0, GROUND_Y);
    trackEdgeGradient.addColorStop(0, 'rgba(255, 200, 0, 0.1)');
    trackEdgeGradient.addColorStop(1, 'rgba(255, 200, 0, 0.3)');

    ctx.strokeStyle = trackEdgeGradient;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    
    for (let track = -1; track <= 1; track++) {
      const trackOffset = this.getTrackOffset(track);
      const trackHalfWidth = 42;
      
      const tl = this.project(1200, trackOffset - trackHalfWidth, 0);
      const bl = this.project(-150, trackOffset - trackHalfWidth, 0);
      const tr = this.project(1200, trackOffset + trackHalfWidth, 0);
      const br = this.project(-150, trackOffset + trackHalfWidth, 0);

      ctx.beginPath();
      ctx.moveTo(tl.x, tl.y);
      ctx.lineTo(bl.x, bl.y);
      ctx.stroke();
      
      ctx.beginPath();
      ctx.moveTo(tr.x, tr.y);
      ctx.lineTo(br.x, br.y);
      ctx.stroke();
    }
    
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(60, 60, 80, 0.4)';
    ctx.lineWidth = 1;
    
    const sleeperSpacing = 60;
    for (let z = 0; z < 1200; z += sleeperSpacing) {
      const left = this.project(z, -halfWidth, 0);
      const right = this.project(z, halfWidth, 0);
      
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.stroke();
    }
  }

  private drawPlayer(player: Player, speed: number): void {
    const ctx = this.ctx;
    const trackOffset = this.getPlayerTrackOffset(player);
    
    const playerHeight = player.isSliding ? 35 : 80;
    const playerY = player.y;
    const playerWidth = 38;
    
    const feet = this.project(0, trackOffset, playerY);
    const head = this.project(0, trackOffset, playerY + playerHeight);
    
    const screenWidth = playerWidth * feet.scale;
    const screenHeight = feet.y - head.y;

    ctx.save();

    if (player.isInvincible) {
      const flashRate = Math.sin(this.frameCount * 0.3) > 0;
      if (!flashRate) {
        ctx.globalAlpha = 0.4;
      }
    }

    const bodyColor = player.isSliding ? '#0066bb' : '#0077cc';
    ctx.fillStyle = bodyColor;
    
    if (player.isSliding) {
      const slideWidth = screenWidth * 2.2;
      
      ctx.fillStyle = '#005599';
      ctx.beginPath();
      ctx.roundRect(
        feet.x - slideWidth / 2,
        feet.y - screenHeight,
        slideWidth,
        screenHeight,
        8
      );
      ctx.fill();
      
      ctx.fillStyle = '#ffcc66';
      ctx.beginPath();
      ctx.arc(feet.x - slideWidth / 3, feet.y - screenHeight / 2, screenHeight * 0.35, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = '#cc9933';
      ctx.beginPath();
      ctx.arc(
        feet.x - slideWidth / 3,
        feet.y - screenHeight / 2 - screenHeight * 0.15,
        screenHeight * 0.38,
        Math.PI,
        Math.PI * 2
      );
      ctx.fill();
      
      ctx.fillStyle = '#004477';
      ctx.beginPath();
      ctx.arc(feet.x + slideWidth / 4, feet.y - screenHeight / 2, screenHeight * 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const runPhase = player.runAnimationFrame;
      const legSwing = Math.sin(runPhase * Math.PI) * 0.3;
      
      const bodyGradient = ctx.createLinearGradient(
        feet.x - screenWidth / 2,
        head.y,
        feet.x + screenWidth / 2,
        feet.y
      );
      bodyGradient.addColorStop(0, '#0088dd');
      bodyGradient.addColorStop(1, '#0066aa');
      
      ctx.fillStyle = bodyGradient;
      ctx.fillRect(
        feet.x - screenWidth / 2,
        head.y + screenHeight * 0.25,
        screenWidth,
        screenHeight * 0.5
      );

      const legWidth = screenWidth * 0.35;
      const legHeight = screenHeight * 0.3;
      
      ctx.fillStyle = '#005599';
      ctx.fillRect(
        feet.x - screenWidth / 3 - legWidth / 2 + legSwing * screenWidth,
        feet.y - legHeight,
        legWidth,
        legHeight
      );
      ctx.fillRect(
        feet.x + screenWidth / 3 - legWidth / 2 - legSwing * screenWidth,
        feet.y - legHeight,
        legWidth,
        legHeight
      );

      ctx.fillStyle = '#0077cc';
      ctx.beginPath();
      ctx.moveTo(feet.x - screenWidth / 2, head.y + screenHeight * 0.25);
      ctx.lineTo(feet.x - screenWidth / 2 + screenWidth * 0.2, head.y + screenHeight * 0.1);
      ctx.lineTo(feet.x + screenWidth / 2 - screenWidth * 0.2, head.y + screenHeight * 0.1);
      ctx.lineTo(feet.x + screenWidth / 2, head.y + screenHeight * 0.25);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffcc66';
      ctx.beginPath();
      ctx.arc(
        feet.x,
        head.y + screenHeight * 0.08,
        screenWidth * 0.4,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.fillStyle = '#cc9933';
      ctx.beginPath();
      ctx.arc(
        feet.x,
        head.y + screenHeight * 0.02,
        screenWidth * 0.43,
        Math.PI,
        Math.PI * 2
      );
      ctx.fill();
      
      ctx.fillRect(
        feet.x - screenWidth * 0.35,
        head.y - screenHeight * 0.05,
        screenWidth * 0.7,
        screenHeight * 0.08
      );

      ctx.fillStyle = '#333333';
      ctx.beginPath();
      ctx.arc(feet.x - screenWidth * 0.15, head.y + screenHeight * 0.1, screenWidth * 0.07, 0, Math.PI * 2);
      ctx.arc(feet.x + screenWidth * 0.15, head.y + screenHeight * 0.1, screenWidth * 0.07, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(feet.x - screenWidth * 0.13, head.y + screenHeight * 0.08, screenWidth * 0.03, 0, Math.PI * 2);
      ctx.arc(feet.x + screenWidth * 0.17, head.y + screenHeight * 0.08, screenWidth * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }

    if (player.isJumping && player.y > 10) {
      const shadowScale = 1 - (player.y / 150);
      ctx.fillStyle = `rgba(0, 0, 0, ${0.3 * shadowScale})`;
      ctx.beginPath();
      ctx.ellipse(
        feet.x,
        feet.y + 3,
        screenWidth * 0.7 * shadowScale,
        screenWidth * 0.25 * shadowScale,
        0, 0, Math.PI * 2
      );
      ctx.fill();
    }

    if (speed > MAX_SPEED * 0.6 && !player.isJumping && !player.isSliding) {
      const motionLines = 3;
      for (let i = 0; i < motionLines; i++) {
        const lineZ = 30 + i * 20;
        const linePos = this.project(lineZ, trackOffset, playerY + playerHeight / 2);
        const lineLength = 30 + speed * 2;
        
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.3 - i * 0.08})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(linePos.x + lineLength, linePos.y);
        ctx.lineTo(linePos.x, linePos.y);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawObstacles(obstacles: Obstacle[]): void {
    const ctx = this.ctx;
    
    obstacles.forEach(obstacle => {
      if (obstacle.z < -100 || obstacle.z > 1200) return;
      
      const trackOffset = this.getTrackOffset(obstacle.track);
      
      let height: number;
      let width: number;
      let mainColor: string;
      let accentColor: string;
      
      switch (obstacle.type) {
        case ObstacleType.BARRIER:
          height = 95;
          width = 62;
          mainColor = '#e63946';
          accentColor = '#ff6b6b';
          break;
        case ObstacleType.JUMPABLE:
          height = 48;
          width = 52;
          mainColor = '#ff7f00';
          accentColor = '#ffaa00';
          break;
        case ObstacleType.SLIDEABLE:
          height = 125;
          width = 68;
          mainColor = '#ffaa00';
          accentColor = '#ffcc33';
          break;
        case ObstacleType.CONCRETE_BLOCK:
          height = 65;
          width = 58;
          mainColor = '#5a5a6a';
          accentColor = '#7a7a8a';
          break;
        case ObstacleType.RAILING:
          height = 105;
          width = 72;
          mainColor = '#4a4a5a';
          accentColor = '#6a6a7a';
          break;
        default:
          height = 80;
          width = 55;
          mainColor = '#e63946';
          accentColor = '#ff6b6b';
      }

      const bottom = this.project(obstacle.z, trackOffset, 0);
      const top = this.project(obstacle.z, trackOffset, height);
      
      const halfWidth = width / 2 * bottom.scale;
      const topHalfWidth = halfWidth * 0.95;

      if (obstacle.type === ObstacleType.RAILING) {
        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.moveTo(bottom.x - halfWidth * 0.1, bottom.y);
        ctx.lineTo(bottom.x - halfWidth * 0.05, top.y + (bottom.y - top.y) * 0.1);
        ctx.lineTo(bottom.x + halfWidth * 0.05, top.y + (bottom.y - top.y) * 0.1);
        ctx.lineTo(bottom.x + halfWidth * 0.1, bottom.y);
        ctx.closePath();
        ctx.fill();
        
        const postCount = 5;
        for (let i = 0; i < postCount; i++) {
          const postX = bottom.x - halfWidth + (halfWidth * 2) * (i / (postCount - 1));
          
          ctx.fillStyle = accentColor;
          ctx.fillRect(
            postX - bottom.scale * 3,
            top.y,
            bottom.scale * 6,
            bottom.y - top.y
          );
        }
        
        ctx.fillStyle = mainColor;
        const railHeight = (bottom.y - top.y) * 0.25;
        ctx.fillRect(
          top.x - topHalfWidth,
          top.y,
          topHalfWidth * 2,
          railHeight
        );
        ctx.fillRect(
          bottom.x - halfWidth,
          top.y + (bottom.y - top.y) * 0.5 - railHeight / 2,
          halfWidth * 2,
          railHeight
        );
      } else if (obstacle.type === ObstacleType.CONCRETE_BLOCK) {
        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.moveTo(bottom.x - halfWidth, bottom.y);
        ctx.lineTo(bottom.x + halfWidth, bottom.y);
        ctx.lineTo(top.x + topHalfWidth, top.y);
        ctx.lineTo(top.x - topHalfWidth, top.y);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.moveTo(top.x - topHalfWidth, top.y);
        ctx.lineTo(top.x + topHalfWidth, top.y);
        ctx.lineTo(top.x + topHalfWidth * 0.8, top.y + (bottom.y - top.y) * 0.15);
        ctx.lineTo(top.x - topHalfWidth * 0.8, top.y + (bottom.y - top.y) * 0.15);
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.lineWidth = 1;
        ctx.strokeRect(
          top.x - topHalfWidth * 0.5,
          top.y + (bottom.y - top.y) * 0.3,
          topHalfWidth,
          (bottom.y - top.y) * 0.4
        );
      } else if (obstacle.type === ObstacleType.BARRIER) {
        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.moveTo(bottom.x - halfWidth, bottom.y);
        ctx.lineTo(bottom.x + halfWidth, bottom.y);
        ctx.lineTo(top.x + topHalfWidth, top.y);
        ctx.lineTo(top.x - topHalfWidth, top.y);
        ctx.closePath();
        ctx.fill();
        
        const stripeCount = 4;
        const stripeHeight = (bottom.y - top.y) / stripeCount;
        
        for (let i = 0; i < stripeCount; i += 2) {
          const y1 = top.y + i * stripeHeight;
          const y2 = y1 + stripeHeight;
          const progress = i / stripeCount;
          const stripeTopWidth = topHalfWidth * (1 - progress * 0.1);
          const stripeBottomWidth = halfWidth * (1 - (i + 1) / stripeCount * 0.1);
          
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.beginPath();
          ctx.moveTo(bottom.x - stripeBottomWidth, y2);
          ctx.lineTo(bottom.x + stripeBottomWidth, y2);
          ctx.lineTo(top.x + stripeTopWidth, y1);
          ctx.lineTo(top.x - stripeTopWidth, y1);
          ctx.closePath();
          ctx.fill();
        }
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bottom.x - halfWidth, bottom.y);
        ctx.lineTo(bottom.x + halfWidth, bottom.y);
        ctx.lineTo(top.x + topHalfWidth, top.y);
        ctx.lineTo(top.x - topHalfWidth, top.y);
        ctx.closePath();
        ctx.stroke();
      } else if (obstacle.type === ObstacleType.JUMPABLE) {
        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.moveTo(bottom.x - halfWidth, bottom.y);
        ctx.lineTo(bottom.x + halfWidth, bottom.y);
        ctx.lineTo(top.x + topHalfWidth, top.y);
        ctx.lineTo(top.x - topHalfWidth, top.y);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#cc5500';
        const topBarHeight = (bottom.y - top.y) * 0.25;
        ctx.beginPath();
        ctx.moveTo(bottom.x - halfWidth * 0.9, bottom.y - topBarHeight);
        ctx.lineTo(bottom.x + halfWidth * 0.9, bottom.y - topBarHeight);
        ctx.lineTo(top.x + topHalfWidth * 0.8, top.y);
        ctx.lineTo(top.x - topHalfWidth * 0.8, top.y);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = accentColor;
        for (let i = 0; i < 3; i++) {
          const markY = bottom.y - (bottom.y - top.y) * (0.4 + i * 0.15);
          const markWidth = halfWidth * 0.3;
          ctx.fillRect(bottom.x - markWidth, markY, markWidth * 2, bottom.scale * 4);
        }
      } else if (obstacle.type === ObstacleType.SLIDEABLE) {
        ctx.fillStyle = '#cc8800';
        const bottomPartHeight = (bottom.y - top.y) * 0.25;
        ctx.fillRect(
          bottom.x - halfWidth * 0.15,
          bottom.y - bottomPartHeight,
          halfWidth * 0.3,
          bottomPartHeight
        );
        
        ctx.fillStyle = mainColor;
        const barHeight = (bottom.y - top.y) * 0.3;
        ctx.fillRect(
          top.x - topHalfWidth,
          top.y,
          topHalfWidth * 2,
          barHeight
        );
        
        ctx.fillStyle = accentColor;
        ctx.fillRect(
          top.x - topHalfWidth * 0.9,
          top.y + barHeight * 0.1,
          topHalfWidth * 1.8,
          barHeight * 0.3
        );
        
        ctx.strokeStyle = '#aa6600';
        ctx.lineWidth = bottom.scale * 3;
        ctx.beginPath();
        ctx.moveTo(top.x, top.y + barHeight);
        ctx.lineTo(bottom.x - halfWidth * 0.15, bottom.y - bottomPartHeight);
        ctx.moveTo(top.x, top.y + barHeight);
        ctx.lineTo(bottom.x + halfWidth * 0.15, bottom.y - bottomPartHeight);
        ctx.stroke();
      }
    });
  }

  private drawTrains(trains: Train[]): void {
    const ctx = this.ctx;
    
    trains.forEach(train => {
      if (train.z < -600 || train.z > 1500) return;
      
      const trackOffset = this.getTrackOffset(train.track);
      const trainWidth = TRAIN_WIDTH;
      const trainHeight = TRAIN_HEIGHT;
      
      const segments = Math.ceil(train.length / 50);
      
      for (let seg = 0; seg < segments; seg++) {
        const segZ = train.z - seg * 50;
        if (segZ < -100) continue;
        
        const bottom = this.project(segZ, trackOffset, 0);
        const top = this.project(segZ, trackOffset, trainHeight);
        
        const halfWidth = trainWidth / 2 * bottom.scale;
        const topHalfWidth = halfWidth * 0.9;
        
        if (train.isOncoming) {
          const trainGradient = ctx.createLinearGradient(
            top.x - topHalfWidth, top.y,
            bottom.x - halfWidth, bottom.y
          );
          trainGradient.addColorStop(0, '#2a2a3a');
          trainGradient.addColorStop(1, '#1a1a2a');
          
          ctx.fillStyle = trainGradient;
          ctx.beginPath();
          ctx.moveTo(bottom.x - halfWidth, bottom.y);
          ctx.lineTo(bottom.x + halfWidth, bottom.y);
          ctx.lineTo(top.x + topHalfWidth, top.y);
          ctx.lineTo(top.x - topHalfWidth, top.y);
          ctx.closePath();
          ctx.fill();
          
          ctx.fillStyle = '#cc3333';
          ctx.beginPath();
          ctx.arc(top.x - topHalfWidth * 0.4, top.y + (bottom.y - top.y) * 0.08, topHalfWidth * 0.15, 0, Math.PI * 2);
          ctx.arc(top.x + topHalfWidth * 0.4, top.y + (bottom.y - top.y) * 0.08, topHalfWidth * 0.15, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.shadowColor = 'rgba(255, 0, 0, 0.5)';
          ctx.shadowBlur = 10 * bottom.scale;
          ctx.fill();
          ctx.shadowBlur = 0;
          
          ctx.fillStyle = '#1a1a2a';
          ctx.fillRect(
            top.x - topHalfWidth * 0.8,
            top.y + (bottom.y - top.y) * 0.2,
            topHalfWidth * 1.6,
            (bottom.y - top.y) * 0.15
          );
          
          ctx.fillStyle = '#88ccff';
          const windowWidth = topHalfWidth * 0.35;
          const windowHeight = (bottom.y - top.y) * 0.12;
          for (let w = 0; w < 2; w++) {
            const wx = top.x - topHalfWidth * 0.6 + w * topHalfWidth * 0.7;
            ctx.fillRect(wx, top.y + (bottom.y - top.y) * 0.4, windowWidth, windowHeight);
          }
          
          ctx.strokeStyle = '#444466';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(bottom.x - halfWidth, bottom.y);
          ctx.lineTo(bottom.x + halfWidth, bottom.y);
          ctx.lineTo(top.x + topHalfWidth, top.y);
          ctx.lineTo(top.x - topHalfWidth, top.y);
          ctx.closePath();
          ctx.stroke();
        } else {
          const trainGradient = ctx.createLinearGradient(
            top.x - topHalfWidth, top.y,
            bottom.x - halfWidth, bottom.y
          );
          trainGradient.addColorStop(0, '#1a1a2a');
          trainGradient.addColorStop(1, '#0a0a1a');
          
          ctx.fillStyle = trainGradient;
          ctx.beginPath();
          ctx.moveTo(bottom.x - halfWidth, bottom.y);
          ctx.lineTo(bottom.x + halfWidth, bottom.y);
          ctx.lineTo(top.x + topHalfWidth, top.y);
          ctx.lineTo(top.x - topHalfWidth, top.y);
          ctx.closePath();
          ctx.fill();
          
          ctx.fillStyle = '#333344';
          ctx.fillRect(
            top.x - topHalfWidth * 0.8,
            top.y + (bottom.y - top.y) * 0.1,
            topHalfWidth * 1.6,
            (bottom.y - top.y) * 0.15
          );
          
          ctx.fillStyle = '#666677';
          const windowWidth2 = topHalfWidth * 0.25;
          const windowHeight2 = (bottom.y - top.y) * 0.1;
          for (let w = 0; w < 3; w++) {
            const wx = top.x - topHalfWidth * 0.6 + w * topHalfWidth * 0.55;
            ctx.fillRect(wx, top.y + (bottom.y - top.y) * 0.35, windowWidth2, windowHeight2);
          }
          
          ctx.strokeStyle = '#333344';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(bottom.x - halfWidth, bottom.y);
          ctx.lineTo(bottom.x + halfWidth, bottom.y);
          ctx.lineTo(top.x + topHalfWidth, top.y);
          ctx.lineTo(top.x - topHalfWidth, top.y);
          ctx.closePath();
          ctx.stroke();
        }
      }
    });
  }

  private drawCoins(coins: Coin[]): void {
    const ctx = this.ctx;
    const time = Date.now() / 1000;
    
    coins.forEach(coin => {
      if (coin.z < -100 || coin.z > 1200) return;
      
      const trackOffset = this.getTrackOffset(coin.track);
      const coinY = coin.yOffset || 40;
      const pos = this.project(coin.z, trackOffset, coinY);
      
      const radius = 13 * pos.scale;
      const bobOffset = Math.sin(time * 3.5 + (coin.id || 0)) * 4 * pos.scale;
      const bobY = pos.y + bobOffset;
      
      const rotationAngle = time * 2 + (coin.trailIndex || 0) * 0.5;
      const scaleX = Math.abs(Math.cos(rotationAngle));
      
      ctx.save();
      ctx.translate(pos.x, bobY);
      ctx.scale(scaleX, 1);
      
      ctx.shadowColor = 'rgba(255, 200, 0, 0.6)';
      ctx.shadowBlur = 8 * pos.scale;
      
      const gradient = ctx.createRadialGradient(
        -radius * 0.3, -radius * 0.3, 0,
        0, 0, radius
      );
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(0.25, '#ffff88');
      gradient.addColorStop(0.6, '#ffcc00');
      gradient.addColorStop(1, '#cc9900');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0;

      ctx.strokeStyle = '#cc9900';
      ctx.lineWidth = 2 * pos.scale;
      ctx.stroke();
      
      if (scaleX > 0.3) {
        ctx.fillStyle = '#cc9900';
        ctx.font = `bold ${Math.floor(radius * 0.85)}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 0);
      }
      
      ctx.restore();
    });
  }

  private drawPowerUps(powerUps: PowerUp[]): void {
    const ctx = this.ctx;
    const time = Date.now() / 1000;
    
    powerUps.forEach(powerUp => {
      if (powerUp.z < -100 || powerUp.z > 1200) return;
      
      const trackOffset = this.getTrackOffset(powerUp.track);
      const powerUpY = 55;
      const pos = this.project(powerUp.z, trackOffset, powerUpY);
      
      const radius = 18 * pos.scale;
      const bobOffset = Math.sin(time * 4 + (powerUp.id || 0)) * 6 * pos.scale;
      const bobY = pos.y + bobOffset;
      
      let color: string;
      let glowColor: string;
      let symbol: string;
      
      switch (powerUp.type) {
        case PowerUpType.MAGNET:
          color = '#ff00ff';
          glowColor = 'rgba(255, 0, 255, 0.6)';
          symbol = 'M';
          break;
        case PowerUpType.SHIELD:
          color = '#00ff66';
          glowColor = 'rgba(0, 255, 102, 0.6)';
          symbol = 'S';
          break;
        case PowerUpType.DOUBLE_SCORE:
          color = '#00ffff';
          glowColor = 'rgba(0, 255, 255, 0.6)';
          symbol = 'x2';
          break;
        default:
          color = '#ffffff';
          glowColor = 'rgba(255, 255, 255, 0.5)';
          symbol = '?';
      }

      ctx.save();
      
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 20 * pos.scale;
      
      const pulseRadius = radius * (1 + Math.sin(time * 3) * 0.1);
      
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2 * pos.scale;
      ctx.beginPath();
      ctx.arc(pos.x, bobY, pulseRadius * 1.3, 0, Math.PI * 2);
      ctx.stroke();

      const gradient = ctx.createRadialGradient(
        pos.x - radius * 0.3, bobY - radius * 0.3, 0,
        pos.x, bobY, radius
      );
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(0.4, color);
      gradient.addColorStop(1, color);
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(pos.x, bobY, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2 * pos.scale;
      ctx.stroke();
      
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1 * pos.scale;
      ctx.beginPath();
      ctx.arc(pos.x, bobY, radius * 0.7, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.floor(radius * 0.65)}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, pos.x, bobY);
      
      ctx.restore();
    });
  }

  private drawHUD(speed: number): void {
    const ctx = this.ctx;
    
    if (speed > MAX_SPEED * 0.6) {
      const vignetGradient = ctx.createRadialGradient(
        CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.3,
        CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.8
      );
      const intensity = (speed - MAX_SPEED * 0.6) / (MAX_SPEED * 0.4) * 0.3;
      vignetGradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignetGradient.addColorStop(1, `rgba(0, 0, 0, ${intensity})`);
      
      ctx.fillStyle = vignetGradient;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  }

  render(
    player: Player,
    obstacles: Obstacle[],
    coins: Coin[],
    powerUps: PowerUp[],
    _segments: Segment[],
    trains: Train[] = [],
    speed: number = INITIAL_SPEED
  ): void {
    const ctx = this.ctx;
    
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    this.drawBackground(speed);
    this.drawTracks(speed);
    
    const allObjects = [
      ...obstacles.map(o => ({ ...o, objType: 'obstacle' })),
      ...coins.map(c => ({ ...c, objType: 'coin' })),
      ...powerUps.map(p => ({ ...p, objType: 'powerup' })),
      ...trains.map(t => ({ ...t, objType: 'train', displayZ: t.z }))
    ].sort((a, b) => {
      const aZ = 'displayZ' in a ? (a as any).displayZ : (a as any).z;
      const bZ = 'displayZ' in b ? (b as any).displayZ : (b as any).z;
      return bZ - aZ;
    });
    
    let playerDrawn = false;
    
    for (const obj of allObjects) {
      const objZ = 'displayZ' in obj ? (obj as any).displayZ : (obj as any).z;
      
      if (!playerDrawn && objZ < 30) {
        this.drawPlayer(player, speed);
        playerDrawn = true;
      }
      
      if ('objType' in obj) {
        switch ((obj as any).objType) {
          case 'obstacle':
            this.drawObstacles([obj as Obstacle]);
            break;
          case 'coin':
            this.drawCoins([obj as Coin]);
            break;
          case 'powerup':
            this.drawPowerUps([obj as PowerUp]);
            break;
          case 'train':
            this.drawTrains([{
              id: (obj as any).id,
              track: (obj as any).track,
              z: (obj as any).z,
              length: (obj as any).length,
              isOncoming: (obj as any).isOncoming,
              speed: (obj as any).speed,
              passed: (obj as any).passed
            }]);
            break;
        }
      }
    }
    
    if (!playerDrawn) {
      this.drawPlayer(player, speed);
    }
    
    this.drawHUD(speed);
  }

  resize(width: number, height: number): void {
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
  }
}
