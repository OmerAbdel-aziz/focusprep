import type { ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flag,
  Info,
  Plus,
} from "lucide-react";
import type {
  AppState,
  Confidence,
  Pillar,
  PillarStats,
  StageId,
} from "../types";
import {
  STAGES,
  buildNudges,
  laneLabel,
  laneStats,
  overallStats,
  pillarStats,
  pillarTypeLabel,
  recentSessions,
  sessionItemTitle,
  stageStats,
  weekMinutes,
  type NudgeTone,
} from "../lib/domain";
import {
  daysUntil,
  deadlineLabel,
  formatSessionWhen,
  formatTargetDate,
  isSameLocalDay,
  startOfWeek,
} from "../lib/date";
import {
  formatGoal,
  formatHoursValue,
  formatMinutes,
  pluralize,
} from "../lib/format";
import { cn } from "../lib/utils";
import { useStore } from "../store/store";
import {
  Button,
  Chip,
  LaneDot,
  Progress,
} from "./ui";

const weekdayNarrow = new Intl.DateTimeFormat("en-US", {
  weekday: "narrow",
});

interface WeekDay {
  label: string;
  dayNumber: number;
  technical: number;
  nonTechnical: number;
  total: number;
  isToday: boolean;
}

export function RoadmapView({
  onOpenAddPillar,
  onOpenSettings,
}: {
  onOpenAddPillar: () => void;
  onOpenSettings: () => void;
}) {
  const { state, swapInPillar } = useStore();
  const { settings } = state;
  const overall = overallStats(state);
  const lanes = laneStats(state);
  const week = weekMinutes(state);
  const nudges = buildNudges(state);
  const recent = recentSessions(state, 6);
  const deadlineDays = settings.deadlineEnabled
    ? daysUntil(settings.targetDate)
    : null;
  const totalMinutes =
    lanes.technical.minutes + lanes.non_technical.minutes;

  const weekStart = startOfWeek();
  const weekDays: WeekDay[] = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(date.getDate() + index);
    const sessions = state.sessions.filter((session) =>
      isSameLocalDay(session.endedAt, date),
    );
    const technical = sessions
      .filter((session) => session.lane === "technical")
      .reduce((sum, session) => sum + session.actualMinutes, 0);
    const nonTechnical = sessions
      .filter((session) => session.lane === "non_technical")
      .reduce((sum, session) => sum + session.actualMinutes, 0);
    return {
      label: weekdayNarrow.format(date),
      dayNumber: date.getDate(),
      technical,
      nonTechnical,
      total: technical + nonTechnical,
      isToday: isSameLocalDay(date.toISOString()),
    };
  });
  const maxDayMinutes = Math.max(1, ...weekDays.map((day) => day.total));

  const stageData = STAGES.map((stage) => ({
    ...stage,
    stats: stageStats(stage.id, state.pillars, state.items),
    pillars: state.pillars.filter((pillar) => pillar.stage === stage.id),
  }));

  const byPillar = state.pillars
    .map((pillar) => ({
      pillar,
      stats: pillarStats(pillar.id, state.items),
    }))
    .sort(
      (a, b) =>
        b.stats.minutes - a.stats.minutes || a.pillar.stage - b.pillar.stage,
    );
  const maxMinutes = Math.max(1, ...byPillar.map((row) => row.stats.minutes));

  const deadlineValue = !settings.deadlineEnabled
    ? "Off"
    : deadlineDays === null
      ? "—"
      : deadlineDays > 0
        ? `${deadlineDays}d`
        : deadlineDays === 0
          ? "Today"
          : `${Math.abs(deadlineDays)}d`;
  const deadlineSuffix = !settings.deadlineEnabled
    ? "no target"
    : deadlineDays === null
      ? "set a date"
      : deadlineDays > 0
        ? "to target"
        : deadlineDays === 0
          ? "target today"
          : "overdue";

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-2 pt-7 sm:px-6 sm:pt-8 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-ink">
            Roadmap &amp; analytics
          </h1>
          <p className="mt-1.5 max-w-[720px] text-[12.5px] leading-5 text-muted">
            {`Four stages, ${pluralize(state.pillars.length, "pillar")}, ${pluralize(state.items.length, "item")}. Only two ever hold a focus slot.`}
          </p>
        </div>
        <Button variant="secondary" onClick={onOpenAddPillar}>
          <Plus size={14} />
          Add pillar
        </Button>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-line bg-line">
        <div className="grid grid-cols-2 gap-px sm:grid-cols-4">
          <Metric
            label="Invested"
            value={formatMinutes(overall.minutes)}
            suffix="all time"
            lead
          />
          <Metric
            label="This week"
            value={formatHoursValue(week)}
            suffix={`/ ${formatGoal(settings.weeklyHourGoal)}h`}
          />
          <Metric
            label="Roadmap"
            value={`${overall.percent}%`}
            suffix={`${overall.done} of ${pluralize(overall.total, "item")}`}
          />
          <Metric
            label="Deadline"
            value={deadlineValue}
            suffix={deadlineSuffix}
            tone={
              settings.deadlineEnabled && deadlineDays !== null
                ? deadlineDays < 0
                  ? "bad"
                  : deadlineDays <= 7
                    ? "warn"
                    : "default"
                : "muted"
            }
            title={
              settings.deadlineEnabled
                ? `${settings.targetRole} · ${formatTargetDate(settings.targetDate)}`
                : "Deadline mode is off"
            }
          />
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-ink">
            Stages
          </h2>
          <p className="mt-0.5 text-[11.5px] text-faint">
            Work the active slot first; the backlog keeps its place and its
            minutes.
          </p>
        </div>
        <span className="text-[11px] text-faint">
          {pluralize(state.pillars.length, "pillar")} ·{" "}
          {pluralize(state.items.length, "item")}
        </span>
      </div>

      <div className="relative mt-4">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-[5px] hidden h-px bg-line xl:block"
        />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4 xl:gap-4">
          {stageData.map((stage) => (
            <StageColumn
              key={stage.id}
              stageId={stage.id}
              name={stage.name}
              blurb={stage.blurb}
              stats={stage.stats}
              pillars={stage.pillars}
              activeTechnicalId={state.activeFocus.technicalPillarId}
              activeNonTechnicalId={
                state.activeFocus.nonTechnicalPillarId
              }
              onSwap={swapInPillar}
            />
          ))}
        </div>
      </div>

      <section aria-labelledby="balance-heading" className="mt-10 border-t border-line pt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="balance-heading"
              className="text-[18px] font-semibold tracking-[-0.015em] text-ink"
            >
              Balance
            </h2>
            <p className="mt-1 text-[11.5px] text-faint">
              Where the hours actually went, and what needs attention next.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <BalancePanel
            technical={lanes.technical.minutes}
            nonTechnical={lanes.non_technical.minutes}
            technicalDone={lanes.technical.done}
            technicalTotal={lanes.technical.total}
            nonTechnicalDone={lanes.non_technical.done}
            nonTechnicalTotal={lanes.non_technical.total}
            total={totalMinutes}
          />
          <PacingPanel
            nudges={nudges}
            deadlineOn={settings.deadlineEnabled}
            deadlineText={
              settings.deadlineEnabled
                ? `${formatTargetDate(settings.targetDate)} · ${deadlineLabel(settings.targetDate)}`
                : "Deadline mode off"
            }
            weekDays={weekDays}
            maxDayMinutes={maxDayMinutes}
            onOpenSettings={onOpenSettings}
          />
          <PillarHoursPanel
            rows={byPillar}
            maxMinutes={maxMinutes}
          />
          <RecentBlocksPanel
            sessions={recent}
            totalSessions={state.sessions.length}
            state={state}
          />
        </div>
      </section>
    </div>
  );
}

function Metric({
  label,
  value,
  suffix,
  tone = "default",
  lead = false,
  title,
}: {
  label: string;
  value: string;
  suffix: string;
  tone?: "default" | "warn" | "bad" | "muted";
  lead?: boolean;
  title?: string;
}) {
  return (
    <div className="bg-panel px-4 py-3.5" title={title}>
      <div className="text-[11px] text-faint">{label}</div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span
          className={cn(
            "font-mono leading-none tabular-nums tracking-[-0.02em]",
            lead ? "text-[26px]" : "text-[22px]",
            tone === "bad"
              ? "text-rose"
              : tone === "warn"
                ? "text-nontech"
                : tone === "muted"
                  ? "text-faint"
                  : "text-ink",
          )}
        >
          {value}
        </span>
        <span className="text-[11px] leading-4 text-faint">{suffix}</span>
      </div>
    </div>
  );
}

function StageColumn({
  stageId,
  name,
  blurb,
  stats,
  pillars,
  activeTechnicalId,
  activeNonTechnicalId,
  onSwap,
}: {
  stageId: StageId;
  name: string;
  blurb: string;
  stats: PillarStats;
  pillars: Pillar[];
  activeTechnicalId: string | null;
  activeNonTechnicalId: string | null;
  onSwap: (pillarId: string) => void;
}) {
  return (
    <section aria-labelledby={`stage-${stageId}-heading`} className="min-w-0">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="relative z-10 size-[11px] rounded-full border-2 border-base bg-line-strong"
        />
        <span className="text-[11px] text-faint">Stage {stageId}</span>
        <span className="ml-auto font-mono text-[11px] tabular-nums text-faint">
          {formatMinutes(stats.minutes)}
        </span>
      </div>
      <h3
        id={`stage-${stageId}-heading`}
        className="mt-1.5 text-[15px] font-semibold leading-5 tracking-[-0.01em] text-ink"
      >
        {name}
      </h3>
      <div className="mt-2 flex items-center gap-2">
        <Progress
          value={stats.percent}
          tone="ink"
          className="h-1 flex-1"
          label={`${name} completion`}
        />
        <span className="font-mono text-[11px] tabular-nums text-faint">
          {stats.percent}%
        </span>
      </div>
      <p className="mt-1.5 text-[11px] leading-4 text-faint">{blurb}</p>

      <div className="mt-3 space-y-2.5">
        {pillars.map((pillar) => {
          const active =
            pillar.id === activeTechnicalId ||
            pillar.id === activeNonTechnicalId;
          return (
            <PillarCard
              key={pillar.id}
              pillar={pillar}
              active={active}
              onSwap={() => onSwap(pillar.id)}
            />
          );
        })}
        {pillars.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong px-3 py-4 text-[11px] text-faint">
            No pillar in this stage yet.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function PillarCard({
  pillar,
  active,
  onSwap,
}: {
  pillar: Pillar;
  active: boolean;
  onSwap: () => void;
}) {
  const { state } = useStore();
  const stats = pillarStats(pillar.id, state.items);
  const complete = stats.total > 0 && stats.done === stats.total;
  const status = active ? "In focus" : complete ? "Complete" : "Queued";
  const laneTone = pillar.lane === "technical" ? "tech" : "nontech";

  return (
    <article
      className={cn(
        "rounded-xl border bg-panel p-3 transition-colors duration-150",
        active
          ? pillar.lane === "technical"
            ? "border-tech/35"
            : "border-nontech/35"
          : "border-line hover:border-line-strong",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-faint">
          <LaneDot lane={pillar.lane} />
          <span className="truncate">{pillarTypeLabel(pillar.type)}</span>
        </div>
        <Chip
          tone={
            active ? laneTone : complete ? "emerald" : "neutral"
          }
          className="h-[18px] shrink-0 px-1.5"
        >
          {status}
        </Chip>
      </div>

      <h4 className="mt-2 min-h-[38px] text-[14.5px] font-medium leading-[1.35] tracking-[-0.005em] text-ink">
        {pillar.title}
      </h4>

      <div className="flex items-end justify-between gap-2">
        <span className="font-mono text-[13px] tabular-nums text-ink">
          {formatMinutes(stats.minutes)}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-faint">
          {stats.percent}%
        </span>
      </div>
      <Progress
        value={stats.percent}
        tone={laneTone}
        className="mt-1.5 h-1"
        label={`${pillar.title} completion`}
      />

      <div className="mt-2.5 flex min-h-[24px] items-center justify-between gap-2">
        <span className="text-[11px] text-faint">
          {stats.done}/{pluralize(stats.total, "item")}
        </span>
        {active ? null : (
          <button
            type="button"
            onClick={onSwap}
            title={`Swap ${pillar.title} into the ${laneLabel(pillar.lane).toLowerCase()} slot`}
            className="inline-flex h-6 items-center gap-1 rounded px-1 text-[11px] font-medium text-muted transition-colors hover:text-ink"
          >
            Swap in
            <ArrowRight size={11} />
          </button>
        )}
      </div>
    </article>
  );
}

function BalancePanel({
  technical,
  nonTechnical,
  technicalDone,
  technicalTotal,
  nonTechnicalDone,
  nonTechnicalTotal,
  total,
}: {
  technical: number;
  nonTechnical: number;
  technicalDone: number;
  technicalTotal: number;
  nonTechnicalDone: number;
  nonTechnicalTotal: number;
  total: number;
}) {
  const techPct = total > 0 ? Math.round((technical / total) * 100) : 0;
  const nonTechPct = total > 0 ? 100 - techPct : 0;
  const note =
    total === 0
      ? "No time logged yet. One 25-minute block is enough to set the baseline."
      : nonTechnical === 0
        ? "The non-technical lane is still at zero. Behavioral rounds are a lane, not an afterthought."
        : technical === 0
          ? "The technical lane is still at zero. The hard rounds need actual reps."
          : techPct >= 80
            ? "Technical work is carrying the week; the non-technical lane is being starved."
            : techPct <= 20
              ? "The human lane is ahead of the technical lane. Put a drill back on the board."
              : "Both lanes are carrying real time. This is the balance the 1+1 rule is for.";

  return (
    <Panel className="h-full">
      <PanelHeader title="Time balance" meta="All time" />
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] text-faint">
            <LaneDot lane="technical" />
            Technical
          </div>
          <div className="mt-1 font-mono text-[26px] leading-none tabular-nums tracking-[-0.02em] text-ink">
            {techPct}%
          </div>
          <div className="mt-1.5 text-[11px] text-faint">
            {formatMinutes(technical)}
            <span className="text-faint/80">
              {" "}
              · {technicalDone}/{technicalTotal} items
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-1.5 text-[11px] text-faint">
            <LaneDot lane="non_technical" />
            Non-technical
          </div>
          <div className="mt-1 font-mono text-[26px] leading-none tabular-nums tracking-[-0.02em] text-ink">
            {nonTechPct}%
          </div>
          <div className="mt-1.5 text-[11px] text-faint">
            {formatMinutes(nonTechnical)}
            <span className="text-faint/80">
              {" "}
              · {nonTechnicalDone}/{nonTechnicalTotal} items
            </span>
          </div>
        </div>
      </div>

      <div
        className="mt-4 flex h-2 gap-[2px] overflow-hidden rounded-full bg-line/60"
        role="img"
        aria-label={`Technical ${techPct} percent, non-technical ${nonTechPct} percent`}
      >
        {techPct > 0 ? (
          <div
            className="h-full bg-tech transition-[width] duration-500"
            style={{ width: `${techPct}%` }}
          />
        ) : null}
        {nonTechPct > 0 ? (
          <div
            className="h-full bg-nontech transition-[width] duration-500"
            style={{ width: `${nonTechPct}%` }}
          />
        ) : null}
      </div>

      <p className="mt-auto pt-4 text-[11.5px] leading-5 text-muted">
        {note}
      </p>
    </Panel>
  );
}

function PacingPanel({
  nudges,
  deadlineOn,
  deadlineText,
  weekDays,
  maxDayMinutes,
  onOpenSettings,
}: {
  nudges: ReturnType<typeof buildNudges>;
  deadlineOn: boolean;
  deadlineText: string;
  weekDays: WeekDay[];
  maxDayMinutes: number;
  onOpenSettings: () => void;
}) {
  return (
    <Panel className="h-full lg:col-span-2">
      <PanelHeader title="Pacing check" meta={deadlineText} />
      <div className="mt-3">
        {nudges.map((nudge, index) => (
          <div
            key={nudge.id}
            className={cn(
              "flex items-start gap-2.5 border-t border-line/60 py-2.5",
              index === 0 && "border-t-0 pt-0.5",
            )}
          >
            <NudgeIcon tone={nudge.tone} />
            <p className="text-[12px] leading-5 text-muted">{nudge.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 border-t border-line/60 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-faint">Week rhythm</span>
          <div className="flex items-center gap-3 text-[11px] text-faint">
            <span className="flex items-center gap-1">
              <LaneDot lane="technical" />
              Technical
            </span>
            <span className="flex items-center gap-1">
              <LaneDot lane="non_technical" />
              Non-technical
            </span>
          </div>
        </div>
        <div
          className="mt-2.5 grid grid-cols-7 gap-1.5"
          aria-label="Focus minutes by day this week"
        >
          {weekDays.map((day) => {
            const height =
              day.total > 0
                ? Math.max(8, (day.total / maxDayMinutes) * 100)
                : 0;
            const techShare =
              day.total > 0 ? (day.technical / day.total) * 100 : 0;
            return (
              <div
                key={`${day.label}-${day.dayNumber}`}
                className="flex min-w-0 flex-col items-center gap-1.5"
                title={`${day.label} ${day.dayNumber}: ${formatMinutes(day.total)}`}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-px w-full max-w-[24px]",
                    day.isToday ? "bg-tech" : "bg-transparent",
                  )}
                />
                <div
                  role="img"
                  aria-label={`${day.label} ${day.dayNumber}: ${formatMinutes(day.total)}`}
                  className="relative flex h-11 w-full max-w-[24px] flex-col justify-end overflow-hidden rounded-[3px] bg-line/45"
                >
                  {day.total > 0 ? (
                    <div
                      className="flex w-full flex-col justify-end"
                      style={{ height: `${height}%` }}
                    >
                      {day.nonTechnical > 0 ? (
                        <div
                          className="w-full bg-nontech"
                          style={{ height: `${100 - techShare}%` }}
                        />
                      ) : null}
                      {day.technical > 0 ? (
                        <div
                          className="w-full bg-tech"
                          style={{ height: `${techShare}%` }}
                        />
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <span
                  className={cn(
                    "flex items-center gap-1 text-[11px]",
                    day.isToday
                      ? "font-medium text-ink"
                      : "text-faint",
                  )}
                >
                  {day.label}
                  <span className="font-mono tabular-nums">
                    {day.dayNumber}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {!deadlineOn ? (
        <div className="mt-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onOpenSettings}
            className="-ml-2"
          >
            Set a target date
            <ArrowRight size={12} />
          </Button>
        </div>
      ) : null}
    </Panel>
  );
}

function NudgeIcon({ tone }: { tone: NudgeTone }) {
  if (tone === "bad") {
    return <Flag size={14} className="mt-0.5 shrink-0 text-rose" />;
  }
  if (tone === "warn") {
    return (
      <AlertTriangle size={14} className="mt-0.5 shrink-0 text-nontech" />
    );
  }
  if (tone === "good") {
    return (
      <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald" />
    );
  }
  return <Info size={14} className="mt-0.5 shrink-0 text-faint" />;
}

function PillarHoursPanel({
  rows,
  maxMinutes,
}: {
  rows: Array<{ pillar: Pillar; stats: PillarStats }>;
  maxMinutes: number;
}) {
  return (
    <Panel className="h-full lg:col-span-2">
      <PanelHeader title="Hours by pillar" meta="All time" />
      <div className="mt-3">
        {rows.map(({ pillar, stats }) => {
          const ratio = stats.minutes > 0 ? stats.minutes / maxMinutes : 0;
          return (
            <div key={pillar.id} className="py-[5px]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <LaneDot lane={pillar.lane} />
                  <span className="truncate text-[11.5px] text-muted">
                    {pillar.title}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink">
                  {formatMinutes(stats.minutes)}
                </span>
              </div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-line/60">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-500",
                    pillar.lane === "technical" ? "bg-tech" : "bg-nontech",
                  )}
                  style={{ width: `${ratio * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function RecentBlocksPanel({
  sessions,
  totalSessions,
  state,
}: {
  sessions: ReturnType<typeof recentSessions>;
  totalSessions: number;
  state: AppState;
}) {
  return (
    <Panel className="h-full">
      <PanelHeader
        title="Recent blocks"
        meta={`${totalSessions} total`}
      />
      {sessions.length === 0 ? (
        <div className="mt-3 flex min-h-[210px] flex-col items-center justify-center rounded-lg border border-dashed border-line-strong px-4 text-center">
          <p className="text-[11.5px] leading-5 text-faint">
            No blocks logged yet. The timer at the bottom starts the first one.
          </p>
        </div>
      ) : (
        <div className="mt-2">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="flex min-h-[38px] items-center gap-2.5 border-t border-line/60 py-2 first:border-t-0"
            >
              <LaneDot lane={session.lane} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11.5px] text-ink">
                  {sessionItemTitle(state, session.itemId)}
                </div>
                <div className="mt-0.5 text-[11px] text-faint">
                  {formatSessionWhen(session.endedAt)}
                </div>
              </div>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted">
                {session.actualMinutes}m
              </span>
              <span className="flex w-4 shrink-0 justify-end">
                <ConfidenceMark confidence={session.confidence} />
              </span>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

function ConfidenceMark({
  confidence,
}: {
  confidence?: Confidence;
}) {
  if (!confidence) {
    return (
      <span
        className="text-[11px] text-faint"
        title="No confidence recorded"
      >
        —
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={confidence === "solid" ? "Solid" : "Needs review"}
      title={confidence === "solid" ? "Solid" : "Needs review"}
      className={cn(
        "size-1.5 shrink-0 rounded-full",
        confidence === "solid" ? "bg-emerald" : "bg-rose",
      )}
    />
  );
}

function Panel({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col rounded-xl border border-line bg-panel p-4",
        className,
      )}
    >
      {children}
    </div>
  );
}

function PanelHeader({
  title,
  meta,
}: {
  title: string;
  meta: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <h3 className="text-[14px] font-medium text-ink">{title}</h3>
      <span className="text-right text-[11px] text-faint">{meta}</span>
    </div>
  );
}
