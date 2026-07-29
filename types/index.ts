// ─── Counter History ────────────────────────────────
export interface CounterHistory {
  timestamp: number;
  value: number;
  action: 'increment' | 'decrement' | 'reset' | 'auto_reset';
  note?: string;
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
  categoryId?: string;
  mode?: 'manual' | 'timer' | 'stopwatch';
  timerDuration?: number;
  backgroundType?: 'color' | 'gradient';
  gradientColors?: string[];
  
  // Phase 1 - Auto Reset
  autoResetInterval?: 'none' | 'daily' | 'weekly' | 'monthly';
  lastAutoResetAt?: number;

  // Phase 1 - Milestones
  milestones?: number[];
  completedMilestones?: number[];
  
  // Pomodoro Timer Enhancements
  breakDuration?: number;
  sessionsPerSet?: number;
  completedSessions?: number;
  isOnBreak?: boolean;

  // Notes & Tags
  tags?: string[];
  groupId?: string;

  // Lifetime click count (history 200 kayıtla sınırlı olduğundan kalıcı sayaç)
  totalIncrements?: number;
}

// ─── Theme ──────────────────────────────────────────
export interface ThemeColors {
  background: string;
  card: string;
  text: string;
  subtext: string;
  border: string;
}

// ─── Category ───────────────────────────────────────
export interface Category {
  id: string;
  nameKey: string;
  icon: string;
  color: string;
}

// ─── Counter Template ───────────────────────────────
export interface CounterTemplate {
  id: string;
  nameKey: string;
  icon: string;
  color: string;
  step: number;
  targetGoal?: number;
  categoryId: string;
  mode: 'manual' | 'timer' | 'stopwatch';
  timerDuration?: number;
}

// ─── Counter Group ──────────────────────────────────
export interface CounterGroup {
  id: string;
  name: string;
  icon: string;
  color: string;
  counterIds: string[];
  createdAt: number;
}

