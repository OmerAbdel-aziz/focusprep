import type {
  ActiveFocus,
  AppState,
  BehavioralSubType,
  BehavioralItem,
  Confidence,
  CourseItem,
  DrillDifficulty,
  DrillItem,
  DrillLanguage,
  Lane,
  Pillar,
  PillarItem,
  PillarType,
  PomodoroSession,
  PresetId,
  ProjectItem,
  Settings,
  StageId,
  SystemDesignItem,
  TimerState,
  View,
} from "../types";
import { defaultSettings, makeSeed } from "../data/seed";
import { parseDateOnly } from "./date";
import { clamp } from "./utils";

export const APP_STORAGE_KEY = "focusprep.state.v1";
export const TIMER_STORAGE_KEY = "focusprep.timer.v1";
export const VIEW_STORAGE_KEY = "focusprep.view.v1";

type UnknownRecord = Record<string, unknown>;

const LANES: Lane[] = ["technical", "non_technical"];
const PILLAR_TYPES: PillarType[] = [
  "course",
  "drill",
  "system_design",
  "behavioral",
  "project",
];
const PRESETS: PresetId[] = ["25_5", "50_10", "custom"];
const CONFIDENCES: Confidence[] = ["solid", "needs_review"];
const DIFFICULTIES: DrillDifficulty[] = ["Medium", "Hard", "Practical"];
const SUB_TYPES: BehavioralSubType[] = [
  "STAR Story",
  "Company Research",
  "Outreach",
  "Mock",
  "Reading",
];

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function includes<T extends string>(list: T[], value: unknown): value is T {
  return typeof value === "string" && (list as string[]).includes(value);
}

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function normalizeSettings(raw: unknown): Settings {
  const fallback = defaultSettings();
  if (!isRecord(raw)) return fallback;
  const date =
    typeof raw.targetDate === "string" &&
    (raw.targetDate === "" || parseDateOnly(raw.targetDate))
      ? raw.targetDate
      : fallback.targetDate;
  return {
    deadlineEnabled: asBoolean(raw.deadlineEnabled, fallback.deadlineEnabled),
    targetRole: asString(raw.targetRole, fallback.targetRole),
    targetDate: date,
    weeklyHourGoal: clamp(
      Math.round(asNumber(raw.weeklyHourGoal, fallback.weeklyHourGoal)),
      1,
      80,
    ),
    defaultPresetId: includes(PRESETS, raw.defaultPresetId)
      ? raw.defaultPresetId
      : fallback.defaultPresetId,
    customWorkMin: clamp(
      Math.round(asNumber(raw.customWorkMin, fallback.customWorkMin)),
      5,
      180,
    ),
    customBreakMin: clamp(
      Math.round(asNumber(raw.customBreakMin, fallback.customBreakMin)),
      1,
      60,
    ),
    fullscreenTimerOnStart: asBoolean(
      raw.fullscreenTimerOnStart,
      fallback.fullscreenTimerOnStart,
    ),
  };
}

function normalizePillar(raw: unknown, nowIso: string): Pillar | null {
  if (!isRecord(raw)) return null;
  const id = asString(raw.id).trim();
  const title = asString(raw.title).trim();
  if (!id || !title) return null;
  if (!includes(LANES, raw.lane)) return null;
  if (!includes(PILLAR_TYPES, raw.type)) return null;
  const stage = asNumber(raw.stage, 1);
  if (![1, 2, 3, 4].includes(stage)) return null;
  return {
    id,
    title,
    description: optionalString(raw.description),
    lane: raw.lane,
    type: raw.type,
    stage: stage as StageId,
    createdAt: asString(raw.createdAt, nowIso),
  };
}

function normalizeItem(
  raw: unknown,
  pillarIds: Set<string>,
  nowIso: string,
): PillarItem | null {
  if (!isRecord(raw)) return null;
  const id = asString(raw.id).trim();
  const pillarId = asString(raw.pillarId).trim();
  const title = asString(raw.title).trim();
  if (!id || !pillarId || !title) return null;
  if (!pillarIds.has(pillarId)) return null;
  if (!includes(PILLAR_TYPES, raw.type)) return null;

  const base = {
    id,
    pillarId,
    title,
    completed: asBoolean(raw.completed),
    loggedMinutes: Math.max(0, Math.round(asNumber(raw.loggedMinutes))),
    createdAt: asString(raw.createdAt, nowIso),
    notes: optionalString(raw.notes),
  };

  switch (raw.type) {
    case "course": {
      const item: CourseItem = {
        ...base,
        type: "course",
        moduleNumber:
          typeof raw.moduleNumber === "number" &&
          Number.isFinite(raw.moduleNumber)
            ? raw.moduleNumber
            : undefined,
        resourceUrl: optionalString(raw.resourceUrl),
      };
      return item;
    }
    case "drill": {
      const item: DrillItem = {
        ...base,
        type: "drill",
        language: includes<DrillLanguage>(["Python", "C++"], raw.language)
          ? raw.language
          : "Python",
        difficulty: includes(DIFFICULTIES, raw.difficulty)
          ? raw.difficulty
          : "Medium",
        pattern: optionalString(raw.pattern),
        needsReview: asBoolean(raw.needsReview),
        sourceUrl: optionalString(raw.sourceUrl),
      };
      return item;
    }
    case "system_design": {
      const item: SystemDesignItem = {
        ...base,
        type: "system_design",
        hasDiagram: asBoolean(raw.hasDiagram),
        mockCompleted: asBoolean(raw.mockCompleted),
        keyTradeoffs: optionalString(raw.keyTradeoffs),
      };
      return item;
    }
    case "behavioral": {
      const item: BehavioralItem = {
        ...base,
        type: "behavioral",
        subType: includes(SUB_TYPES, raw.subType)
          ? raw.subType
          : "STAR Story",
        prompt: optionalString(raw.prompt),
        bulletOutline: optionalString(raw.bulletOutline),
      };
      return item;
    }
    case "project": {
      const item: ProjectItem = {
        ...base,
        type: "project",
        milestoneOrder: Math.max(
          1,
          Math.round(asNumber(raw.milestoneOrder, 1)),
        ),
        acceptanceCriteria: optionalString(raw.acceptanceCriteria),
        demoReady: asBoolean(raw.demoReady),
      };
      return item;
    }
  }
}

function isIsoDate(value: string): boolean {
  return !Number.isNaN(new Date(value).getTime());
}

function normalizeSession(
  raw: unknown,
  pillarIds: Set<string>,
): PomodoroSession | null {
  if (!isRecord(raw)) return null;
  const id = asString(raw.id).trim();
  const pillarId = asString(raw.pillarId).trim();
  if (!id || !pillarId || !pillarIds.has(pillarId)) return null;
  if (!includes(LANES, raw.lane)) return null;
  const startedAt = asString(raw.startedAt);
  const endedAt = asString(raw.endedAt, startedAt);
  if (!isIsoDate(startedAt) || !isIsoDate(endedAt)) return null;
  return {
    id,
    pillarId,
    itemId: asString(raw.itemId),
    lane: raw.lane,
    preset: includes(PRESETS, raw.preset) ? raw.preset : "25_5",
    plannedMinutes: clamp(Math.round(asNumber(raw.plannedMinutes, 25)), 1, 600),
    actualMinutes: clamp(Math.round(asNumber(raw.actualMinutes, 1)), 1, 600),
    completedFull: asBoolean(raw.completedFull),
    confidence: includes(CONFIDENCES, raw.confidence)
      ? raw.confidence
      : undefined,
    startedAt,
    endedAt,
  };
}

export function parseImportedState(raw: string): AppState | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;
  if (
    !Array.isArray(data.pillars) ||
    !Array.isArray(data.items) ||
    !Array.isArray(data.sessions)
  ) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const pillars = uniqueById(
    data.pillars
      .map((pillar) => normalizePillar(pillar, nowIso))
      .filter((pillar): pillar is Pillar => pillar !== null),
  );
  if (pillars.length === 0) return null;
  const pillarIds = new Set(pillars.map((pillar) => pillar.id));
  const items = uniqueById(
    data.items
      .map((item) => normalizeItem(item, pillarIds, nowIso))
      .filter((item): item is PillarItem => item !== null),
  );
  const sessions = uniqueById(
    data.sessions
      .map((session) => normalizeSession(session, pillarIds))
      .filter((session): session is PomodoroSession => session !== null),
  );

  const focusRaw = isRecord(data.activeFocus) ? data.activeFocus : {};
  const techPillar = pillars.find(
    (pillar) => pillar.id === focusRaw.technicalPillarId,
  );
  const nonTechPillar = pillars.find(
    (pillar) => pillar.id === focusRaw.nonTechnicalPillarId,
  );
  const activeFocus: ActiveFocus = {
    technicalPillarId:
      techPillar && techPillar.lane === "technical" ? techPillar.id : null,
    nonTechnicalPillarId:
      nonTechPillar && nonTechPillar.lane === "non_technical"
        ? nonTechPillar.id
        : null,
  };

  return {
    version: 1,
    settings: normalizeSettings(data.settings),
    activeFocus,
    pillars,
    items,
    sessions,
  };
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(APP_STORAGE_KEY);
    if (raw) {
      const parsed = parseImportedState(raw);
      if (parsed) return parsed;
    }
  } catch {
    // Storage can be unavailable in private windows; the app still works in memory.
  }
  return makeSeed();
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota and privacy errors.
  }
}

export function loadTimerRaw(): unknown {
  try {
    const raw = window.localStorage.getItem(TIMER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveTimer(timer: TimerState): void {
  try {
    window.localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
  } catch {
    // Ignore.
  }
}

export function loadView(): View {
  try {
    const value = window.localStorage.getItem(VIEW_STORAGE_KEY);
    return value === "roadmap" ? "roadmap" : "focus";
  } catch {
    return "focus";
  }
}

export function saveView(view: View): void {
  try {
    window.localStorage.setItem(VIEW_STORAGE_KEY, view);
  } catch {
    // Ignore.
  }
}

export function serializeState(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function storageSizeLabel(state: AppState): string {
  const bytes = new Blob([JSON.stringify(state)]).size;
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}
