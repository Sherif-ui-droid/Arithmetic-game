import { ArrowRight, BarChart3, Check, Clock3, Crown, Sparkles, Trophy, Zap } from 'lucide-react';
import { difficulties, modeNames, modes } from '../game/config';
import type { Difficulty } from '../game/questions';
import type { GameMode } from '../game/scoring';

interface HomeScreenProps {
  difficulty: Difficulty;
  mode: GameMode;
  selectedBest: number;
  totalCorrect: number;
  onDifficulty: (difficulty: Difficulty) => void;
  onMode: (mode: GameMode) => void;
  onStart: () => void;
  onStats: () => void;
  onLeaderboard: () => void;
}

export default function HomeScreen({
  difficulty, mode, selectedBest, totalCorrect, onDifficulty, onMode, onStart, onStats, onLeaderboard
}: HomeScreenProps) {
  return (
    <main className="home-layout page-in">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> THE MENTAL MATH ARENA</div>
          <h1>Think fast.<br /><span>Stay sharp.</span></h1>
          <p>120 seconds. A streak on the line.<br className="desktop-break" /> How far can your mind go?</p>
          <div className="hero-actions">
            <button className="primary-button" onClick={onStart}>Start your run <ArrowRight size={18} /></button>
            <span className="keyboard-hint"><kbd>ENTER</kbd> to submit</span>
          </div>
          <div className="hero-meta">
            <div><span className="meta-icon"><Clock3 size={16} /></span><span><b>120 SEC</b><small>to make it count</small></span></div>
            <div><span className="meta-icon"><Zap size={16} /></span><span><b>5 LEVELS</b><small>from warm-up to quant</small></span></div>
            <div><span className="meta-icon"><Trophy size={16} /></span><span><b>{totalCorrect.toLocaleString()}</b><small>correct answers</small></span></div>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-a" /><div className="orbit orbit-b" />
          <div className="hero-equation">
            <span className="equation-label">TODAY'S CHALLENGE</span>
            <div className="equation-number">48<span>×</span>125</div>
            <div className="equation-foot"><span>QUANT MENTAL MATHS</span><span className="equation-spark"><Sparkles size={15} /></span></div>
          </div>
          <span className="float-symbol symbol-a">÷</span><span className="float-symbol symbol-b">%</span>
          <div className="hero-score"><span className="live-dot" /> YOUR NEXT PB IS ONE RUN AWAY</div>
        </div>
      </section>

      <section className="setup-grid">
        <div className="panel level-panel">
          <div className="section-heading">
            <div><span className="step-index">01</span><h2>Choose your level</h2></div>
            <span className="quiet-label">PICK YOUR PACE</span>
          </div>
          <div className="difficulty-list">
            {difficulties.map((item) => (
              <button key={item.level} className={`difficulty-option ${item.color} ${difficulty === item.level ? 'selected' : ''}`} onClick={() => onDifficulty(item.level)}>
                <span className="level-number">{String(item.level).padStart(2, '0')}</span>
                <span className="level-info"><b>{item.name}</b><small>{item.detail}</small></span>
                {item.level === 5 && <span className="quant-tag">QUANT</span>}
                <span className="radio-indicator">{difficulty === item.level && <Check size={12} />}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="panel mode-panel">
          <div className="section-heading">
            <div><span className="step-index">02</span><h2>Pick your mode</h2></div>
            <button className="text-button" onClick={onStats}>Your stats <BarChart3 size={15} /></button>
          </div>
          <div className="mode-grid">
            {modes.map(({ id, name, detail, icon: Icon }) => (
              <button key={id} className={`mode-option ${mode === id ? 'selected' : ''}`} onClick={() => onMode(id)}>
                <span className="mode-icon"><Icon size={17} /></span>
                <span className="mode-copy"><b>{name}</b><small>{detail}</small></span>
                {mode === id && <span className="mode-check"><Check size={12} /></span>}
              </button>
            ))}
          </div>
          <div className="best-strip">
            <span className="best-icon"><Crown size={17} /></span>
            <span><small>PERSONAL BEST · {difficulties[difficulty - 1].name.toUpperCase()} / {modeNames[mode].toUpperCase()}</small><b>{selectedBest.toLocaleString()} <em>PTS</em></b></span>
            <button className="strip-link" onClick={onLeaderboard} aria-label="Open leaderboard"><ArrowRight size={17} /></button>
          </div>
          <button className="start-wide" onClick={onStart}>Start {modeNames[mode]} <ArrowRight size={17} /></button>
        </div>
      </section>
      <footer className="footer-line"><span>MADE FOR QUICK MINDS.</span><button onClick={onLeaderboard}>GLOBAL LEADERBOARD <ArrowRight size={13} /></button><span>AR · 001</span></footer>
    </main>
  );
}
