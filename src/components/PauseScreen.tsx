import React from 'react';

interface PauseScreenProps {
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const PauseScreen: React.FC<PauseScreenProps> = ({
  onResume,
  onRestart,
  onMainMenu
}) => {
  return (
    <div className="pause-screen">
      <div className="pause-screen__content">
        <h2 className="pause-screen__title">游戏暂停</h2>
        
        <div className="pause-screen__buttons">
          <button 
            className="button button--primary button--large"
            onClick={onResume}
          >
            继续游戏
          </button>
          
          <button 
            className="button button--secondary button--large"
            onClick={onRestart}
          >
            重新开始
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
