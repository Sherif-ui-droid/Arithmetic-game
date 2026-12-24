let audioContext: AudioContext | undefined;

export function playTone(kind: 'correct' | 'incorrect' | 'finish'): void {
  try {
    audioContext ??= new AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(kind === 'correct' ? 720 : kind === 'incorrect' ? 180 : 320, now);
    if (kind === 'finish') oscillator.frequency.exponentialRampToValueAtTime(110, now + 0.3);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'finish' ? 0.32 : 0.12));
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + (kind === 'finish' ? 0.34 : 0.14));
  } catch (error) {
    console.warn('Audio feedback is unavailable.', error);
  }
}
