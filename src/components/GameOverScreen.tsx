import React from 'react';

interface GameOverScreenProps {
  score: number;
  coins: number;
  isNewHighScore: boolean;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  score,
  coins,
  isNewHighScore,
  onRestart,
  onMainMenu
}) => {
  return (
    <div className="game-over-screen">
      <div className="game-over-screen__content">
        <h2 className="game-over-screen__title">游戏结束</h2>
        
        {isNewHighScore && (
          <div className="game-over-screen__new-record">
            <span className="game-over-screen__record-text">新纪录!</span>
          </div>
        )}
        
        <div className="game-over-screen__stats">
          <div className="game-over-screen__stat">
            <span className="game-over-screen__stat-label">得分</span>
            <span className="game-over-screen__stat-value">{Math.floor(score).toLocaleString()}</span>
          </div>
          
          <div className="game-over-screen__stat">
            <span className="game-over-screen__stat-label">金币</span>
            <span className="game-over-screen__stat-value">{coins}</span>
          </div>
        </div>
        
        <div className="game-over-screen__buttons">
          <button 
            className="button button--primary button--large"
            onClick={onRestart}
          >
            再来一次
          </button>
          
          <button 
            className="button button--secondary button--large"
            onClick={onMainMenu}
          >
            返回主菜单
          </button>
        </div>
      </div>
    </div>
  );
};
