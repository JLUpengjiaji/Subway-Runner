import React, { useRef, useEffect } from 'react';
import { Renderer } from '../game/Renderer';
import { Player, Obstacle, Coin, PowerUp, Segment, Train } from '../game/types';
import { INITIAL_SPEED } from '../game/constants';

interface GameCanvasProps {
  player: Player;
  obstacles: Obstacle[];
  coins: Coin[];
  powerUps: PowerUp[];
  segments: Segment[];
  trains?: Train[];
  speed?: number;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  player,
  obstacles,
  coins,
  powerUps,
  segments,
  trains = [],
  speed = INITIAL_SPEED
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
      rendererRef.current.render(player, obstacles, coins, powerUps, segments, trains, speed);
    }
  }, [player, obstacles, coins, powerUps, segments, trains, speed]);

  return (
    <div className="game-canvas-container">
      <canvas 
        ref={canvasRef} 
        className="game-canvas"
      />
    </div>
  );
};
