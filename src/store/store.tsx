import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import type {
  AppState,
  BehavioralSubType,
  Confidence,
  DrillDifficulty,
  DrillLanguage,
  Lane,
  Pillar,
  PillarItem,
  PomodoroSession,
  PresetId,
  Settings,
  TimerPhase,
  TimerState,
  TimerStatus,
  Toast,
  ToastTone,
  View,
} from "../types";
import { makeSeed } from "../data/seed";
import {
  itemById,
  pillarById,
  presetMeta,
} from "../lib/domain";
import {
  loadAppState,
  loadTimerRaw,
  loadView,
  saveAppState,
  saveTimer,
  saveView,
} from "../lib/storage";
import { clamp, truncate, uid } from "../lib/utils";

const PRESETS: PresetId[] = ["25_5", "50_10", "custom"];
const TIMER_STATUSES: TimerStatus[] = [
  "idle",
  "running",
  "paused",
  "complete",
];
const TIMER_PHASES: TimerPhase[] = ["work", "break"];

type UnknownRecord = Record<string, unknown>;

export interface PillarItemPatch {
  title?: string;
  completed?: boolean;
  notes?: string;
  moduleNumber?: number;
  resourceUrl?: string;
  language?: DrillLanguage;
  difficulty?: DrillDifficulty;
  pattern?: string;
  needsReview?: boolean;
  sourceUrl?: string;
  hasDiagram?: boolean;
  mockCompleted?: boolean;
  keyTradeoffs?: string;
  subType?: BehavioralSubType;
  prompt?: string;
  bulletOutline?: string;
  milestoneOrder?: number;
  acceptanceCriteria?: string;
  demoReady?: boolean;
}

type AppAction =
  | { type: "SET_SETTINGS"; patch: Partial<Settings> }
  | { type: "SET_FOCUS"; lane: Lane; pillarId: string | null }
  | { type: "SWAP_IN"; pillarId: string }
  | { type: "ADD_ITEM"; item: PillarItem }
  | { type: "UPDATE_ITEM"; id: string; patch: PillarItemPatch }
  | { type: "TOGGLE_ITEM"; id: string }
  | { type: "DELETE_ITEM"; id: string }
  | { type: "ADD_PILLAR"; pillar: Pillar }
  | { type: "LOG_SESSION"; session: PomodoroSession }
  | { type: "SET_CONFIDENCE"; sessionId: string; confidence: Confidence }
  | { type: "LOAD_STATE"; state: AppState };

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "SET_SETTINGS":
      return { ...state, settings: { ...state.settings, ...action.patch } };

    case "SET_FOCUS": {
      if (action.pillarId) {
        const pillar = state.pillars.find((p) => p.id === action.pillarId);
        if (!pillar || pillar.lane !== action.lane) return state;
      }
      return {
        ...state,
        activeFocus:
          action.lane === "technical"
            ? {
                ...state.activeFocus,
                technicalPillarId: action.pillarId,
              }
            : {
                ...state.activeFocus,
                nonTechnicalPillarId: action.pillarId,
              },
      };
    }

    case "SWAP_IN": {
      const pillar = state.pillars.find((p) => p.id === action.pillarId);
      if (!pillar) return state;
      return {
        ...state,
        activeFocus:
          pillar.lane === "technical"
            ? {
                ...state.activeFocus,
                technicalPillarId: pillar.id,
              }
            : {
                ...state.activeFocus,
                nonTechnicalPillarId: pillar.id,
              },
      };
    }

    case "ADD_ITEM":
      return { ...state, items: [...state.items, action.item] };

    case "UPDATE_ITEM":
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id
            ? ({ ...item, ...action.patch } as PillarItem)
            : item,
        ),
      };

    case "TOGGLE_ITEM":
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id
            ? { ...item, completed: !item.completed }
            : item,
        ),
      };

    case "DELETE_ITEM": {
      const item = state.items.find((i) => i.id === action.id);
      if (!item || item.loggedMinutes > 0) return state;
      return {
        ...state,
        items: state.items.filter((i) => i.id !== action.id),
      };
    }

    case "ADD_PILLAR": {
      const key =
        action.pillar.lane === "technical"
          ? "technicalPillarId"
          : "nonTechnicalPillarId";
      return {
        ...state,
        pillars: [...state.pillars, action.pillar],
        activeFocus:
          state.activeFocus[key] === null
            ? { ...state.activeFocus, [key]: action.pillar.id }
            : state.activeFocus,
      };
    }

    case "LOG_SESSION":
      return {
        ...state,
        sessions: [...state.sessions, action.session],
        items: state.items.map((item) =>
          item.id === action.session.itemId
            ? {
                ...item,
                loggedMinutes: item.loggedMinutes + action.session.actualMinutes,
              }
            : item,
        ),
      };

    case "SET_CONFIDENCE": {
      const session = state.sessions.find((s) => s.id === action.sessionId);
      const sessionItem = session
        ? state.items.find((item) => item.id === session.itemId)
        : null;
      return {
        ...state,
        sessions: state.sessions.map((s) =>
          s.id === action.sessionId
            ? { ...s, confidence: action.confidence }
            : s,
        ),
        items:
          action.confidence === "needs_review" &&
          sessionItem?.type === "drill" &&
          !sessionItem.needsReview
            ? state.items.map((item) =>
                item.id === sessionItem.id
                  ? { ...item, needsReview: true }
                  : item,
              )
            : state.items,
      };
    }

    case "LOAD_STATE":
      return action.state;
  }
}

type TimerAction =
  | { type: "SELECT"; itemId: string; pillarId: string }
  | { type: "CLEAR" }
  | {
      type: "SET_PRESET";
      presetId: PresetId;
      workMinutes: number;
      breakMinutes: number;
    }
  | { type: "SET_VALUES"; workMinutes: number; breakMinutes: number }
  | {
      type: "START";
      at: number;
      workMinutes: number;
      breakMinutes: number;
    }
  | { type: "PAUSE"; at: number }
  | { type: "RESUME"; at: number }
  | { type: "START_BREAK"; at: number; breakMinutes: number }
  | { type: "COMPLETE"; sessionId: string; elapsedMs: number }
  | { type: "BREAK_DONE"; elapsedMs: number }
  | { type: "DISMISS" }
  | { type: "RESET"; timer: TimerState };

function timerReducer(state: TimerState, action: TimerAction): TimerState {
  switch (action.type) {
    case "SELECT":
      return { ...state, itemId: action.itemId, pillarId: action.pillarId };

    case "CLEAR":
      return {
        ...state,
        status: "idle",
        phase: "work",
        itemId: null,
        pillarId: null,
        accumulatedMs: 0,
        segmentStartedAt: null,
        workStartedAt: null,
        lastSessionId: null,
      };

    case "SET_PRESET":
      return {
        ...state,
        status: "idle",
        phase: "work",
        presetId: action.presetId,
        workMinutes: action.workMinutes,
        breakMinutes: action.breakMinutes,
        accumulatedMs: 0,
        segmentStartedAt: null,
        workStartedAt: null,
        lastSessionId: null,
      };

    case "SET_VALUES":
      return {
        ...state,
        workMinutes: action.workMinutes,
        breakMinutes: action.breakMinutes,
      };

    case "START":
      return {
        ...state,
        status: "running",
        phase: "work",
        workMinutes: action.workMinutes,
        breakMinutes: action.breakMinutes,
        accumulatedMs: 0,
        segmentStartedAt: action.at,
        workStartedAt: new Date(action.at).toISOString(),
        lastSessionId: null,
      };

    case "PAUSE":
      if (state.status !== "running" || state.segmentStartedAt === null) {
        return state;
      }
      return {
        ...state,
        status: "paused",
        accumulatedMs:
          state.accumulatedMs + Math.max(0, action.at - state.segmentStartedAt),
        segmentStartedAt: null,
      };

    case "RESUME":
      if (state.status !== "paused") return state;
      return {
        ...state,
        status: "running",
        segmentStartedAt: action.at,
      };

    case "START_BREAK":
      return {
        ...state,
        status: "running",
        phase: "break",
        breakMinutes: Math.max(1, action.breakMinutes),
        accumulatedMs: 0,
        segmentStartedAt: action.at,
        lastSessionId: null,
      };

    case "COMPLETE":
      return {
        ...state,
        status: "complete",
        phase: "work",
        accumulatedMs: action.elapsedMs,
        segmentStartedAt: null,
        lastSessionId: action.sessionId,
      };

    case "BREAK_DONE":
      return {
        ...state,
        status: "complete",
        phase: "break",
        accumulatedMs: action.elapsedMs,
        segmentStartedAt: null,
        lastSessionId: null,
      };

    case "DISMISS":
      return {
        ...state,
        status: "idle",
        phase: "work",
        accumulatedMs: 0,
        segmentStartedAt: null,
        workStartedAt: null,
        lastSessionId: null,
      };

    case "RESET":
      return action.timer;
  }
}

function sessionKey(timer: TimerState): string | null {
  if (!timer.workStartedAt || !timer.itemId) return null;
  return `${timer.workStartedAt}|${timer.itemId}|${timer.workMinutes}`;
}

function findNextTarget(state: AppState): PillarItem | null {
  const technicalId = state.activeFocus.technicalPillarId;
  if (!technicalId) return null;
  const own = state.items.filter((item) => item.pillarId === technicalId);
  return own.find((item) => !item.completed) ?? own[0] ?? null;
}

function makeInitialTimer(
  state: AppState,
  presetId?: PresetId,
): TimerState {
  const meta = presetMeta(presetId ?? state.settings.defaultPresetId, state.settings);
  const target = findNextTarget(state);
  return {
    status: "idle",
    phase: "work",
    itemId: target?.id ?? null,
    pillarId: target?.pillarId ?? null,
    presetId: meta.id,
    workMinutes: meta.work,
    breakMinutes: meta.breakMin,
    accumulatedMs: 0,
    segmentStartedAt: null,
    workStartedAt: null,
    lastSessionId: null,
  };
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function restoreTimer(state: AppState): TimerState {
  const base = makeInitialTimer(state);
  const raw = loadTimerRaw();
  if (!isRecord(raw)) return base;

  const presetId = PRESETS.includes(raw.presetId as PresetId)
    ? (raw.presetId as PresetId)
    : base.presetId;
  const meta = presetMeta(presetId, state.settings);
  const item =
    typeof raw.itemId === "string"
      ? state.items.find((candidate) => candidate.id === raw.itemId)
      : null;
  if (!item) {
    return {
      ...base,
      presetId,
      workMinutes: meta.work,
      breakMinutes: meta.breakMin,
    };
  }

  let status = TIMER_STATUSES.includes(raw.status as TimerStatus)
    ? (raw.status as TimerStatus)
    : "idle";
  const phase = TIMER_PHASES.includes(raw.phase as TimerPhase)
    ? (raw.phase as TimerPhase)
    : "work";
  const accumulatedMs = clamp(
    typeof raw.accumulatedMs === "number" ? raw.accumulatedMs : 0,
    0,
    86_400_000,
  );
  const segmentStartedAt =
    typeof raw.segmentStartedAt === "number" ? raw.segmentStartedAt : null;
  const workMinutes = clamp(
    Math.round(
      typeof raw.workMinutes === "number" ? raw.workMinutes : meta.work,
    ),
    1,
    180,
  );
  const breakMinutes = clamp(
    Math.round(
      typeof raw.breakMinutes === "number" ? raw.breakMinutes : meta.breakMin,
    ),
    1,
    60,
  );
  let lastSessionId =
    typeof raw.lastSessionId === "string" ? raw.lastSessionId : null;

  if (status === "running" && segmentStartedAt === null) status = "paused";
  if (lastSessionId && !state.sessions.some((s) => s.id === lastSessionId)) {
    lastSessionId = null;
  }
  if (status === "complete" && phase === "work" && !lastSessionId) {
    status = "idle";
  }

  return {
    status,
    phase,
    itemId: item.id,
    pillarId: item.pillarId,
    presetId,
    workMinutes,
    breakMinutes,
    accumulatedMs,
    segmentStartedAt,
    workStartedAt:
      typeof raw.workStartedAt === "string"
        ? raw.workStartedAt
        : status === "running" || status === "paused"
          ? new Date(Date.now() - accumulatedMs).toISOString()
          : null,
    lastSessionId,
  };
}

interface StoreValue {
  state: AppState;
  timer: TimerState;
  view: View;
  setView: (view: View) => void;
  now: number;
  elapsedMs: number;
  remainingMs: number;
  progress: number;
  phaseMinutes: number;
  selectedItem: PillarItem | null;
  selectedPillar: Pillar | null;
  focusMode: boolean;
  openFocusMode: () => void;
  closeFocusMode: () => void;
  toasts: Toast[];
  notify: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setFocus: (lane: Lane, pillarId: string | null) => void;
  swapInPillar: (pillarId: string) => void;
  clearFocus: (lane: Lane) => void;
  selectItem: (itemId: string) => void;
  addItem: (item: PillarItem) => void;
  updateItem: (id: string, patch: PillarItemPatch) => void;
  toggleItem: (id: string) => void;
  deleteItem: (id: string) => void;
  addPillar: (pillar: Pillar) => void;
  setConfidence: (sessionId: string, confidence: Confidence) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  toggleTimer: () => void;
  finishTimer: () => void;
  setPreset: (presetId: PresetId) => void;
  startBreak: () => void;
  dismissTimer: () => void;
  resetWorkspace: () => void;
  importWorkspace: (state: AppState) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, appDispatch] = useReducer(appReducer, undefined, loadAppState);
  const [timer, timerDispatch] = useReducer(timerReducer, state, restoreTimer);
  const [view, setViewState] = useState<View>(() => {
    const hash = window.location.hash.replace(/^#\/?/, "");
    return hash === "focus" || hash === "roadmap" ? hash : loadView();
  });
  const [now, setNow] = useState(() => Date.now());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [focusMode, setFocusMode] = useState(false);
  const finishingRef = useRef(false);
  const loggedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    saveTimer(timer);
  }, [timer]);

  useEffect(() => {
    if (timer.status !== "running") return;
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [timer.status, timer.segmentStartedAt]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, "");
      if (hash === "focus" || hash === "roadmap") {
        setViewState(hash);
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const elapsedMs =
    timer.accumulatedMs +
    (timer.status === "running" && timer.segmentStartedAt !== null
      ? Math.max(0, now - timer.segmentStartedAt)
      : 0);

  const phaseMinutes =
    timer.phase === "break" ? timer.breakMinutes : timer.workMinutes;
  const phaseMs = phaseMinutes * 60_000;
  const remainingMs = Math.max(0, phaseMs - elapsedMs);
  const progress =
    phaseMs > 0 ? clamp((elapsedMs / phaseMs) * 100, 0, 100) : 0;

  const notify = useCallback(
    (message: string, tone: ToastTone = "default") => {
      const id = uid("toast");
      setToasts((current) => [...current.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, 4200);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const openFocusMode = useCallback(() => setFocusMode(true), []);
  const closeFocusMode = useCallback(() => setFocusMode(false), []);

  const setView = useCallback((next: View) => {
    setViewState(next);
    saveView(next);
    window.history.replaceState(null, "", `#${next}`);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const logWorkSession = useCallback(
    (input: {
      actualMinutes: number;
      completedFull: boolean;
      startedAt: string;
      endedAt: string;
      presetId: PresetId;
      item: PillarItem;
      pillar: Pillar;
      plannedMinutes: number;
    }): PomodoroSession => {
      const session: PomodoroSession = {
        id: uid("session"),
        pillarId: input.pillar.id,
        itemId: input.item.id,
        lane: input.pillar.lane,
        preset: input.presetId,
        plannedMinutes: input.plannedMinutes,
        actualMinutes: input.actualMinutes,
        completedFull: input.completedFull,
        startedAt: input.startedAt,
        endedAt: input.endedAt,
      };
      appDispatch({ type: "LOG_SESSION", session });
      return session;
    },
    [],
  );

  useEffect(() => {
    if (finishingRef.current) {
      if (timer.status !== "running") finishingRef.current = false;
      return;
    }
    if (timer.status !== "running" || elapsedMs < phaseMs) return;

    finishingRef.current = true;

    if (timer.phase === "break") {
      timerDispatch({ type: "BREAK_DONE", elapsedMs: phaseMs });
      return;
    }

    const item = itemById(state, timer.itemId);
    const pillar = pillarById(state, timer.pillarId);
    if (!item || !pillar) {
      timerDispatch({ type: "DISMISS" });
      return;
    }

    const key = sessionKey(timer);
    if (key && loggedKeyRef.current === key) return;
    if (key) loggedKeyRef.current = key;

    const endedAtMs =
      timer.segmentStartedAt !== null
        ? timer.segmentStartedAt + (phaseMs - timer.accumulatedMs)
        : now;

    const session = logWorkSession({
      actualMinutes: timer.workMinutes,
      completedFull: true,
      startedAt:
        timer.workStartedAt ?? new Date(endedAtMs - phaseMs).toISOString(),
      endedAt: new Date(Math.min(endedAtMs, now)).toISOString(),
      presetId: timer.presetId,
      item,
      pillar,
      plannedMinutes: timer.workMinutes,
    });

    timerDispatch({
      type: "COMPLETE",
      sessionId: session.id,
      elapsedMs: phaseMs,
    });
  }, [
    timer,
    elapsedMs,
    phaseMs,
    now,
    state,
    logWorkSession,
    timerDispatch,
  ]);

  const selectedItem = itemById(state, timer.itemId);
  const selectedPillar = pillarById(state, timer.pillarId);

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      appDispatch({ type: "SET_SETTINGS", patch });
      if (timer.status !== "idle") return;
      const merged = { ...state.settings, ...patch };
      if (patch.defaultPresetId) {
        const meta = presetMeta(patch.defaultPresetId, merged);
        timerDispatch({
          type: "SET_PRESET",
          presetId: meta.id,
          workMinutes: meta.work,
          breakMinutes: meta.breakMin,
        });
      } else if (
        timer.presetId === "custom" &&
        (patch.customWorkMin !== undefined || patch.customBreakMin !== undefined)
      ) {
        const meta = presetMeta("custom", merged);
        timerDispatch({
          type: "SET_VALUES",
          workMinutes: meta.work,
          breakMinutes: meta.breakMin,
        });
      }
    },
    [state.settings, timer.presetId, timer.status],
  );

  const setFocus = useCallback((lane: Lane, pillarId: string | null) => {
    appDispatch({ type: "SET_FOCUS", lane, pillarId });
  }, []);

  const swapInPillar = useCallback(
    (pillarId: string) => {
      const pillar = pillarById(state, pillarId);
      if (!pillar) return;
      const key =
        pillar.lane === "technical"
          ? "technicalPillarId"
          : "nonTechnicalPillarId";
      const outgoingId = state.activeFocus[key];
      appDispatch({ type: "SWAP_IN", pillarId });

      const canRetarget =
        timer.status === "idle" || timer.status === "complete";
      if (
        canRetarget &&
        outgoingId !== null &&
        outgoingId !== pillar.id &&
        timer.pillarId === outgoingId
      ) {
        const own = state.items.filter((item) => item.pillarId === pillar.id);
        const nextTarget = own.find((item) => !item.completed) ?? own[0];
        if (nextTarget) {
          timerDispatch({
            type: "SELECT",
            itemId: nextTarget.id,
            pillarId: pillar.id,
          });
        } else {
          timerDispatch({ type: "CLEAR" });
        }
      }
    },
    [
      state,
      timer.status,
      timer.pillarId,
    ],
  );

  const clearFocus = useCallback(
    (lane: Lane) => {
      const pillarId =
        lane === "technical"
          ? state.activeFocus.technicalPillarId
          : state.activeFocus.nonTechnicalPillarId;
      appDispatch({ type: "SET_FOCUS", lane, pillarId: null });
      if (
        pillarId &&
        timer.pillarId === pillarId &&
        (timer.status === "idle" || timer.status === "complete")
      ) {
        timerDispatch({ type: "CLEAR" });
      }
    },
    [
      state.activeFocus.nonTechnicalPillarId,
      state.activeFocus.technicalPillarId,
      timer.pillarId,
      timer.status,
    ],
  );

  const selectItem = useCallback(
    (itemId: string) => {
      const item = itemById(state, itemId);
      if (!item) return;
      const pillar = pillarById(state, item.pillarId);
      if (!pillar) return;
      const busy =
        timer.status === "running" ||
        (timer.status === "paused" && timer.accumulatedMs > 0);
      if (busy && timer.itemId !== itemId) {
        notify("Finish the current block before switching targets.", "error");
        return;
      }
      if (timer.itemId === itemId) return;
      timerDispatch({ type: "SELECT", itemId: item.id, pillarId: pillar.id });
      const key =
        pillar.lane === "technical"
          ? "technicalPillarId"
          : "nonTechnicalPillarId";
      if (state.activeFocus[key] !== pillar.id) {
        appDispatch({
          type: "SET_FOCUS",
          lane: pillar.lane,
          pillarId: pillar.id,
        });
      }
    },
    [state, timer, notify],
  );

  const addItem = useCallback((item: PillarItem) => {
    appDispatch({ type: "ADD_ITEM", item });
  }, []);

  const updateItem = useCallback((id: string, patch: PillarItemPatch) => {
    appDispatch({ type: "UPDATE_ITEM", id, patch });
  }, []);

  const toggleItem = useCallback((id: string) => {
    appDispatch({ type: "TOGGLE_ITEM", id });
  }, []);

  const deleteItem = useCallback(
    (id: string) => {
      const item = itemById(state, id);
      if (!item) return;
      if (item.loggedMinutes > 0) {
        notify("Items with logged time can't be removed.", "error");
        return;
      }
      appDispatch({ type: "DELETE_ITEM", id });
      if (timer.itemId === id) timerDispatch({ type: "CLEAR" });
      notify("Item removed.");
    },
    [state, timer.itemId, notify],
  );

  const addPillar = useCallback(
    (pillar: Pillar) => {
      appDispatch({ type: "ADD_PILLAR", pillar });
      notify(`Added ${pillar.title} to stage ${pillar.stage}.`, "success");
    },
    [notify],
  );

  const setConfidence = useCallback(
    (sessionId: string, confidence: Confidence) => {
      appDispatch({ type: "SET_CONFIDENCE", sessionId, confidence });
    },
    [],
  );

  const startTimer = useCallback(() => {
    if (timer.status === "running") return;
    if (timer.status === "paused") {
      timerDispatch({ type: "RESUME", at: Date.now() });
      return;
    }
    if (!timer.itemId || !timer.pillarId) {
      notify("Pick an item from a focus pillar first.", "error");
      return;
    }
    const meta = presetMeta(timer.presetId, state.settings);
    finishingRef.current = false;
    if (state.settings.fullscreenTimerOnStart) setFocusMode(true);
    timerDispatch({
      type: "START",
      at: Date.now(),
      workMinutes: meta.work,
      breakMinutes: meta.breakMin,
    });
  }, [timer, state.settings, notify]);

  const pauseTimer = useCallback(() => {
    if (timer.status !== "running") return;
    timerDispatch({ type: "PAUSE", at: Date.now() });
  }, [timer.status]);

  const toggleTimer = useCallback(() => {
    if (timer.status === "running") pauseTimer();
    else startTimer();
  }, [pauseTimer, startTimer, timer.status]);

  const finishTimer = useCallback(() => {
    if (finishingRef.current) return;
    if (timer.status !== "running" && timer.status !== "paused") return;

    if (timer.phase === "break") {
      timerDispatch({ type: "DISMISS" });
      notify("Break skipped.");
      return;
    }

    const at = Date.now();
    const elapsed =
      timer.accumulatedMs +
      (timer.status === "running" && timer.segmentStartedAt !== null
        ? Math.max(0, at - timer.segmentStartedAt)
        : 0);

    if (elapsed < 60_000) {
      timerDispatch({ type: "DISMISS" });
      notify("Under a minute — nothing was logged.", "error");
      return;
    }

    const item = itemById(state, timer.itemId);
    const pillar = pillarById(state, timer.pillarId);
    if (!item || !pillar) {
      timerDispatch({ type: "DISMISS" });
      return;
    }

    const key = sessionKey(timer);
    if (key && loggedKeyRef.current === key) return;

    finishingRef.current = true;
    if (key) loggedKeyRef.current = key;
    const plannedMs = timer.workMinutes * 60_000;
    const actualMinutes = clamp(
      Math.round(elapsed / 60_000),
      1,
      timer.workMinutes,
    );
    const completedFull = plannedMs - elapsed <= 5_000;

    const session = logWorkSession({
      actualMinutes,
      completedFull,
      startedAt: timer.workStartedAt ?? new Date(at).toISOString(),
      endedAt: new Date(at).toISOString(),
      presetId: timer.presetId,
      item,
      pillar,
      plannedMinutes: timer.workMinutes,
    });

    timerDispatch({
      type: "COMPLETE",
      sessionId: session.id,
      elapsedMs: Math.min(elapsed, plannedMs),
    });
    notify(`Logged ${actualMinutes}m to ${truncate(item.title, 36)}.`, "success");
  }, [timer, state, logWorkSession, notify]);

  const setPreset = useCallback(
    (presetId: PresetId) => {
      if (timer.status === "running" || timer.status === "paused") {
        notify("Finish the current block before changing presets.", "error");
        return;
      }
      const meta = presetMeta(presetId, state.settings);
      timerDispatch({
        type: "SET_PRESET",
        presetId: meta.id,
        workMinutes: meta.work,
        breakMinutes: meta.breakMin,
      });
    },
    [state.settings, timer.status, notify],
  );

  const startBreak = useCallback(() => {
    if (timer.status !== "complete" || timer.phase !== "work") return;
    if (state.settings.fullscreenTimerOnStart) setFocusMode(true);
    timerDispatch({
      type: "START_BREAK",
      at: Date.now(),
      breakMinutes: timer.breakMinutes,
    });
  }, [
    state.settings.fullscreenTimerOnStart,
    timer.breakMinutes,
    timer.phase,
    timer.status,
  ]);

  const dismissTimer = useCallback(() => {
    finishingRef.current = false;
    timerDispatch({ type: "DISMISS" });
  }, []);

  const resetWorkspace = useCallback(() => {
    const fresh = makeSeed();
    setFocusMode(false);
    appDispatch({ type: "LOAD_STATE", state: fresh });
    finishingRef.current = false;
    loggedKeyRef.current = null;
    timerDispatch({ type: "RESET", timer: makeInitialTimer(fresh) });
    notify("Workspace reset to the starter template.", "success");
  }, [notify]);

  const importWorkspace = useCallback(
    (imported: AppState) => {
      setFocusMode(false);
      appDispatch({ type: "LOAD_STATE", state: imported });
      finishingRef.current = false;
      loggedKeyRef.current = null;
      timerDispatch({ type: "RESET", timer: makeInitialTimer(imported) });
      notify("Workspace imported.", "success");
    },
    [notify],
  );

  const value: StoreValue = {
    state,
    timer,
    view,
    setView,
    now,
    elapsedMs,
    remainingMs,
    progress,
    phaseMinutes,
    selectedItem,
    selectedPillar,
    focusMode,
    openFocusMode,
    closeFocusMode,
    toasts,
    notify,
    dismissToast,
    updateSettings,
    setFocus,
    swapInPillar,
    clearFocus,
    selectItem,
    addItem,
    updateItem,
    toggleItem,
    deleteItem,
    addPillar,
    setConfidence,
    startTimer,
    pauseTimer,
    toggleTimer,
    finishTimer,
    setPreset,
    startBreak,
    dismissTimer,
    resetWorkspace,
    importWorkspace,
  };

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return value;
}
