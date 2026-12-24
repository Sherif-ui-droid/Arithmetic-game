import type { Difficulty } from './questions';
import type { GameMode } from './scoring';

const STATS_KEY = 'arithmetic-rush:stats:v1';
const SETTINGS_KEY = 'arithmetic-rush:settings:v1';

export interface PlayerStats {
  gamesPlayed: number;
  totalCorrect: number;
  longestStreak: number;
  bestScore: number;
  highscores: Record<string, number>;
}

export interface GameResult {
  difficulty: Difficulty;
  mode: GameMode;
  score: number;
  correct: number;
  longestStreak: number;
}

export interface PlayerSettings {
  soundEnabled: boolean;
  difficulty: Difficulty;
  mode: GameMode;
}

export const emptyStats = (): PlayerStats => ({
  gamesPlayed: 0,
  totalCorrect: 0,
  longestStreak: 0,
  bestScore: 0,
  highscores: {}
});

function validCounter(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function normalizeStats(value: unknown): PlayerStats | null {
  if (typeof value !== 'object' || value === null) return null;
  const candidate = value as Record<string, unknown>;
  const highscores = candidate.highscores;
  if (
    !validCounter(candidate.gamesPlayed) || !validCounter(candidate.totalCorrect) ||
    !validCounter(candidate.longestStreak) || !validCounter(candidate.bestScore) ||
    typeof highscores !== 'object' || highscores === null || Array.isArray(highscores) ||
    Object.values(highscores).some((score) => !validCounter(score))
  ) return null;
  return {
    gamesPlayed: candidate.gamesPlayed,
    totalCorrect: candidate.totalCorrect,
    longestStreak: candidate.longestStreak,
    bestScore: candidate.bestScore,
    highscores: highscores as Record<string, number>
  };
}

export function readStats(): PlayerStats {
  const raw = localStorage.getItem(STATS_KEY);
  if (raw === null) return emptyStats();
  const stats = normalizeStats(JSON.parse(raw));
  if (stats === null) {
    throw new Error('Saved game records could not be read. Clear this site’s storage to reset them.');
  }
  return stats;
}

export function mergeStats(local: PlayerStats, cloudValue: unknown): PlayerStats {
  const cloud = normalizeStats(cloudValue);
  if (cloud === null) return local;
  const highscores = { ...local.highscores };
  for (const [key, score] of Object.entries(cloud.highscores)) {
    highscores[key] = Math.max(score, highscores[key] ?? 0);
  }
  return {
    gamesPlayed: Math.max(local.gamesPlayed, cloud.gamesPlayed),
    totalCorrect: Math.max(local.totalCorrect, cloud.totalCorrect),
    longestStreak: Math.max(local.longestStreak, cloud.longestStreak),
    bestScore: Math.max(local.bestScore, cloud.bestScore),
    highscores
  };
}

export function writeStats(stats: PlayerStats): void {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
}

export function recordGame(stats: PlayerStats, result: GameResult): { stats: PlayerStats; isRecord: boolean } {
  const key = `d${result.difficulty}:${result.mode}`;
  const isRecord = result.score > (stats.highscores[key] ?? 0);
  const highscores = {
    ...stats.highscores,
    [key]: Math.max(result.score, stats.highscores[key] ?? 0),
    [`difficulty:${result.difficulty}`]: Math.max(result.score, stats.highscores[`difficulty:${result.difficulty}`] ?? 0),
    [`mode:${result.mode}`]: Math.max(result.score, stats.highscores[`mode:${result.mode}`] ?? 0)
  };
  const next = {
    gamesPlayed: stats.gamesPlayed + 1,
    totalCorrect: stats.totalCorrect + result.correct,
    longestStreak: Math.max(stats.longestStreak, result.longestStreak),
    bestScore: Math.max(stats.bestScore, result.score),
    highscores
  };
  writeStats(next);
  return { stats: next, isRecord };
}

export function readSettings(): PlayerSettings {
  const raw = localStorage.getItem(SETTINGS_KEY);
  if (!raw) return { soundEnabled: true, difficulty: 1, mode: 'classic' };
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Saved preferences could not be read. Clear this site’s storage to reset them.');
  }
  const candidate = parsed as Record<string, unknown>;
  if (
    typeof candidate.soundEnabled !== 'boolean' ||
    ![1, 2, 3, 4, 5].includes(candidate.difficulty as number) ||
    !['classic', 'sudden', 'speed', 'endless'].includes(candidate.mode as string)
  ) {
    throw new Error('Saved preferences could not be read. Clear this site’s storage to reset them.');
  }
  return {
    soundEnabled: candidate.soundEnabled,
    difficulty: candidate.difficulty as Difficulty,
    mode: candidate.mode as GameMode
  };
}

export function saveSettings(settings: PlayerSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function getPersonalBest(stats: PlayerStats, difficulty: Difficulty, mode: GameMode): number {
  return stats.highscores[`d${difficulty}:${mode}`] ?? 0;
}

