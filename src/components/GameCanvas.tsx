import React, { useRef, useEffect } from 'react';
import { Renderer } from '../game/Renderer';
import { Player, Obstacle, Coin, PowerUp, Segment } from '../game/types';

interface GameCanvasProps {
  player: Player;
  obstacles: Obstacle[];
  coins: Coin[];
  powerUps: PowerUp[];
  segments: Segment[];
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  player,
  obstacles,
  coins,
  powerUps,
  segments
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);

  useEffect(() => {
    if (canvasRef.current && !rendererRef.current) {
      rendererRef.current = new Renderer(canvasRef.current);
      
      const updateSize = () => {
        if (rendererRef.current) {
          const canvas = canvasRef.current;
          if (canvas) {
            const container = canvas.parentElement;
            if (container) {
              rendererRef.current.resize(container.clientWidth, container.clientHeight);
            }
          }
        }
      };

      updateSize();
      window.addEventListener('resize', updateSize);
      
      return () => {
        window.removeEventListener('resize', updateSize);
      };
    }
  }, []);

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.render(player, obstacles, coins, powerUps, segments);
    }
  }, [player, obstacles, coins, powerUps, segments]);

  return (
    <div className="game-canvas-container">
      <canvas 
        ref={canvasRef} 
        className="game-canvas"
      />
    </div>
  );
};
