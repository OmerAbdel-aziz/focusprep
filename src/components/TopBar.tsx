import type { ReactNode } from "react";
import { Crosshair, Map as MapIcon, Repeat2, Settings2, Target } from "lucide-react";
import { deadlineLabel, daysUntil } from "../lib/date";
import { formatGoal, formatHoursValue } from "../lib/format";
import { weekMinutes } from "../lib/domain";
import { clamp } from "../lib/utils";
import { useStore } from "../store/store";
import { Button } from "./ui";

export function TopBar({
  onOpenSwap,
  onOpenSettings,
}: {
  onOpenSwap: () => void;
  onOpenSettings: () => void;
}) {
  const { state, view, setView } = useStore();
  const { settings } = state;
  const week = weekMinutes(state);
  const goalMinutes = Math.max(1, settings.weeklyHourGoal) * 60;
  const weekProgress = clamp((week / goalMinutes) * 100, 0, 100);
  const days = settings.deadlineEnabled
    ? daysUntil(settings.targetDate)
    : null;

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-base">
      <div className="mx-auto flex h-[60px] max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setView("focus")}
          className="flex shrink-0 items-center gap-2.5 rounded-lg py-1 pr-1 text-left"
          aria-label="FocusPrep home"
        >
          <span className="relative flex size-7 items-center justify-center rounded-lg border border-line-strong bg-panel">
            <span aria-hidden="true" className="flex items-end gap-[3px]">
              <span className="h-3.5 w-1 rounded-[2px] bg-tech" />
              <span className="h-2.5 w-1 rounded-[2px] bg-nontech" />
            </span>
          </span>
          <span className="hidden text-[14.5px] font-semibold tracking-[-0.01em] text-ink sm:block">
            FocusPrep
          </span>
        </button>

        <span aria-hidden="true" className="hidden h-5 w-px bg-line sm:block" />

        <nav aria-label="Primary">
          <div className="flex items-center rounded-lg border border-line bg-deck p-0.5">
            <NavButton
              active={view === "focus"}
              onClick={() => setView("focus")}
              icon={<Crosshair size={13} />}
              label="Focus"
            />
            <NavButton
              active={view === "roadmap"}
              onClick={() => setView("roadmap")}
              icon={<MapIcon size={13} />}
              label="Roadmap"
            />
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {settings.deadlineEnabled ? (
            <button
              type="button"
              onClick={onOpenSettings}
              className="hidden h-8 items-center gap-2 rounded-lg border border-line bg-panel px-2.5 text-left transition-colors duration-150 hover:bg-hover lg:flex"
              title="Deadline settings"
            >
              <Target size={13} className="shrink-0 text-faint" />
              <span className="max-w-[168px] truncate text-[11.5px] text-muted xl:max-w-[220px]">
                {settings.targetRole || "Set a target"}
              </span>
              <span aria-hidden="true" className="h-3.5 w-px bg-line-strong" />
              <span className="whitespace-nowrap font-mono text-[11px] tabular-nums text-ink">
                {deadlineLabel(settings.targetDate)}
              </span>
              <span
                aria-hidden="true"
                className="h-1 w-9 overflow-hidden rounded-full bg-line-strong"
              >
                <span
                  className="block h-full rounded-full bg-tech"
                  style={{ width: `${weekProgress}%` }}
                />
              </span>
              <span className="whitespace-nowrap font-mono text-[11px] tabular-nums text-faint">
                {formatHoursValue(week)}/{formatGoal(settings.weeklyHourGoal)}h
              </span>
            </button>
          ) : null}

          {days !== null && days <= 7 ? (
            <span
              className="hidden items-center gap-1.5 rounded-lg border border-nontech/25 bg-nontech/10 px-2 py-1 text-[11px] font-medium text-nontech md:flex lg:hidden"
              title="Deadline approaching"
            >
              <Target size={12} />
              {deadlineLabel(settings.targetDate)}
            </span>
          ) : null}

          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenSwap}
            title="Swap focus pillars"
            aria-label="Swap focus pillars"
            className="px-2 md:px-2.5"
          >
            <Repeat2 size={14} />
            <span className="hidden md:inline">Swap</span>
          </Button>

          <Button
            variant="ghost"
            size="iconSm"
            onClick={onOpenSettings}
            aria-label="Open settings"
            title="Settings"
          >
            <Settings2 size={16} />
          </Button>
        </div>
      </div>
    </header>
  );
}

function NavButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11.5px] font-medium transition-colors duration-150 ${
        active
          ? "bg-raised text-ink"
          : "text-muted hover:text-ink"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
