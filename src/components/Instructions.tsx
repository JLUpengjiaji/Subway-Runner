import React from 'react';

interface InstructionsProps {
  onClose: () => void;
}

export const Instructions: React.FC<InstructionsProps> = ({ onClose }) => {
  return (
    <div className="modal-overlay">
      <div className="modal modal--instructions">
        <h2 className="modal__title">操作说明</h2>
        
        <div className="instructions__content">
          <div className="instructions__section">
            <h3 className="instructions__section-title">基本操作</h3>
            <div className="instructions__controls">
              <div className="instructions__control">
                <div className="instructions__key">←</div>
                <div className="instructions__text">向左移动轨道</div>
              </div>
              
              <div className="instructions__control">
                <div className="instructions__key">→</div>
                <div className="instructions__text">向右移动轨道</div>
              </div>
              
              <div className="instructions__control">
                <div className="instructions__key">↑</div>
                <div className="instructions__text">跳跃（躲避低障碍物）</div>
              </div>
              
              <div className="instructions__control">
                <div className="instructions__key">↓</div>
                <div className="instructions__text">下滑（躲避高障碍物）</div>
              </div>
            </div>
          </div>
          
          <div className="instructions__section">
            <h3 className="instructions__section-title">障碍物类型</h3>
            <div className="instructions__obstacles">
              <div className="instructions__obstacle">
                <div className="instructions__obstacle-icon" style={{ backgroundColor: '#ff4444' }}></div>
                <div className="instructions__text">
                  <strong>栏杆</strong> - 无法通过，需要换轨躲避
                </div>
              </div>
              
              <div className="instructions__obstacle">
                <div className="instructions__obstacle-icon" style={{ backgroundColor: '#ff8800' }}></div>
                <div className="instructions__text">
                  <strong>低矮障碍</strong> - 可以跳跃越过
                </div>
              </div>
              
              <div className="instructions__obstacle">
                <div className="instructions__obstacle-icon" style={{ backgroundColor: '#ffaa00' }}></div>
                <div className="instructions__text">
                  <strong>高架障碍</strong> - 可以下滑穿过
                </div>
              </div>
            </div>
          </div>
          
          <div className="instructions__section">
            <h3 className="instructions__section-title">道具说明</h3>
            <div className="instructions__power-ups">
              <div className="instructions__power-up">
                <div className="instructions__power-up-icon" style={{ backgroundColor: '#ff00ff' }}>M</div>
                <div className="instructions__text">
                  <strong>磁铁</strong> - 自动吸引附近的金币，持续 5 秒
                </div>
              </div>
              
              <div className="instructions__power-up">
                <div className="instructions__power-up-icon" style={{ backgroundColor: '#00ff00' }}>S</div>
                <div className="instructions__text">
                  <strong>护盾</strong> - 免疫一次碰撞伤害，持续 8 秒
                </div>
              </div>
              
              <div className="instructions__power-up">
                <div className="instructions__power-up-icon" style={{ backgroundColor: '#00ffff' }}>x2</div>
                <div className="instructions__text">
                  <strong>双倍积分</strong> - 所有得分翻倍，持续 10 秒
                </div>
              </div>
            </div>
          </div>
          
          <div className="instructions__section">
            <h3 className="instructions__section-title">游戏提示</h3>
            <ul className="instructions__tips">
              <li>收集金币可以获得额外分数</li>
              <li>游戏速度会随着时间逐渐加快</li>
              <li>你有 3 条生命，被障碍物撞到会失去 1 条</li>
              <li>按 <kbd>ESC</kbd> 键可以暂停/继续游戏</li>
              <li>最高分会自动保存到本地排行榜</li>
            </ul>
          </div>
        </div>
        
        <button 
          className="button button--primary"
          onClick={onClose}
        >
          知道了
        </button>
      </div>
    </div>
  );
};
