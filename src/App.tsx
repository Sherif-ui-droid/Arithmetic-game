import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowLeft, ArrowRight, BarChart3, Check,
  Crown, Gamepad2, Medal, RotateCcw, Shield,
  Trophy, Volume2, VolumeX, X, Zap
} from 'lucide-react';
import { Analytics } from '@vercel/analytics/react';
import HomeScreen from './components/HomeScreen';
import GameScreen from './components/GameScreen';
import { difficulties, modes } from './game/config';
import { generateQuestion, isCorrectAnswer, type Difficulty, type Question } from './game/questions';
import { endsRunOnIncorrect, GAME_DURATION_SECONDS, isTimedMode, remainingTimeMs, scoreAnswer, type GameMode } from './game/scoring';
import {
  emptyStats, getPersonalBest, mergeStats, readSettings, readStats, recordGame, saveSettings, writeStats,
  type PlayerSettings, type PlayerStats
} from './game/storage';
import { playTone } from './game/sound';
import { supabase, type LeaderboardEntry } from './services/supabase';

type Screen = 'home' | 'game' | 'over' | 'stats' | 'leaderboard';
type EndReason = 'time' | 'miss';

interface RunState {
  difficulty: Difficulty;
  mode: GameMode;
  question: Question;
  score: number;
  streak: number;
  longestStreak: number;
  correct: number;
  bonusPoints: number;
  questionStartedAt: number;
  deadline: number | null;
  active: boolean;
}

interface FinishedRun extends RunState {
  reason: EndReason;
  isRecord: boolean;
  highScore: number;
}

function isPlayerSettings(value: unknown): value is PlayerSettings {
  if (typeof value !== 'object' || value === null) return false;
  const settings = value as Record<string, unknown>;
  return typeof settings.soundEnabled === 'boolean' &&
    [1, 2, 3, 4, 5].includes(settings.difficulty as number) &&
    ['classic', 'sudden', 'speed', 'endless'].includes(settings.mode as string);
}

function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [loaded] = useState(() => {
    let stats = emptyStats();
    let settings = { soundEnabled: true, difficulty: 1 as Difficulty, mode: 'classic' as GameMode };
    let issue = '';
    try {
      stats = readStats();
    } catch (error) {
      issue = error instanceof Error ? error.message : 'Saved game records could not be loaded.';
    }
    try {
      settings = readSettings();
    } catch (error) {
      issue = [issue, error instanceof Error ? error.message : 'Saved preferences could not be loaded.'].filter(Boolean).join(' ');
    }
    return { stats, settings, issue };
  });
  const [difficulty, setDifficulty] = useState<Difficulty>(loaded.settings.difficulty);
  const [mode, setMode] = useState<GameMode>(loaded.settings.mode);
  const [stats, setStats] = useState<PlayerStats>(loaded.stats);
  const statsRef = useRef(stats);
  const [soundEnabled, setSoundEnabled] = useState(loaded.settings.soundEnabled);
  const [saveIssue, setSaveIssue] = useState(loaded.issue);
  const [run, setRun] = useState<RunState | null>(null);
  const runRef = useRef<RunState | null>(null);
  const [finished, setFinished] = useState<FinishedRun | null>(null);
  const [remainingMs, setRemainingMs] = useState(GAME_DURATION_SECONDS * 1000);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | ''>('');
  const [notice, setNotice] = useState('');
  const submitLock = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const deadlineRef = useRef<number | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<'all' | 'week'>('all');
  const [leaderboardDifficulty, setLeaderboardDifficulty] = useState<Difficulty>(1);
  const [leaderboardMode, setLeaderboardMode] = useState<GameMode>('classic');
  const [loadingBoard, setLoadingBoard] = useState(false);

  const updateStats = useCallback((next: PlayerStats) => {
    statsRef.current = next;
    setStats(next);
  }, []);

  const syncRun = useCallback((next: RunState) => {
    runRef.current = next;
    setRun(next);
  }, []);

  const finishRun = useCallback((reason: EndReason) => {
    const current = runRef.current;
    if (!current?.active) return;
    const stopped = { ...current, active: false };
    runRef.current = stopped;
    setRun(stopped);
    deadlineRef.current = null;
    setFeedback('');
    if (soundEnabled) playTone('finish');
    let isRecord = false;
    const oldBest = getPersonalBest(statsRef.current, stopped.difficulty, stopped.mode);
    try {
      const saved = recordGame(statsRef.current, {
        difficulty: stopped.difficulty, mode: stopped.mode, score: stopped.score,
        correct: stopped.correct, longestStreak: stopped.longestStreak
      });
      updateStats(saved.stats);
      isRecord = saved.isRecord;
    } catch (error) {
      setSaveIssue(error instanceof Error ? error.message : 'Your game finished, but records could not be saved.');
    }
    setFinished({ ...stopped, reason, isRecord, highScore: Math.max(oldBest, stopped.score) });
    setScreen('over');
  }, [soundEnabled, updateStats]);

  const startGame = useCallback(() => {
    submitLock.current = false;
    const question = generateQuestion(difficulty);
    const now = Date.now();
    const next: RunState = {
      difficulty, mode, question, score: 0, streak: 0,
      longestStreak: 0, correct: 0, bonusPoints: 0, questionStartedAt: now,
      deadline: isTimedMode(mode) ? now + GAME_DURATION_SECONDS * 1000 : null, active: true
    };
    deadlineRef.current = next.deadline;
    syncRun(next);
    setFinished(null);
    setRemainingMs(GAME_DURATION_SECONDS * 1000);
    setAnswer('');
    setFeedback('');
    setNotice('');
    setScreen('game');
    window.setTimeout(() => inputRef.current?.focus(), 60);
  }, [difficulty, mode, syncRun]);

  const abortRun = () => {
    const current = runRef.current;
    if (current) runRef.current = { ...current, active: false };
    submitLock.current = false;
    deadlineRef.current = null;
    setRun(null);
    setScreen('home');
  };

  useEffect(() => {
    try {
      saveSettings({ soundEnabled, difficulty, mode });
    } catch (error) {
      setSaveIssue(error instanceof Error ? error.message : 'Preferences could not be saved.');
    }
  }, [soundEnabled, difficulty, mode]);

  useEffect(() => {
    if (!supabase || !userId || !cloudReady) return;
    const client = supabase;
    void (async () => {
      try {
        const { error } = await client.from('player_data').upsert({
          user_id: userId,
          stats,
          settings: { soundEnabled, difficulty, mode }
        }, { onConflict: 'user_id' });
        if (error) setAuthMessage(`Cloud sync unavailable: ${error.message}`);
      } catch (error) {
        setAuthMessage(error instanceof Error ? `Cloud sync unavailable: ${error.message}` : 'Cloud sync unavailable. Local play is unaffected.');
      }
    })();
  }, [userId, cloudReady, stats, soundEnabled, difficulty, mode]);

  useEffect(() => {
    if (screen !== 'game' || !run?.active || !isTimedMode(run.mode)) return;
    const tick = () => {
      const deadline = deadlineRef.current;
      if (deadline === null) return;
      const next = remainingTimeMs(deadline, Date.now());
      setRemainingMs(next);
      if (next === 0) finishRun('time');
    };
    tick();
    const interval = window.setInterval(tick, 100);
    return () => window.clearInterval(interval);
  }, [screen, run?.active, run?.mode, finishRun]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setAuthMessage(error.message);
      setUserEmail(data.session?.user.email ?? null);
      setUserId(data.session?.user.id ?? null);
      setCloudReady(!data.session);
    }).catch((error: unknown) => {
      setAuthMessage(error instanceof Error ? error.message : 'Could not connect to the account service.');
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? null);
      setUserId(session?.user.id ?? null);
      setCloudReady(!session);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) {
      setCloudReady(true);
      return;
    }
    const client = supabase;
    let active = true;
    setCloudReady(false);
    const loadCloudData = async () => {
      try {
        const { data, error } = await client.from('player_data')
          .select('stats,settings')
          .eq('user_id', userId)
          .maybeSingle();
        if (error) throw error;
        if (!active) return;
        if (data) {
          const merged = mergeStats(statsRef.current, data.stats);
          writeStats(merged);
          updateStats(merged);
          const settings: unknown = data.settings;
          if (isPlayerSettings(settings)) {
            setSoundEnabled(settings.soundEnabled);
            setDifficulty(settings.difficulty);
            setMode(settings.mode);
          } else {
            setAuthMessage('Cloud preferences were invalid; keeping this device’s settings.');
          }
        }
        setCloudReady(true);
      } catch (error) {
        if (active) setAuthMessage(error instanceof Error ? `Cloud sync unavailable: ${error.message}` : 'Cloud sync unavailable. Local play is unaffected.');
      }
    };
    void loadCloudData();
    return () => { active = false; };
  }, [userId, updateStats]);

  const submitAnswer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const current = runRef.current;
    if (!current?.active || submitLock.current) return;
    submitLock.current = true;
    window.setTimeout(() => { submitLock.current = false; }, 200);
    const now = Date.now();
    if (current.deadline !== null && now >= current.deadline) {
      setRemainingMs(0);
      finishRun('time');
      return;
    }
    if (!isCorrectAnswer(current.question, answer)) {
      if (soundEnabled) playTone('incorrect');
      setFeedback('wrong');
      setNotice('Not quite. Take another shot.');
      if (endsRunOnIncorrect(current.mode)) finishRun('miss');
      else window.setTimeout(() => setFeedback(''), 420);
      return;
    }
    const nextStreak = current.streak + 1;
    const award = scoreAnswer(current.difficulty, current.mode, nextStreak, now - current.questionStartedAt);
    const next: RunState = {
      ...current,
      question: generateQuestion(current.difficulty),
      score: current.score + award.points,
      streak: nextStreak,
      longestStreak: Math.max(current.longestStreak, nextStreak),
      correct: current.correct + 1,
      bonusPoints: current.bonusPoints + award.bonus,
      questionStartedAt: now
    };
    if (soundEnabled) playTone('correct');
    syncRun(next);
    setAnswer('');
    setFeedback('correct');
    setNotice(`+${award.points} points${award.bonus > 0 ? ` · ${award.multiplier.toFixed(1)}× combo` : ''}`);
    window.setTimeout(() => inputRef.current?.focus(), 30);
    window.setTimeout(() => setFeedback(''), 420);
  };

  useEffect(() => {
    if (!supabase || !userEmail || !finished || finished.correct === 0) return;
    const client = supabase;
    void (async () => {
      try {
        const { error } = await client.rpc('submit_score', {
          p_difficulty: finished.difficulty,
          p_mode: finished.mode,
          p_score: finished.score,
          p_correct_answers: finished.correct,
          p_max_streak: finished.longestStreak
        });
        if (error) setSaveIssue(`Cloud score could not be submitted: ${error.message}`);
      } catch (error) {
        setSaveIssue(error instanceof Error ? `Cloud score could not be submitted: ${error.message}` : 'Cloud score could not be submitted.');
      }
    })();
  }, [finished, userEmail]);

  const loadLeaderboard = useCallback(async () => {
    if (!supabase) return;
    setLoadingBoard(true);
    try {
      const { data, error } = await supabase.rpc('get_leaderboard', {
        p_difficulty: leaderboardDifficulty,
        p_mode: leaderboardMode,
        p_since: leaderboardPeriod === 'week' ? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() : null
      });
      if (error) setAuthMessage(`Leaderboard unavailable: ${error.message}`);
      else setLeaderboard((data ?? []) as LeaderboardEntry[]);
    } catch (error) {
      setAuthMessage(error instanceof Error ? `Leaderboard unavailable: ${error.message}` : 'Leaderboard unavailable. Check your connection.');
    } finally {
      setLoadingBoard(false);
    }
  }, [leaderboardDifficulty, leaderboardMode, leaderboardPeriod]);

  useEffect(() => {
    if (screen === 'leaderboard') void loadLeaderboard();
  }, [screen, loadLeaderboard]);

  const toggleSound = () => {
    setSoundEnabled(!soundEnabled);
  };

  const authenticate = async (createAccount: boolean) => {
    if (!supabase) return;
    setAuthMessage('');
    try {
      const response = createAccount
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
      setAuthMessage(response.error?.message ?? (createAccount ? 'Check your email to confirm your account.' : 'Signed in successfully.'));
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : 'Account service is unavailable. Check your connection.');
    }
  };

  const signOut = async () => {
    if (!supabase) return;
    try {
      const { error } = await supabase.auth.signOut();
      setAuthMessage(error?.message ?? 'Signed out.');
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : 'Could not sign out. Check your connection.');
    }
  };

  const selectedBest = getPersonalBest(stats, difficulty, mode);
  const pageTitle = screen === 'stats' ? 'Your records' : screen === 'leaderboard' ? 'The leaderboard' : '';

  return (
    <div className="app-shell">
      <Analytics />
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <button className="brand" onClick={() => screen === 'game' ? abortRun() : setScreen('home')} aria-label="Arithmetic Rush home">
          <span className="brand-mark"><span>+</span><span>−</span><span>×</span><span>÷</span></span>
          <span className="brand-copy">ARITHMETIC<span>RUSH</span></span>
        </button>
        <div className="topbar-right">
          <span className="status-pill"><span className="status-dot" /> {userEmail ? 'CLOUD PLAYER' : 'LOCAL PLAYER'}</span>
          <button className="icon-button" onClick={toggleSound} aria-label={soundEnabled ? 'Mute sounds' : 'Enable sounds'} title={soundEnabled ? 'Mute sounds' : 'Enable sounds'}>
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          {screen !== 'home' && screen !== 'game' && (
            <button className="icon-button" onClick={() => setScreen('home')} aria-label="Return to main menu"><X size={18} /></button>
          )}
        </div>
      </header>

      {saveIssue && (
        <div className="notice-banner"><span>{saveIssue}</span><button onClick={() => setSaveIssue('')} aria-label="Dismiss"><X size={15} /></button></div>
      )}

      {screen === 'home' && (
        <HomeScreen
          difficulty={difficulty}
          mode={mode}
          selectedBest={selectedBest}
          totalCorrect={stats.totalCorrect}
          onDifficulty={setDifficulty}
          onMode={setMode}
          onStart={startGame}
          onStats={() => setScreen('stats')}
          onLeaderboard={() => setScreen('leaderboard')}
        />
      )}

      {screen === 'game' && run && (
        <GameScreen
          run={run}
          remainingMs={remainingMs}
          personalBest={getPersonalBest(stats, run.difficulty, run.mode)}
          answer={answer}
          feedback={feedback}
          notice={notice}
          inputRef={inputRef}
          onAnswerChange={setAnswer}
          onSubmit={submitAnswer}
          onQuit={abortRun}
        />
      )}

      {screen === 'over' && finished && (
        <main className="result-page page-in">
          <div className="result-kicker"><span className="result-kicker-line" /> RUN COMPLETE <span className="result-kicker-line" /></div>
          {finished.isRecord && <div className="record-banner"><Trophy size={15} /> NEW PERSONAL RECORD</div>}
          <h1>{finished.reason === 'miss' ? 'So close.' : finished.reason === 'time' ? 'Time’s up.' : 'Run ended.'}</h1>
          <p className="result-subtitle">{finished.reason === 'miss' ? 'One slip ended the run. Reset, refocus, and go again.' : 'Every second counts. Ready to beat your best?'}</p>
          <section className="result-score-card">
            <span className="result-score-label">FINAL SCORE</span>
            <strong>{finished.score.toLocaleString()}</strong>
            <span className="result-score-unit">POINTS</span>
            <div className="result-record"><Crown size={15} /><span>BEST FOR THIS MODE</span><b>{finished.highScore.toLocaleString()}</b></div>
          </section>
          <div className="result-stats">
            <div><span>CORRECT ANSWERS</span><b>{finished.correct}</b></div>
            <div><span>LONGEST STREAK</span><b><Zap size={15} /> {finished.longestStreak}</b></div>
            <div><span>MULTIPLIER BONUS</span><b>+{finished.bonusPoints}</b></div>
          </div>
          <div className="result-actions"><button className="primary-button" onClick={startGame}><RotateCcw size={17} /> Play again</button><button className="secondary-button" onClick={() => setScreen('home')}>Main menu <ArrowRight size={17} /></button></div>
          <button className="result-stats-link" onClick={() => setScreen('stats')}>See all records <BarChart3 size={15} /></button>
        </main>
      )}

      {screen === 'stats' && (
        <main className="records-page page-in">
          <PageHeading title={pageTitle} eyebrow="BUILT ONE ANSWER AT A TIME" onBack={() => setScreen('home')} />
          <section className="record-overview">
            <MetricCard icon={<Gamepad2 size={19} />} value={stats.gamesPlayed.toLocaleString()} label="GAMES PLAYED" />
            <MetricCard icon={<Check size={19} />} value={stats.totalCorrect.toLocaleString()} label="CORRECT ANSWERS" />
            <MetricCard icon={<Zap size={19} />} value={stats.longestStreak.toLocaleString()} label="LONGEST STREAK" />
            <MetricCard icon={<Trophy size={19} />} value={stats.bestScore.toLocaleString()} label="BEST GAME SCORE" />
          </section>
          <section className="panel table-panel">
            <div className="section-heading"><div><span className="step-index"><Medal size={15} /></span><h2>Personal bests</h2></div><span className="quiet-label">SAVED ON THIS DEVICE</span></div>
            <div className="record-table">
              <div className="record-row record-header"><span>DIFFICULTY</span>{modes.map((item) => <span key={item.id}>{item.name.toUpperCase()}</span>)}</div>
              {difficulties.map((item) => (
                <div className="record-row" key={item.level}>
                  <span><i className={`record-dot ${item.color}`} />{item.name}</span>
                  {modes.map((gameMode) => <b key={gameMode.id}>{(stats.highscores[`d${item.level}:${gameMode.id}`] ?? 0).toLocaleString()}</b>)}
                </div>
              ))}
            </div>
          </section>
          <div className="records-footer"><span>Records stay on this device until you clear your browser data.</span><button onClick={() => setScreen('leaderboard')}>View global leaderboard <ArrowRight size={15} /></button></div>
        </main>
      )}

      {screen === 'leaderboard' && (
        <main className="records-page page-in">
          <PageHeading title={pageTitle} eyebrow="THE ARENA NEVER SLEEPS" onBack={() => setScreen('home')} />
          <section className="board-controls panel">
            <label>DIFFICULTY<select value={leaderboardDifficulty} onChange={(event) => setLeaderboardDifficulty(Number(event.target.value) as Difficulty)}>{difficulties.map((item) => <option key={item.level} value={item.level}>{item.name}</option>)}</select></label>
            <label>GAME MODE<select value={leaderboardMode} onChange={(event) => setLeaderboardMode(event.target.value as GameMode)}>{modes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <div className="period-switch"><button className={leaderboardPeriod === 'all' ? 'active' : ''} onClick={() => setLeaderboardPeriod('all')}>ALL TIME</button><button className={leaderboardPeriod === 'week' ? 'active' : ''} onClick={() => setLeaderboardPeriod('week')}>THIS WEEK</button></div>
          </section>
          {!supabase ? (
            <section className="cloud-empty panel"><span className="cloud-empty-icon"><Trophy size={23} /></span><h2>Your next rival is out there.</h2><p>Connect a Supabase project to turn on global rankings. Your personal bests already work offline.</p><span className="config-note">ADD VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY</span></section>
          ) : (
            <>
              <section className="panel board-table">
                <div className="board-table-header"><span>RANK</span><span>PLAYER</span><span>SCORE</span><span>STREAK</span></div>
                {loadingBoard ? <p className="board-placeholder">Loading scores…</p> : leaderboard.length === 0 ? <p className="board-placeholder">No scores yet. Take the first spot.</p> : leaderboard.map((entry, index) => (
                  <div className="board-table-row" key={`${entry.display_name}-${entry.created_at}-${index}`}>
                    <span className={`rank rank-${index + 1}`}>{String(index + 1).padStart(2, '0')}</span><span>{entry.display_name}</span><b>{entry.score.toLocaleString()}</b><span>{entry.max_streak}×</span>
                  </div>
                ))}
              </section>
              <section className="panel auth-panel">
                <div className="section-heading"><div><span className="step-index"><Shield size={15} /></span><h2>{userEmail ? 'Cloud account' : 'Join the leaderboard'}</h2></div>{userEmail && <button className="text-button" onClick={signOut}>Sign out</button>}</div>
                {userEmail ? <p className="signed-in-note">Signed in as <b>{userEmail}</b>. Personal records and preferences sync; completed games are submitted to the leaderboard.</p> : (
                  <form className="auth-form" onSubmit={(event) => { event.preventDefault(); void authenticate(false); }}>
                    <input type="email" placeholder="Email address" value={email} onChange={(event) => setEmail(event.target.value)} required />
                    <input type="password" placeholder="Password (8+ characters)" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
                    <button type="submit" className="secondary-button">Sign in</button>
                    <button type="button" className="text-button" onClick={(event) => {
                      const form = event.currentTarget.form;
                      if (form?.reportValidity()) void authenticate(true);
                    }}>Create account</button>
                  </form>
                )}
                {authMessage && <p className="auth-message">{authMessage}</p>}
                <p className="security-note">Leaderboard rankings use bounded score submissions and account ownership. See backend notes before enabling public competition.</p>
              </section>
            </>
          )}
        </main>
      )}
    </div>
  );
}

function PageHeading({ title, eyebrow, onBack }: { title: string; eyebrow: string; onBack: () => void }) {
  return <div className="page-heading"><button className="back-button" onClick={onBack}><ArrowLeft size={16} /> MAIN MENU</button><div className="eyebrow"><span className="eyebrow-line" />{eyebrow}</div><h1>{title}</h1></div>;
}

function MetricCard({ icon, value, label }: { icon: ReactNode; value: string; label: string }) {
  return <div className="metric-card"><span className="metric-card-icon">{icon}</span><b>{value}</b><small>{label}</small></div>;
}

export default App;
