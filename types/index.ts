// ─── Counter History ────────────────────────────────
export interface CounterHistory {
  timestamp: number;
  value: number;
  action: 'increment' | 'decrement' | 'reset';
}

// ─── Counter ────────────────────────────────────────
export interface Counter {
  id: string;
  name: string;
  value: number;
  initialValue: number;
  step: number;
  color: string;
  icon: string;
  createdAt: number;
  updatedAt: number;
  history: CounterHistory[];
  targetGoal?: number;
  streak: number;
  lastCompletedAt?: number;
  reminderTime?: { hour: number; minute: number };
  reminderEnabled?: boolean;
}

// ─── Theme ──────────────────────────────────────────
export interface ThemeColors {
  background: string;
  card: string;
  text: string;
  subtext: string;
  border: string;
}
