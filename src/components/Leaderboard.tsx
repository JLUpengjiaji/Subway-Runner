import React from 'react';
import { ScoreEntry } from '../game/types';

interface LeaderboardProps {
  scores: ScoreEntry[];
  onClose: () => void;
  onClear: () => void;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({
  scores,
  onClose,
  onClear
}) => {
  const getRankText = (index: number): string => {
    if (index === 0) return '1st';
    if (index === 1) return '2nd';
    if (index === 2) return '3rd';
    return `${index + 1}th`;
  };

  const getRankColor = (index: number): string => {
    if (index === 0) return '#ffd700';
    if (index === 1) return '#c0c0c0';
    if (index === 2) return '#cd7f32';
    return '#666666';
  };

  return (
    <div className="modal-overlay">
      <div className="modal modal--leaderboard">
        <h2 className="modal__title">排行榜</h2>
        
        {scores.length > 0 ? (
          <div className="leaderboard__list">
            {scores.map((score, index) => (
              <div 
                key={index} 
                className="leaderboard__item"
                style={{ 
                  borderLeftColor: getRankColor(index),
                  backgroundColor: index === 0 ? 'rgba(255, 215, 0, 0.1)' : 'transparent'
                }}
              >
                <div className="leaderboard__rank" style={{ color: getRankColor(index) }}>
                  {getRankText(index)}
                </div>
                
                <div className="leaderboard__info">
                  <div className="leaderboard__score">{score.score.toLocaleString()}</div>
                  <div className="leaderboard__details">
                    <span className="leaderboard__coins">{score.coins} 金币</span>
                    <span className="leaderboard__date">{score.date}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="leaderboard__empty">
            <p>暂无记录</p>
            <p className="leaderboard__empty-hint">开始游戏来创造你的第一个记录！</p>
          </div>
        )}
        
        <div className="leaderboard__buttons">
          {scores.length > 0 && (
            <button 
              className="button button--danger button--small"
              onClick={onClear}
            >
              清空记录
            </button>
          )}
          
          <button 
            className="button button--primary"
            onClick={onClose}
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};
