export type Lane = "technical" | "non_technical";
export type PillarType =
  | "course"
  | "drill"
  | "system_design"
  | "behavioral"
  | "project";
export type StageId = 1 | 2 | 3 | 4;
export type PresetId = "25_5" | "50_10" | "custom";
export type Confidence = "solid" | "needs_review";
export type DrillDifficulty = "Medium" | "Hard" | "Practical";
export type DrillLanguage = "Python" | "C++";
export type BehavioralSubType =
  | "STAR Story"
  | "Company Research"
  | "Outreach"
  | "Mock"
  | "Reading";

export interface ItemBase {
  id: string;
  pillarId: string;
  title: string;
  completed: boolean;
  loggedMinutes: number;
  createdAt: string;
  notes?: string;
}

export interface CourseItem extends ItemBase {
  type: "course";
  moduleNumber?: number;
  resourceUrl?: string;
}

export interface DrillItem extends ItemBase {
  type: "drill";
  language: DrillLanguage;
  difficulty: DrillDifficulty;
  pattern?: string;
  needsReview: boolean;
  sourceUrl?: string;
}

export interface SystemDesignItem extends ItemBase {
  type: "system_design";
  hasDiagram: boolean;
  mockCompleted: boolean;
  keyTradeoffs?: string;
}

export interface BehavioralItem extends ItemBase {
  type: "behavioral";
  subType: BehavioralSubType;
  prompt?: string;
  bulletOutline?: string;
}

export interface ProjectItem extends ItemBase {
  type: "project";
  milestoneOrder: number;
  acceptanceCriteria?: string;
  demoReady: boolean;
}

export type PillarItem =
  | CourseItem
  | DrillItem
  | SystemDesignItem
  | BehavioralItem
  | ProjectItem;

export interface Pillar {
  id: string;
  title: string;
  description?: string;
  lane: Lane;
  type: PillarType;
  stage: StageId;
  createdAt: string;
}

export interface PomodoroSession {
  id: string;
  pillarId: string;
  itemId: string;
  lane: Lane;
  preset: PresetId;
  plannedMinutes: number;
  actualMinutes: number;
  completedFull: boolean;
  confidence?: Confidence;
  startedAt: string;
  endedAt: string;
}

export interface Settings {
  deadlineEnabled: boolean;
  targetRole: string;
  targetDate: string;
  weeklyHourGoal: number;
  defaultPresetId: PresetId;
  customWorkMin: number;
  customBreakMin: number;
  fullscreenTimerOnStart: boolean;
}

export interface ActiveFocus {
  technicalPillarId: string | null;
  nonTechnicalPillarId: string | null;
}

export interface AppState {
  version: number;
  settings: Settings;
  activeFocus: ActiveFocus;
  pillars: Pillar[];
  items: PillarItem[];
  sessions: PomodoroSession[];
}

export type View = "focus" | "roadmap";

export type TimerStatus = "idle" | "running" | "paused" | "complete";
export type TimerPhase = "work" | "break";

export interface TimerState {
  status: TimerStatus;
  phase: TimerPhase;
  itemId: string | null;
  pillarId: string | null;
  presetId: PresetId;
  workMinutes: number;
  breakMinutes: number;
  accumulatedMs: number;
  segmentStartedAt: number | null;
  workStartedAt: string | null;
  lastSessionId: string | null;
}

export type ToastTone = "default" | "success" | "error";

export interface Toast {
  id: string;
  message: string;
  tone: ToastTone;
}

export interface PillarStats {
  total: number;
  done: number;
  percent: number;
  minutes: number;
}

export interface StageStats {
  total: number;
  done: number;
  percent: number;
  minutes: number;
}
