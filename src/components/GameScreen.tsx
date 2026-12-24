import { ArrowLeft, ArrowRight, Check, Clock3, X, Zap } from 'lucide-react';
import type { FormEvent, RefObject } from 'react';
import { difficulties, modeNames } from '../game/config';
import type { Question, Difficulty } from '../game/questions';
import { comboMultiplier, formatRemainingTime, GAME_DURATION_SECONDS, isTimedMode, type GameMode } from '../game/scoring';

interface RunDisplay {
  difficulty: Difficulty;
  mode: GameMode;
  question: Question;
  score: number;
  streak: number;
  correct: number;
}

interface GameScreenProps {
  run: RunDisplay;
  remainingMs: number;
  personalBest: number;
  answer: string;
  feedback: 'correct' | 'wrong' | '';
  notice: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onAnswerChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onQuit: () => void;
}

export default function GameScreen({
  run, remainingMs, personalBest, answer, feedback, notice, inputRef,
  onAnswerChange, onSubmit, onQuit
}: GameScreenProps) {
  return (
    <main className="game-page page-in">
      <div className="game-topline">
        <button className="back-button" onClick={onQuit}><ArrowLeft size={16} /> Quit run</button>
        <div className="game-badges"><span className={`difficulty-badge ${difficulties[run.difficulty - 1].color}`}>LVL {run.difficulty} · {difficulties[run.difficulty - 1].name}</span><span className="mode-badge">{modeNames[run.mode]}</span></div>
        <span className="run-number">RUN IN PROGRESS <i className="live-dot" /></span>
      </div>
      {isTimedMode(run.mode) && (
        <div className="timer-wrap">
          <div className={`timer-bar ${remainingMs < 20000 ? 'urgent' : ''}`}><span style={{ width: `${Math.max(0, (remainingMs / (GAME_DURATION_SECONDS * 1000)) * 100)}%` }} /></div>
          <div className={`timer-readout ${remainingMs < 20000 ? 'urgent-text' : ''}`}><Clock3 size={17} /><strong>{formatRemainingTime(remainingMs)}</strong><span>TIME LEFT</span></div>
        </div>
      )}
      <div className="game-metrics">
        <div><span>YOUR SCORE</span><b className="score-value">{run.score.toLocaleString()}</b></div>
        <div className="metric-center"><span>CURRENT STREAK</span><b className="streak-value"><Zap size={19} /> {run.streak}</b></div>
        <div className="metric-right"><span>PERSONAL BEST</span><b>{personalBest.toLocaleString()} <small>PTS</small></b></div>
      </div>
      <section className={`question-card ${feedback === 'correct' ? 'answer-correct' : ''} ${feedback === 'wrong' ? 'answer-wrong' : ''}`}>
        <div className="question-count"><span>QUESTION</span><i>#{run.correct + 1}</i><span className="question-divider" /><span>{run.correct > 0 ? `${run.correct} SOLVED` : 'FIRST ONE'}</span></div>
        <div className="question-prompt" key={run.correct}>{run.question.prompt}</div>
        <p className="question-hint">{run.question.hint}</p>
        <form onSubmit={onSubmit} className="answer-form">
          <label className="sr-only" htmlFor="answer">Your answer</label>
          <input ref={inputRef} id="answer" autoComplete="off" autoCapitalize="off" inputMode="decimal" type="text" value={answer} onChange={(event) => onAnswerChange(event.target.value)} placeholder="Your answer" aria-describedby="answer-status" />
          <button type="submit" className="submit-button" disabled={!answer.trim()} aria-label="Submit answer"><ArrowRight size={21} /></button>
        </form>
        <div id="answer-status" className={`answer-status ${feedback || notice ? 'visible' : ''} ${feedback === 'wrong' ? 'wrong' : ''}`}>
          {feedback === 'correct' ? <Check size={14} /> : feedback === 'wrong' ? <X size={14} /> : <span className="status-spacer" />}
          {notice || 'Press enter to lock in your answer'}
        </div>
        <div className="question-footer"><span><kbd>ENTER</kbd> SUBMIT ANSWER</span><span>{run.mode === 'sudden' ? 'ONE MISTAKE ENDS THE RUN' : run.mode === 'endless' ? 'ONE LIFE · NO CLOCK' : 'UNLIMITED ATTEMPTS'}</span></div>
      </section>
      <div className="combo-row">
        <div className={`combo-chip ${run.streak >= 3 ? 'combo-hot' : ''}`}><Zap size={17} /><span><b>{comboMultiplier(run.streak).toFixed(1)}×</b> COMBO</span></div>
        <div className="combo-progress">{Array.from({ length: 5 }, (_, i) => <span key={i} className={run.streak % 5 > i || (run.streak > 0 && run.streak % 5 === 0) ? 'filled' : ''} />)}</div>
        <span className="combo-note">{run.mode === 'speed' ? 'FASTER ANSWERS EARN MORE' : `NEXT MULTIPLIER AT ${Math.floor(run.streak / 5) * 5 + 5}`}</span>
      </div>
    </main>
  );
}
