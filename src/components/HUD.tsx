import React from 'react';
import { ActivePowerUp, PowerUpType } from '../game/types';

interface HUDProps {
  score: number;
  coins: number;
  lives: number;
  speed: number;
  powerUps: ActivePowerUp[];
  isPaused: boolean;
  onPause: () => void;
}

const getPowerUpName = (type: PowerUpType): string => {
  switch (type) {
    case PowerUpType.MAGNET: return '磁铁';
    case PowerUpType.SHIELD: return '护盾';
    case PowerUpType.DOUBLE_SCORE: return '双倍积分';
    default: return '';
  }
};

const getPowerUpColor = (type: PowerUpType): string => {
  switch (type) {
    case PowerUpType.MAGNET: return '#ff00ff';
    case PowerUpType.SHIELD: return '#00ff00';
    case PowerUpType.DOUBLE_SCORE: return '#00ffff';
    default: return '#ffffff';
  }
};

export const HUD: React.FC<HUDProps> = ({
  score,
  coins,
  lives,
  speed,
  powerUps,
  isPaused,
  onPause
}) => {
  return (
    <div className="hud">
      <div className="hud__top">
        <div className="hud__left">
          <div className="hud__stat hud__stat--score">
            <span className="hud__stat-label">得分</span>
            <span className="hud__stat-value">{Math.floor(score).toLocaleString()}</span>
          </div>
          
          <div className="hud__stat hud__stat--coins">
            <span className="hud__coin-icon">$</span>
            <span className="hud__stat-value">{coins}</span>
          </div>
        </div>
        
        <div className="hud__right">
          <div className="hud__stat hud__stat--lives">
            <span className="hud__lives-label">生命</span>
            <div className="hud__lives-indicators">
              {Array.from({ length: 3 }).map((_, index) => (
                <span 
                  key={index} 
                  className={`hud__life-indicator ${index < lives ? 'hud__life-indicator--active' : ''}`}
                >
                  ❤
                </span>
              ))}
            </div>
          </div>
          
          <div className="hud__stat hud__stat--speed">
            <span className="hud__stat-label">速度</span>
            <span className="hud__stat-value">{speed.toFixed(1)}x</span>
          </div>
        </div>
      </div>
      
      {powerUps.length > 0 && (
        <div className="hud__power-ups">
          {powerUps.map((powerUp, index) => (
            <div 
              key={index} 
              className="hud__power-up"
              style={{ borderColor: getPowerUpColor(powerUp.type) }}
            >
              <span className="hud__power-up-name">{getPowerUpName(powerUp.type)}</span>
              <div className="hud__power-up-timer">
                <div 
                  className="hud__power-up-progress"
                  style={{ 
                    width: `${(powerUp.remainingTime / powerUp.duration) * 100}%`,
                    backgroundColor: getPowerUpColor(powerUp.type)
                  }}
                />
              </div>
              <span className="hud__power-up-time">
                {(powerUp.remainingTime / 1000).toFixed(1)}s
              </span>
            </div>
          ))}
        </div>
      )}
      
      <div className="hud__controls">
        <button 
          className="button button--small button--pause"
          onClick={onPause}
        >
          {isPaused ? '继续' : '暂停'}
        </button>
      </div>
      
      <div className="hud__controls-hint">
        <div className="hud__key-hints">
          <span className="hud__key">←</span>
          <span className="hud__key-hint-text">左移</span>
          
          <span className="hud__key">→</span>
          <span className="hud__key-hint-text">右移</span>
          
          <span className="hud__key">↑</span>
          <span className="hud__key-hint-text">跳跃</span>
          
          <span className="hud__key">↓</span>
          <span className="hud__key-hint-text">下滑</span>
        </div>
      </div>
    </div>
  );
};
