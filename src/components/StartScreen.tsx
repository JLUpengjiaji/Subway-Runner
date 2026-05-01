import React from 'react';
import { ScoreEntry } from '../game/types';

interface StartScreenProps {
  onStart: () => void;
  onShowInstructions: () => void;
  onShowLeaderboard: () => void;
  highScore: ScoreEntry | null;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  onStart,
  onShowInstructions,
  onShowLeaderboard,
  highScore
}) => {
  return (
    <div className="start-screen">
      <div className="start-screen__content">
        <h1 className="start-screen__title">Subway Runner</h1>
        <p className="start-screen__subtitle">地铁跑酷</p>
        
        {highScore && (
          <div className="start-screen__high-score">
            <span className="start-screen__high-score-label">最高分:</span>
            <span className="start-screen__high-score-value">{highScore.score.toLocaleString()}</span>
            <span className="start-screen__high-score-coins">({highScore.coins} 金币)</span>
          </div>
        )}
        
        <div className="start-screen__buttons">
          <button 
            className="button button--primary button--large"
            onClick={onStart}
          >
            开始游戏
          </button>
          
          <button 
            className="button button--secondary button--large"
            onClick={onShowInstructions}
          >
            操作说明
          </button>
          
          <button 
            className="button button--secondary button--large"
            onClick={onShowLeaderboard}
          >
            排行榜
          </button>
        </div>
        
        <div className="start-screen__controls-hint">
          <p>使用键盘方向键控制角色</p>
          <div className="start-screen__keys">
            <span className="key">↑</span>
            <span className="key">←</span>
            <span className="key">↓</span>
            <span className="key">→</span>
          </div>
        </div>
      </div>
    </div>
  );
};
