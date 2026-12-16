import type {
  AppState,
  BehavioralSubType,
  DrillDifficulty,
  DrillLanguage,
  Lane,
  Pillar,
  PillarItem,
  PillarStats,
  PillarType,
  PresetId,
  StageId,
  StageStats,
} from "../types";
import {
  daysUntil,
  endOfWeek,
  isToday,
  startOfWeek,
} from "./date";
import {
  formatGoal,
  formatHourShort,
  formatHoursValue,
  formatMinutes,
  pluralize,
} from "./format";
import { safePercent, uid } from "./utils";

export const STAGES: Array<{
  id: StageId;
  name: string;
  blurb: string;
}> = [
  { id: 1, name: "Foundations", blurb: "The ground truth under every answer." },
  { id: 2, name: "Core drills", blurb: "Timed reps, then honest review." },
  {
    id: 3,
    name: "Architecture & soft skills",
    blurb: "The rounds that decide offers.",
  },
  { id: 4, name: "Capstone", blurb: "One artifact you can demo live." },
];

export const PRESETS: Array<{
  id: PresetId;
  label: string;
  work: number;
  breakMin: number;
  name: string;
}> = [
  { id: "25_5", label: "25/5", work: 25, breakMin: 5, name: "Standard" },
  { id: "50_10", label: "50/10", work: 50, breakMin: 10, name: "Deep work" },
  { id: "custom", label: "Custom", work: 40, breakMin: 8, name: "Custom" },
];

export const TECHNICAL_TYPES: PillarType[] = [
  "course",
  "drill",
  "system_design",
  "project",
];
export const NON_TECHNICAL_TYPES: PillarType[] = ["behavioral"];

export function typeOptionsForLane(lane: Lane): Array<{
  value: PillarType;
  label: string;
}> {
  return (lane === "technical" ? TECHNICAL_TYPES : NON_TECHNICAL_TYPES).map(
    (value) => ({ value, label: pillarTypeLabel(value) }),
  );
}

export function defaultTypeForLane(lane: Lane): PillarType {
  return lane === "technical" ? "course" : "behavioral";
}

export function laneForType(type: PillarType): Lane {
  return type === "behavioral" ? "non_technical" : "technical";
}

export function laneLabel(lane: Lane): string {
  return lane === "technical" ? "Technical" : "Non-technical";
}

export function pillarTypeLabel(type: PillarType): string {
  switch (type) {
    case "course":
      return "Course";
    case "drill":
      return "Drill";
    case "system_design":
      return "System design";
    case "behavioral":
      return "Behavioral";
    case "project":
      return "Project";
  }
}

export function stageName(stage: StageId): string {
  return STAGES.find((s) => s.id === stage)?.name ?? `Stage ${stage}`;
}

export function presetMeta(presetId: PresetId, settings: AppState["settings"]) {
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  if (presetId === "custom") {
    return {
      id: presetId,
      label: preset.label,
      name: preset.name,
      work: Math.min(180, Math.max(5, settings.customWorkMin || 40)),
      breakMin: Math.min(60, Math.max(1, settings.customBreakMin || 8)),
    };
  }
  return preset;
}

export function pillarLabel(state: AppState, pillarId: string | null): string {
  if (!pillarId) return "No pillar";
  return state.pillars.find((p) => p.id === pillarId)?.title ?? "Unknown pillar";
}

export function itemById(
  state: AppState,
  itemId: string | null,
): PillarItem | null {
  if (!itemId) return null;
  return state.items.find((item) => item.id === itemId) ?? null;
}

export function pillarById(state: AppState, pillarId: string | null): Pillar | null {
  if (!pillarId) return null;
  return state.pillars.find((pillar) => pillar.id === pillarId) ?? null;
}

export function itemsForPillar(items: PillarItem[], pillarId: string): PillarItem[] {
  return items.filter((item) => item.pillarId === pillarId);
}

export function pillarStats(
  pillarId: string,
  items: PillarItem[],
): PillarStats {
  const own = itemsForPillar(items, pillarId);
  const done = own.filter((item) => item.completed).length;
  const minutes = own.reduce((sum, item) => sum + item.loggedMinutes, 0);
  return {
    total: own.length,
    done,
    minutes,
    percent: safePercent(done, own.length),
  };
}

export function stageStats(
  stage: StageId,
  pillars: Pillar[],
  items: PillarItem[],
): StageStats {
  const ids = new Set(
    pillars.filter((pillar) => pillar.stage === stage).map((pillar) => pillar.id),
  );
  const own = items.filter((item) => ids.has(item.pillarId));
  const done = own.filter((item) => item.completed).length;
  const minutes = own.reduce((sum, item) => sum + item.loggedMinutes, 0);
  return {
    total: own.length,
    done,
    minutes,
    percent: safePercent(done, own.length),
  };
}

export function overallStats(state: AppState): PillarStats {
  const done = state.items.filter((item) => item.completed).length;
  const minutes = state.items.reduce((sum, item) => sum + item.loggedMinutes, 0);
  return {
    total: state.items.length,
    done,
    minutes,
    percent: safePercent(done, state.items.length),
  };
}

export function laneMinutes(state: AppState): Record<Lane, number> {
  return state.items.reduce<Record<Lane, number>>(
    (totals, item) => {
      const pillar = state.pillars.find((p) => p.id === item.pillarId);
      const lane = pillar?.lane ?? "technical";
      totals[lane] += item.loggedMinutes;
      return totals;
    },
    { technical: 0, non_technical: 0 },
  );
}

export function laneStats(state: AppState): Record<
  Lane,
  { minutes: number; total: number; done: number }
> {
  const lanes = new Map(
    state.pillars.map((pillar) => [pillar.id, pillar.lane] as const),
  );
  return state.items.reduce(
    (totals, item) => {
      const lane = lanes.get(item.pillarId) ?? "technical";
      totals[lane].minutes += item.loggedMinutes;
      totals[lane].total += 1;
      if (item.completed) totals[lane].done += 1;
      return totals;
    },
    {
      technical: { minutes: 0, total: 0, done: 0 },
      non_technical: { minutes: 0, total: 0, done: 0 },
    },
  );
}

export function weekMinutes(state: AppState, now = new Date()): number {
  const start = startOfWeek(now).getTime();
  const end = endOfWeek(now).getTime();
  return state.sessions.reduce((sum, session) => {
    const time = new Date(session.endedAt).getTime();
    if (Number.isNaN(time) || time < start || time >= end) return sum;
    return sum + session.actualMinutes;
  }, 0);
}

export function todaySummary(state: AppState): {
  count: number;
  minutes: number;
} {
  return state.sessions.reduce(
    (summary, session) => {
      if (!isToday(session.endedAt)) return summary;
      summary.count += 1;
      summary.minutes += session.actualMinutes;
      return summary;
    },
    { count: 0, minutes: 0 },
  );
}

export function recentSessions(state: AppState, limit = 6) {
  return [...state.sessions]
    .sort((a, b) => new Date(b.endedAt).getTime() - new Date(a.endedAt).getTime())
    .slice(0, limit);
}

export function sessionItemTitle(state: AppState, itemId: string): string {
  return itemById(state, itemId)?.title ?? "Removed item";
}

export function activeFocusCount(state: AppState): number {
  return [
    state.activeFocus.technicalPillarId,
    state.activeFocus.nonTechnicalPillarId,
  ].filter(Boolean).length;
}

export function buildFinding(state: AppState, now = new Date()): string {
  const lanes = laneMinutes(state);
  const total = lanes.technical + lanes.non_technical;
  const overall = overallStats(state);
  const active = activeFocusCount(state);
  const settings = state.settings;
  const days = settings.deadlineEnabled
    ? daysUntil(settings.targetDate, now)
    : null;

  if (total === 0) {
    if (days !== null && days >= 0) {
      const when =
        days === 0 ? "The target is today" : `${days} days to target`;
      return `${when}. Nothing is logged yet — pick an item and start a 25-minute block.`;
    }
    return "Nothing is logged yet — pick an item and start a 25-minute block.";
  }

  if (days !== null) {
    const week = weekMinutes(state, now);
    const when =
      days < 0
        ? `Target passed ${Math.abs(days)}d ago`
        : days === 0
          ? "The target is today"
          : `${days} ${days === 1 ? "day" : "days"} to target`;
    return `${when} · ${formatHoursValue(week)}h of ${formatGoal(settings.weeklyHourGoal)}h this week · ${overall.percent}% of the roadmap complete.`;
  }

  const techPct = safePercent(lanes.technical, total);
  return `${formatMinutes(total)} invested across ${pluralize(active, "active pillar")} · ${techPct}% technical / ${100 - techPct}% non-technical.`;
}

export type NudgeTone = "warn" | "bad" | "good" | "note";

export interface Nudge {
  id: string;
  tone: NudgeTone;
  text: string;
}

export function buildNudges(state: AppState, now = new Date()): Nudge[] {
  const lanes = laneMinutes(state);
  const total = lanes.technical + lanes.non_technical;
  const overall = overallStats(state);
  const settings = state.settings;
  const deadlineOn = settings.deadlineEnabled;
  const days = deadlineOn ? daysUntil(settings.targetDate, now) : null;
  const week = weekMinutes(state, now);
  const goal = settings.weeklyHourGoal;
  const nudges: Nudge[] = [];

  if (total === 0) {
    if (deadlineOn && days !== null) {
      return [
        {
          id: "start",
          tone: "note",
          text: "No blocks are logged yet. Start with 25 minutes on the first item.",
        },
      ];
    }
    return [
      {
        id: "start",
        tone: "note",
        text: "No blocks are logged yet. The first 25-minute block sets the baseline.",
      },
    ];
  }

  if (deadlineOn) {
    if (days !== null && days < 0) {
      nudges.push({
        id: "overdue",
        tone: "bad",
        text: `The target date passed ${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} ago. Re-date the sprint or reset the roadmap.`,
      });
    } else if (days !== null && days <= 7 && overall.percent < 70) {
      nudges.push({
        id: "deadline",
        tone: "warn",
        text: `${days === 0 ? "The target is today" : `${days} ${days === 1 ? "day" : "days"} to target`} and the roadmap is ${overall.percent}% complete.`,
      });
    }

    if (days !== null && days >= 0) {
      const elapsedFraction = (((now.getDay() + 6) % 7) + 1) / 7;
      const goalMinutes = goal * 60;
      const expectedMinutes = goalMinutes * elapsedFraction;
      if (goal > 0 && week >= goalMinutes) {
        nudges.push({
          id: "goal",
          tone: "good",
          text: `Weekly goal met: ${formatHourShort(week)} logged against ${formatGoal(goal)}h.`,
        });
      } else if (goal > 0 && week < expectedMinutes - 30) {
        const gap = Math.round((expectedMinutes - week) / 6) / 10;
        if (gap >= 0.5) {
          nudges.push({
            id: "pace",
            tone: "warn",
            text: `${gap.toFixed(1)}h behind the ${formatGoal(goal)}h weekly pace for today.`,
          });
        }
      }
    }
  }

  const activeIds = [
    state.activeFocus.technicalPillarId,
    state.activeFocus.nonTechnicalPillarId,
  ].filter(Boolean) as string[];

  for (const id of activeIds) {
    const pillar = state.pillars.find((p) => p.id === id);
    if (!pillar) continue;
    const stats = pillarStats(pillar.id, state.items);
    if (stats.total > 0 && stats.minutes === 0) {
      nudges.push({
        id: `zero-${pillar.id}`,
        tone: "warn",
        text: `No minutes on ${pillar.title} yet, and it holds a focus slot.`,
      });
    }
  }

  const techPct = safePercent(lanes.technical, total);
  if (lanes.non_technical === 0) {
    nudges.push({
      id: "non-tech-zero",
      tone: "warn",
      text: "The non-technical lane has no logged time. Behavioral rounds still decide offers.",
    });
  } else if (lanes.technical === 0) {
    nudges.push({
      id: "tech-zero",
      tone: "warn",
      text: "The technical lane has no logged time. The hard rounds need the reps.",
    });
  } else if (techPct >= 85) {
    nudges.push({
      id: "tech-heavy",
      tone: "warn",
      text: `${techPct}% of logged time is technical. The non-technical lane is being starved.`,
    });
  } else if (techPct <= 15) {
    nudges.push({
      id: "nontech-heavy",
      tone: "warn",
      text: `${100 - techPct}% of logged time is non-technical. Put a drill back on the board.`,
    });
  }

  if (!nudges.some((nudge) => nudge.id.startsWith("zero-"))) {
    const emptyStage = STAGES.map((stage) => ({
      stage,
      stats: stageStats(stage.id, state.pillars, state.items),
    })).find(({ stats }) => stats.total > 0 && stats.minutes === 0);
    if (emptyStage) {
      nudges.push({
        id: `stage-${emptyStage.stage.id}`,
        tone: "note",
        text: `Stage ${emptyStage.stage.id} · ${emptyStage.stage.name} has no time on the clock yet.`,
      });
    }
  }

  if (nudges.length === 0) {
    nudges.push({
      id: "balanced",
      tone: "good",
      text: `Both lanes are moving: ${techPct}% technical, ${100 - techPct}% non-technical. Keep the human loop in the week.`,
    });
  }

  return nudges.slice(0, 3);
}

export interface NewItemOptions {
  title: string;
  moduleNumber?: number;
  language?: DrillLanguage;
  difficulty?: DrillDifficulty;
  pattern?: string;
  subType?: BehavioralSubType;
  milestoneOrder?: number;
}

export function buildItem(
  pillar: Pillar,
  options: NewItemOptions,
  createdAt = new Date().toISOString(),
): PillarItem {
  const base = {
    id: uid("item"),
    pillarId: pillar.id,
    title: options.title.trim(),
    completed: false,
    loggedMinutes: 0,
    createdAt,
  };

  switch (pillar.type) {
    case "course":
      return {
        ...base,
        type: "course",
        moduleNumber: options.moduleNumber,
      };
    case "drill":
      return {
        ...base,
        type: "drill",
        language:
          options.language ??
          (pillar.title.toLowerCase().includes("c++") ? "C++" : "Python"),
        difficulty: options.difficulty ?? "Medium",
        pattern: options.pattern?.trim() || undefined,
        needsReview: false,
      };
    case "system_design":
      return {
        ...base,
        type: "system_design",
        hasDiagram: false,
        mockCompleted: false,
        keyTradeoffs: "",
      };
    case "behavioral":
      return {
        ...base,
        type: "behavioral",
        subType: options.subType ?? "STAR Story",
        prompt: "",
        bulletOutline: "",
      };
    case "project":
      return {
        ...base,
        type: "project",
        milestoneOrder: options.milestoneOrder ?? 1,
        acceptanceCriteria: "",
        demoReady: false,
      };
  }
}
