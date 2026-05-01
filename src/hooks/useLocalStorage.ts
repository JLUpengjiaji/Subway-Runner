import { useState, useEffect, useCallback } from 'react';
import { ScoreEntry } from '../game/types';

const LEADERBOARD_KEY = 'subway_runner_leaderboard';
const MAX_ENTRIES = 10;

export function useLocalStorage() {
  const [leaderboard, setLeaderboard] = useState<ScoreEntry[]>([]);

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = useCallback(() => {
    try {
      const data = localStorage.getItem(LEADERBOARD_KEY);
      if (data) {
        setLeaderboard(JSON.parse(data));
      } else {
        setLeaderboard([]);
      }
    } catch (error) {
      console.error('Failed to load leaderboard:', error);
      setLeaderboard([]);
    }
  }, []);

  const saveScore = useCallback((score: number, coins: number): void => {
    const newEntry: ScoreEntry = {
      score: Math.floor(score),
      coins,
      date: new Date().toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    };

    setLeaderboard(prev => {
      const updated = [...prev, newEntry]
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_ENTRIES);

      try {
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(updated));
      } catch (error) {
        console.error('Failed to save score:', error);
      }

      return updated;
    });
  }, []);

  const clearLeaderboard = useCallback(() => {
    try {
      localStorage.removeItem(LEADERBOARD_KEY);
      setLeaderboard([]);
    } catch (error) {
      console.error('Failed to clear leaderboard:', error);
    }
  }, []);

  return {
    leaderboard,
    loadLeaderboard,
    saveScore,
    clearLeaderboard
  };
}
