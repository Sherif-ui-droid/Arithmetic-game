import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyStats, getPersonalBest, mergeStats, readSettings, readStats, recordGame, saveSettings } from './storage';

function installMemoryStorage(): void {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key)
  });
}

describe('persistent records', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('stores per-difficulty and per-mode bests without replacing a better score', () => {
    installMemoryStorage();

    const first = recordGame(emptyStats(), {
      difficulty: 3, mode: 'speed', score: 420, correct: 8, longestStreak: 6
    });
    const second = recordGame(first.stats, {
      difficulty: 3, mode: 'speed', score: 120, correct: 4, longestStreak: 3
    });
    const otherMode = recordGame(second.stats, {
      difficulty: 3, mode: 'classic', score: 150, correct: 5, longestStreak: 4
    });

    expect(first.isRecord).toBe(true);
    expect(second.isRecord).toBe(false);
    expect(getPersonalBest(otherMode.stats, 3, 'speed')).toBe(420);
    expect(otherMode.stats.highscores['difficulty:3']).toBe(420);
    expect(otherMode.stats.highscores['mode:classic']).toBe(150);
    expect(readStats()).toEqual(otherMode.stats);
    expect(otherMode.stats.gamesPlayed).toBe(3);
    expect(otherMode.stats.totalCorrect).toBe(17);
    expect(otherMode.stats.longestStreak).toBe(6);
  });

  it('persists difficulty, mode, and sound preferences', () => {
    installMemoryStorage();
    const settings = { soundEnabled: false, difficulty: 5 as const, mode: 'endless' as const };
    saveSettings(settings);
    expect(readSettings()).toEqual(settings);
  });

  it('merges cloud records without lowering local personal bests', () => {
    const local = {
      ...emptyStats(), gamesPlayed: 3, totalCorrect: 15, longestStreak: 8, bestScore: 230,
      highscores: { 'd2:classic': 230 }
    };
    const cloud = {
      ...emptyStats(), gamesPlayed: 5, totalCorrect: 12, longestStreak: 6, bestScore: 300,
      highscores: { 'd2:classic': 180, 'd5:speed': 300 }
    };
    expect(mergeStats(local, cloud)).toEqual({
      gamesPlayed: 5, totalCorrect: 15, longestStreak: 8, bestScore: 300,
      highscores: { 'd2:classic': 230, 'd5:speed': 300 }
    });
  });
});
