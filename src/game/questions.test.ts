import { describe, expect, it } from 'vitest';
import { generateQuestion, isCorrectAnswer, type Difficulty } from './questions';
import {
  comboMultiplier, endsRunOnIncorrect, formatRemainingTime, GAME_DURATION_SECONDS, isTimedMode,
  remainingTimeMs, scoreAnswer
} from './scoring';

describe('question generation', () => {
  it('generates valid, answerable questions at all five levels', () => {
    for (const level of [1, 2, 3, 4, 5] as Difficulty[]) {
      for (let i = 0; i < 250; i += 1) {
        const question = generateQuestion(level);
        expect(question.prompt).toBeTruthy();
        expect(Number.isFinite(question.answer)).toBe(true);
        expect(isCorrectAnswer(question, String(question.answer))).toBe(true);
      }
    }
  });

  it('requires exact whole-number answers and accepts two-decimal rounding tolerance', () => {
    const whole = { prompt: '8 × 7', answer: 56, decimals: 0 as const, hint: '' };
    const decimal = { prompt: '1/7 as a percentage', answer: 14.29, decimals: 2 as const, hint: '' };
    expect(isCorrectAnswer(whole, '56')).toBe(true);
    expect(isCorrectAnswer(whole, '56.1')).toBe(false);
    expect(isCorrectAnswer(decimal, '14.29')).toBe(true);
    expect(isCorrectAnswer(decimal, '14.28')).toBe(false);
    expect(isCorrectAnswer(whole, '')).toBe(false);
    expect(isCorrectAnswer(whole, '1,2')).toBe(false);
  });
});

describe('scoring', () => {
  it('applies the correct failure and timer rules for every game mode', () => {
    expect(endsRunOnIncorrect('classic')).toBe(false);
    expect(endsRunOnIncorrect('speed')).toBe(false);
    expect(endsRunOnIncorrect('sudden')).toBe(true);
    expect(endsRunOnIncorrect('endless')).toBe(true);
    expect(isTimedMode('classic')).toBe(true);
    expect(isTimedMode('sudden')).toBe(true);
    expect(isTimedMode('speed')).toBe(true);
    expect(isTimedMode('endless')).toBe(false);
  });

  it('increases combo multiplier every five consecutive answers and caps it', () => {
    expect(comboMultiplier(1)).toBe(1);
    expect(comboMultiplier(5)).toBe(1.5);
    expect(comboMultiplier(50)).toBe(4);
  });

  it('rewards sudden death and faster speed-rush answers', () => {
    expect(scoreAnswer(2, 'sudden', 1, 3000).points).toBe(4);
    expect(scoreAnswer(2, 'speed', 1, 1000).points).toBeGreaterThan(scoreAnswer(2, 'speed', 1, 7000).points);
    expect(scoreAnswer(5, 'classic', 1, 1000).points).toBeGreaterThan(scoreAnswer(1, 'classic', 1, 1000).points);
  });

  it('keeps timed runs at 120 seconds and clamps overdue deadlines to zero', () => {
    const deadline = 50_000 + GAME_DURATION_SECONDS * 1000;
    expect(GAME_DURATION_SECONDS).toBe(120);
    expect(remainingTimeMs(deadline, 50_000)).toBe(120_000);
    expect(remainingTimeMs(deadline, deadline + 250)).toBe(0);
    expect(formatRemainingTime(120_000)).toBe('2:00');
    expect(formatRemainingTime(119_999)).toBe('2:00');
    expect(formatRemainingTime(59_999)).toBe('1:00');
    expect(formatRemainingTime(0)).toBe('0:00');
  });
});
