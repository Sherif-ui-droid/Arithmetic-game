import type { Difficulty } from './questions';

export type GameMode = 'classic' | 'sudden' | 'speed' | 'endless';

export const GAME_DURATION_SECONDS = 120;

export function isTimedMode(mode: GameMode): boolean {
  return mode !== 'endless';
}

export function endsRunOnIncorrect(mode: GameMode): boolean {
  return mode === 'sudden' || mode === 'endless';
}

export function remainingTimeMs(deadline: number, now: number): number {
  return Math.max(0, deadline - now);
}

export function formatRemainingTime(remainingMs: number): string {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

export function basePoints(difficulty: Difficulty): number {
  return difficulty;
}

export function comboMultiplier(streak: number): number {
  return Math.min(1 + Math.floor(Math.max(0, streak) / 5) * 0.5, 4);
}

export function scoreAnswer(
  difficulty: Difficulty,
  mode: GameMode,
  streak: number,
  responseMs: number
): { points: number; base: number; bonus: number; multiplier: number } {
  const base = basePoints(difficulty);
  const combo = comboMultiplier(streak);
  const modeMultiplier = mode === 'sudden' ? 2 : 1;
  const speedBonus = mode === 'speed' ? Math.max(0, Math.ceil((8000 - Math.max(0, responseMs)) / 1000)) * 2 : 0;
  const points = Math.round(base * combo * modeMultiplier) + speedBonus;
  return { points, base, bonus: points - base, multiplier: combo * modeMultiplier };
}
