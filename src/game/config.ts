import { Gamepad2, RotateCcw, Shield, Zap, type LucideIcon } from 'lucide-react';
import type { Difficulty } from './questions';
import type { GameMode } from './scoring';

export const difficulties: { level: Difficulty; name: string; color: string; detail: string }[] = [
  { level: 1, name: 'Beginner', color: 'mint', detail: 'Tables & basics' },
  { level: 2, name: 'Intermediate', color: 'blue', detail: 'Bigger numbers' },
  { level: 3, name: 'Advanced', color: 'violet', detail: 'Fractions & powers' },
  { level: 4, name: 'Expert', color: 'orange', detail: 'Mental arithmetic' },
  { level: 5, name: 'Quant Mental Maths', color: 'lime', detail: 'Interview-grade' }
];

export const modes: { id: GameMode; name: string; detail: string; icon: LucideIcon }[] = [
  { id: 'classic', name: 'Classic', detail: 'Find your rhythm', icon: Gamepad2 },
  { id: 'sudden', name: 'Sudden Death', detail: 'One miss. It’s over.', icon: Shield },
  { id: 'speed', name: 'Speed Rush', detail: 'Go fast. Stack combos.', icon: Zap },
  { id: 'endless', name: 'Endless', detail: 'One life. No clock.', icon: RotateCcw }
];

export const modeNames: Record<GameMode, string> = {
  classic: 'Classic', sudden: 'Sudden Death', speed: 'Speed Rush', endless: 'Endless'
};
