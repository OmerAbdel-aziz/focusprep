import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import {
  Check,
  Coffee,
  Flag,
  Minimize2,
  Pause,
  Play,
  SkipForward,
} from "lucide-react";
import { laneLabel } from "../lib/domain";
import { formatClock, formatMinutes } from "../lib/format";
import { cn } from "../lib/utils";
import { useStore } from "../store/store";
import { Button, Kbd, LaneDot, Progress } from "./ui";

export function FocusModeOverlay() {
  const {
    state,
    timer,
    remainingMs,
    elapsedMs,
    progress,
    phaseMinutes,
    selectedItem,
    selectedPillar,
    startTimer,
    pauseTimer,
    finishTimer,
    startBreak,
    setConfidence,
    closeFocusMode,
  } = useStore();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(closeFocusMode);

  useEffect(() => {
    closeRef.current = closeFocusMode;
  }, [closeFocusMode]);

  // Lock page scroll, remember focus, Esc exits, and Tab stays inside.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      const preferred = panelRef.current?.querySelector<HTMLElement>(
        "[data-autofocus]",
      );
      (preferred ?? panelRef.current)?.focus();
    }, 30);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const nodes = panelRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      if (!nodes || nodes.length === 0) return;
      const focusable = Array.from(nodes).filter(
        (node) => node.offsetParent !== null,
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      const active = document.activeElement;
      const inside =
        active instanceof Node && panelRef.current?.contains(active);
      if (!inside) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  // Controls swap when a block completes. Keep keyboard focus in the overlay.
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!panelRef.current) return;
      const active = document.activeElement;
      if (active instanceof Node && panelRef.current.contains(active)) return;
      (
        panelRef.current.querySelector<HTMLElement>("[data-autofocus]") ??
        panelRef.current
      )?.focus();
    }, 0);
    return () => window.clearTimeout(id);
  }, [timer.status, timer.phase]);

  // Space toggles the timer unless a control already has focus.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.code !== "Space" ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'button, input, textarea, select, a, [contenteditable="true"]',
        )
      ) {
        return;
      }
      event.preventDefault();
      if (timer.status === "running") pauseTimer();
      else startTimer();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [timer.status, pauseTimer, startTimer]);

  const completionSession = timer.lastSessionId
    ? state.sessions.find((session) => session.id === timer.lastSessionId) ??
      null
    : null;
  const contextItem = completionSession
    ? state.items.find((item) => item.id === completionSession.itemId) ?? null
    : selectedItem;
  const contextPillar = completionSession
    ? state.pillars.find((pillar) => pillar.id === completionSession.pillarId) ??
      null
    : selectedPillar;

  const running = timer.status === "running";
  const paused = timer.status === "paused";
  const complete = timer.status === "complete";
  const isBreak = timer.phase === "break";
  const canStart = Boolean(timer.itemId);
  const clock = complete
    ? timer.phase === "work" && completionSession
      ? `${completionSession.actualMinutes}m`
      : "Done"
    : formatClock(remainingMs);
  const statusLabel = complete
    ? timer.phase === "break"
      ? "Break complete"
      : "Block logged"
    : isBreak
      ? paused
        ? "Break paused"
        : "Break"
      : paused
        ? "Paused"
        : running
          ? "Deep work"
          : "Ready";
  const primaryLabel = running
    ? "Pause"
    : paused
      ? "Resume"
      : "Start focus block";
  const tone = isBreak ? "emerald" : "tech";

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen focus timer"
      tabIndex={-1}
      className="animate-overlay fixed inset-0 z-[55] flex flex-col bg-[#07090c] text-ink focus:outline-none"
    >
      <header className="flex shrink-0 items-center justify-between gap-3 px-5 py-4 sm:px-8 sm:py-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative flex size-7 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-panel">
            <span aria-hidden="true" className="flex items-end gap-[3px]">
              <span className="h-3.5 w-1 rounded-[2px] bg-tech" />
              <span className="h-2.5 w-1 rounded-[2px] bg-nontech" />
            </span>
          </span>
          <span className="text-[14px] font-semibold tracking-[-0.01em]">
            FocusPrep
          </span>
          <span aria-hidden="true" className="hidden h-4 w-px bg-line sm:block" />
          <span className="hidden text-[11.5px] text-faint sm:block">
            Full-screen timer
          </span>
        </div>
        <Button
          variant="ghost"
          onClick={closeFocusMode}
          title="Leave full screen — the timer keeps running"
          className="shrink-0"
        >
          <Minimize2 size={15} />
          <span>Exit full screen</span>
          <span className="ml-1 hidden sm:inline-flex">
            <Kbd>Esc</Kbd>
          </span>
        </Button>
      </header>

      <div className="flex min-h-0 flex-1 overflow-y-auto">
        <div className="m-auto flex w-full max-w-[1100px] flex-col items-center px-5 py-6 text-center sm:px-8 sm:py-8">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] text-faint">
            {contextPillar ? (
              <>
                <LaneDot lane={contextPillar.lane} />
                <span>
                  {laneLabel(contextPillar.lane)} · {contextPillar.title}
                </span>
              </>
            ) : (
              <span>No pillar attached</span>
            )}
          </div>
          <h2 className="mt-2 max-w-[780px] text-balance text-[17px] font-medium leading-6 tracking-[-0.01em] text-ink sm:text-[20px]">
            {contextItem?.title ?? "Pick a target on the Focus page"}
          </h2>

          <div className="mt-8 flex items-center justify-center gap-2 text-[12px] font-medium text-muted sm:mt-9">
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full",
                running ? (isBreak ? "bg-emerald" : "bg-tech") : "bg-line-strong",
              )}
            />
            {statusLabel}
          </div>

          <div
            role="timer"
            aria-label={`${statusLabel}, ${clock}`}
            className="mt-2 select-none whitespace-nowrap font-mono text-[clamp(4rem,19vw,15rem)] leading-[0.9] tracking-[-0.045em] tabular-nums text-ink"
          >
            {clock}
          </div>

          <div className="mt-7 w-full max-w-[540px] sm:mt-8">
            <Progress
              value={progress}
              tone={tone}
              className="h-1.5"
              label={`${isBreak ? "Break" : "Focus block"} progress`}
            />
            <div className="mt-2.5 flex items-center justify-between text-[11px] text-faint">
              <span>
                Elapsed{" "}
                <span className="font-mono tabular-nums text-muted">
                  {formatMinutes(elapsedMs / 60000)}
                </span>
              </span>
              <span>
                of{" "}
                <span className="font-mono tabular-nums text-muted">
                  {phaseMinutes} min
                </span>
              </span>
            </div>
          </div>

          {complete && timer.phase === "work" && completionSession ? (
            <div className="mt-7 flex w-full flex-col items-center">
              <p className="text-[12px] text-faint">How did it feel?</p>
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                <ConfidenceChoice
                  label="Solid"
                  tone="emerald"
                  icon={<Check size={14} />}
                  active={completionSession.confidence === "solid"}
                  onClick={() => setConfidence(completionSession.id, "solid")}
                />
                <ConfidenceChoice
                  label="Needs review"
                  tone="rose"
                  icon={<Flag size={13} />}
                  active={completionSession.confidence === "needs_review"}
                  onClick={() =>
                    setConfidence(completionSession.id, "needs_review")
                  }
                />
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={startTimer}
                  data-autofocus
                >
                  <Play size={16} />
                  New block
                </Button>
                <Button variant="secondary" size="lg" onClick={startBreak}>
                  <Coffee size={16} />
                  Start {timer.breakMinutes}m break
                </Button>
              </div>
            </div>
          ) : complete && timer.phase === "break" ? (
            <div className="mt-8 flex flex-col items-center">
              <p className="text-[12px] leading-5 text-muted">
                Break complete. Ready for another block?
              </p>
              <Button
                variant="primary"
                size="lg"
                className="mt-4"
                onClick={startTimer}
                data-autofocus
              >
                <Play size={16} />
                New block
              </Button>
            </div>
          ) : (
            <>
              {!canStart ? (
                <p className="mt-6 text-[12px] text-faint">
                  Pick an item in Focus first, then start the block here.
                </p>
              ) : null}
              <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={running ? pauseTimer : startTimer}
                  disabled={!canStart && !paused}
                  data-autofocus
                >
                  {running ? <Pause size={16} /> : <Play size={16} />}
                  {primaryLabel}
                </Button>
                {running || paused ? (
                  <Button variant="secondary" size="lg" onClick={finishTimer}>
                    {isBreak ? (
                      <SkipForward size={16} />
                    ) : (
                      <Check size={16} />
                    )}
                    {isBreak ? "Skip break" : "Finish & log"}
                  </Button>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="hidden shrink-0 flex-wrap items-center justify-center gap-x-5 gap-y-1.5 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 text-[11px] text-faint sm:flex">
        <span className="flex items-center gap-1.5">
          <Kbd>Space</Kbd> {running ? "pause" : paused ? "resume" : "start"}
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>Esc</Kbd> exit full screen — the timer keeps running
        </span>
      </div>
    </div>
  );
}

function ConfidenceChoice({
  label,
  tone,
  icon,
  active,
  onClick,
}: {
  label: string;
  tone: "emerald" | "rose";
  icon: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-lg border px-4 text-[13px] font-medium transition-colors duration-150",
        active
          ? tone === "emerald"
            ? "border-emerald/35 bg-emerald/10 text-emerald"
            : "border-rose/35 bg-rose/10 text-rose"
          : "border-line-strong bg-transparent text-muted hover:bg-hover hover:text-ink",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
