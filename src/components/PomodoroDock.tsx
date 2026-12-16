import {
  Check,
  CheckCircle2,
  Coffee,
  Flag,
  Maximize2,
  Pause,
  Play,
  SkipForward,
} from "lucide-react";
import type { PresetId } from "../types";
import {
  PRESETS,
  laneLabel,
  presetMeta,
  todaySummary,
} from "../lib/domain";
import { formatClock, formatMinutes } from "../lib/format";
import { cn } from "../lib/utils";
import { useStore } from "../store/store";
import {
  Button,
  Kbd,
  LaneDot,
  Segmented,
  type SegmentedOption,
} from "./ui";

export function PomodoroDock() {
  const {
    state,
    timer,
    remainingMs,
    progress,
    selectedItem,
    selectedPillar,
    startTimer,
    pauseTimer,
    finishTimer,
    setPreset,
    startBreak,
    dismissTimer,
    setConfidence,
    openFocusMode,
  } = useStore();

  const completionSession = timer.lastSessionId
    ? state.sessions.find((session) => session.id === timer.lastSessionId) ??
      null
    : null;
  const sessionItem = completionSession
    ? state.items.find((item) => item.id === completionSession.itemId)
    : null;
  const sessionPillar = completionSession
    ? state.pillars.find((pillar) => pillar.id === completionSession.pillarId)
    : null;

  const running = timer.status === "running";
  const paused = timer.status === "paused";
  const complete = timer.status === "complete";
  const isBreak = timer.phase === "break";
  const busy = running || paused;
  const canStart = Boolean(timer.itemId);
  const today = todaySummary(state);

  const clock = complete
    ? timer.phase === "work" && completionSession
      ? `${completionSession.actualMinutes}m`
      : "Done"
    : formatClock(remainingMs);

  const stateLabel = complete
    ? timer.phase === "work"
      ? completionSession
        ? `Logged · ${completionSession.actualMinutes} min`
        : "Logged"
      : "Break complete"
    : isBreak
      ? running
        ? `Break · ${timer.breakMinutes} min`
        : "Break paused"
      : paused
        ? `Paused · ${timer.workMinutes}/${timer.breakMinutes}`
        : running
          ? `Focus · ${timer.workMinutes}/${timer.breakMinutes}`
          : `Ready · ${timer.workMinutes}/${timer.breakMinutes}`;

  const primaryLabel = running
    ? "Pause"
    : paused
      ? "Resume"
      : complete
        ? "New block"
        : "Start";
  const primaryShortLabel = running
    ? "Pause"
    : paused
      ? "Resume"
      : complete
        ? "Next"
        : "Start";

  const presetOptions: Array<SegmentedOption<PresetId>> = PRESETS.map(
    (preset) => {
      const meta = presetMeta(preset.id, state.settings);
      return {
        value: preset.id,
        label: preset.label,
        title: `${meta.work} min focus · ${meta.breakMin} min break`,
      };
    },
  );

  const handleFinish = () => {
    finishTimer();
  };

  const finishLabel = isBreak ? "Skip" : "Finish & log";
  const finishIcon = isBreak ? (
    <SkipForward size={13} />
  ) : (
    <Check size={13} />
  );

  const showCompletionStrip =
    complete && timer.phase === "work" && completionSession !== null;

  return (
    <footer
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-deck pb-[env(safe-area-inset-bottom)]"
      aria-label="Focus timer"
    >
      <div aria-hidden="true" className="h-0.5 w-full bg-line/70">
        <div
          className={cn(
            "h-full transition-[width] duration-500 ease-out",
            timer.phase === "break" ? "bg-emerald" : "bg-tech",
          )}
          style={{ width: `${progress}%` }}
        />
      </div>

      {showCompletionStrip && completionSession ? (
        <div
          role="status"
          className="border-b border-line bg-[#10131a]"
        >
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-emerald">
              <CheckCircle2 size={14} />
              <span>
                <span className="font-mono tabular-nums">
                  {completionSession.actualMinutes}m
                </span>{" "}
                logged
              </span>
            </span>
            <span className="min-w-0 max-w-[280px] truncate text-[11.5px] text-muted sm:max-w-[360px]">
              {sessionItem?.title ?? "Removed item"}
              {sessionPillar ? (
                <span className="text-faint"> · {sessionPillar.title}</span>
              ) : null}
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              <span className="mr-0.5 hidden text-[11px] text-faint sm:inline">
                How did it feel?
              </span>
              <ConfidenceButton
                label="Solid"
                tone="emerald"
                icon={<Check size={11} />}
                active={completionSession.confidence === "solid"}
                onClick={() =>
                  setConfidence(completionSession.id, "solid")
                }
              />
              <ConfidenceButton
                label="Needs review"
                tone="rose"
                icon={<Flag size={10} />}
                active={completionSession.confidence === "needs_review"}
                onClick={() =>
                  setConfidence(completionSession.id, "needs_review")
                }
              />
              <span
                aria-hidden="true"
                className="mx-1 hidden h-4 w-px bg-line-strong sm:block"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={startBreak}
                title={`Start a ${timer.breakMinutes} minute break`}
              >
                <Coffee size={13} />
                {timer.breakMinutes}m break
              </Button>
              <Button variant="ghost" size="sm" onClick={dismissTimer}>
                Done
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mx-auto hidden h-[86px] max-w-[1440px] items-center gap-5 px-4 sm:px-6 lg:flex lg:px-8">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] text-faint">
            {selectedPillar ? (
              <>
                <LaneDot lane={selectedPillar.lane} />
                <span>{laneLabel(selectedPillar.lane)}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{selectedPillar.title}</span>
              </>
            ) : (
              <span>No target attached</span>
            )}
          </div>
          <div className="mt-0.5 truncate text-[13px] font-medium text-ink">
            {selectedItem?.title ??
              "Pick an item from a focus pillar to start"}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <div className="min-w-[96px] text-right">
            <div
              role="timer"
              aria-label={`${stateLabel}, ${clock}`}
              className="font-mono text-[30px] leading-none tabular-nums tracking-[-0.02em] text-ink"
            >
              {clock}
            </div>
            <div className="mt-1.5 text-[11px] text-faint">{stateLabel}</div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              onClick={running ? pauseTimer : startTimer}
              disabled={!canStart && !paused && !complete}
              className="min-w-[84px]"
            >
              {running ? <Pause size={14} /> : <Play size={14} />}
              {primaryLabel}
            </Button>
            {busy ? (
              <Button variant="secondary" onClick={handleFinish}>
                {finishIcon}
                {finishLabel}
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              onClick={openFocusMode}
              aria-label="Open full-screen timer"
              title="Open full-screen timer"
              className="shrink-0 text-faint hover:text-ink"
            >
              <Maximize2 size={16} />
            </Button>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-4 border-l border-line pl-5">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[11px] text-faint">Preset</span>
              <span className="hidden xl:inline-flex">
                <Kbd>Space</Kbd>
              </span>
            </div>
            <Segmented
              ariaLabel="Timer preset"
              options={presetOptions}
              value={timer.presetId}
              onChange={setPreset}
              size="sm"
              disabled={busy}
            />
          </div>
          <div className="hidden min-w-[62px] text-[11px] leading-4 text-faint xl:block">
            <div>
              <span className="font-mono tabular-nums text-muted">
                {today.count}
              </span>{" "}
              {today.count === 1 ? "block" : "blocks"}
            </div>
            <div>
              <span className="font-mono tabular-nums text-muted">
                {formatMinutes(today.minutes)}
              </span>{" "}
              today
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-2.5 lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] text-faint">
              {selectedPillar ? (
                <>
                  <LaneDot lane={selectedPillar.lane} />
                  <span className="truncate">{selectedPillar.title}</span>
                </>
              ) : (
                <span>No target attached</span>
              )}
            </div>
            <div className="mt-0.5 truncate text-[12.5px] font-medium text-ink">
              {selectedItem?.title ?? "Pick an item to start"}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="text-right">
              <div
                role="timer"
                aria-label={`${stateLabel}, ${clock}`}
                className="font-mono text-[24px] leading-none tabular-nums tracking-[-0.02em] text-ink"
              >
                {clock}
              </div>
              <div className="mt-1 text-[11px] text-faint">{stateLabel}</div>
            </div>
            <Button
              variant="secondary"
              size="icon"
              onClick={openFocusMode}
              aria-label="Open full-screen timer"
              title="Open full-screen timer"
              className="shrink-0"
            >
              <Maximize2 size={15} />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Segmented
            ariaLabel="Timer preset"
            options={presetOptions}
            value={timer.presetId}
            onChange={setPreset}
            size="sm"
            disabled={busy}
            className="shrink-0"
          />
          <div className="ml-auto flex items-center gap-1.5">
            {busy ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleFinish}
                aria-label={isBreak ? "Skip break" : "Finish and log block"}
              >
                {finishIcon}
                {isBreak ? "Skip" : "Log"}
              </Button>
            ) : null}
            <Button
              variant="primary"
              size="sm"
              onClick={running ? pauseTimer : startTimer}
              disabled={!canStart && !paused && !complete}
              aria-label={`${primaryLabel} focus timer`}
            >
              {running ? <Pause size={13} /> : <Play size={13} />}
              {primaryShortLabel}
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
}

function ConfidenceButton({
  label,
  tone,
  icon,
  active,
  onClick,
}: {
  label: string;
  tone: "emerald" | "rose";
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors duration-150",
        active
          ? tone === "emerald"
            ? "border-emerald/30 bg-emerald/10 text-emerald"
            : "border-rose/30 bg-rose/10 text-rose"
          : "border-line-strong bg-transparent text-muted hover:border-line-strong hover:text-ink",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
