import { useEffect, useState } from "react";
import { CheckCircle2, Crosshair, MessageSquareText } from "lucide-react";
import type { Lane } from "../types";
import {
  itemsForPillar,
  laneLabel,
  pillarStats,
  stageName,
} from "../lib/domain";
import { formatMinutes } from "../lib/format";
import { cn } from "../lib/utils";
import { useStore } from "../store/store";
import { AddItemRow } from "./AddItemRow";
import { ItemRow } from "./ItemRow";
import { Button, Kbd, Progress } from "./ui";

export function PillarSlot({
  lane,
  flash,
  onOpenSwap,
}: {
  lane: Lane;
  flash: boolean;
  onOpenSwap: () => void;
}) {
  const { state, timer } = useStore();
  const pillarId =
    lane === "technical"
      ? state.activeFocus.technicalPillarId
      : state.activeFocus.nonTechnicalPillarId;
  const pillar = state.pillars.find((candidate) => candidate.id === pillarId);
  const items = pillar ? itemsForPillar(state.items, pillar.id) : [];
  const stats = pillar ? pillarStats(pillar.id, state.items) : null;
  const complete = Boolean(stats && stats.total > 0 && stats.done === stats.total);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const laneTone = lane === "technical" ? "tech" : "nontech";

  useEffect(() => {
    setExpandedId(null);
  }, [pillar?.id]);

  if (!pillar) {
    return (
      <section
        id={`slot-${lane}`}
        className={cn(
          "min-w-0 scroll-mt-24 rounded-xl transition-shadow duration-300",
          flash
            ? lane === "technical"
              ? "ring-1 ring-tech/40 ring-offset-2 ring-offset-base"
              : "ring-1 ring-nontech/40 ring-offset-2 ring-offset-base"
            : "",
        )}
      >
        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-panel/35 px-6 py-12 text-center">
          <span className="flex size-9 items-center justify-center rounded-lg border border-line-strong bg-panel text-faint">
            {lane === "technical" ? (
              <Crosshair size={17} />
            ) : (
              <MessageSquareText size={17} />
            )}
          </span>
          <h2 className="mt-3 text-[14px] font-medium text-ink">
            No {laneLabel(lane).toLowerCase()} pillar in focus
          </h2>
          <p className="mt-1 max-w-[290px] text-[12px] leading-5 text-muted">
            Pick one from the roadmap backlog. Swapping keeps every logged
            minute and checkmark.
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={onOpenSwap}
          >
            Choose pillar
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section
      id={`slot-${lane}`}
      className={cn(
        "min-w-0 scroll-mt-24 rounded-xl transition-shadow duration-300",
        flash
          ? lane === "technical"
            ? "ring-1 ring-tech/40 ring-offset-2 ring-offset-base"
            : "ring-1 ring-nontech/40 ring-offset-2 ring-offset-base"
          : "",
      )}
    >
      <div className="overflow-hidden rounded-xl border border-line bg-panel">
        <div className="px-[18px] pb-3.5 pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  "h-px w-4 shrink-0",
                  lane === "technical" ? "bg-tech" : "bg-nontech",
                )}
              />
              <span className="whitespace-nowrap text-[11.5px] font-medium text-muted">
                {laneLabel(lane)} focus
              </span>
              <span className="ml-0.5 hidden sm:inline-flex">
                <Kbd>{lane === "technical" ? "1" : "2"}</Kbd>
              </span>
            </div>
            <span className="truncate text-[11px] text-faint">
              Stage {pillar.stage} · {stageName(pillar.stage)}
            </span>
          </div>

          <div className="mt-2 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[18px] font-semibold leading-6 tracking-[-0.01em] text-ink">
                {pillar.title}
              </h2>
              {pillar.description ? (
                <p
                  className="mt-1 line-clamp-2 text-[11.5px] leading-4 text-muted"
                  title={pillar.description}
                >
                  {pillar.description}
                </p>
              ) : null}
            </div>
            <div className="shrink-0 text-right">
              <div className="font-mono text-[13px] tabular-nums text-ink">
                {formatMinutes(stats?.minutes ?? 0)}
              </div>
              <div className="mt-0.5 text-[11px] text-faint">invested</div>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2.5">
            <Progress
              value={stats?.percent ?? 0}
              tone={laneTone}
              className="h-1 flex-1"
              label={`${pillar.title} completion`}
            />
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-faint">
              {stats?.done ?? 0}/{stats?.total ?? 0} · {stats?.percent ?? 0}%
            </span>
          </div>

          {complete ? (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald/20 bg-emerald/5 px-2.5 py-2">
              <CheckCircle2 size={13} className="shrink-0 text-emerald" />
              <span className="min-w-0 text-[11.5px] text-emerald">
                Pillar complete — every item checked.
              </span>
              <button
                type="button"
                onClick={onOpenSwap}
                className="ml-auto shrink-0 text-[11px] font-medium text-emerald/80 transition-colors hover:text-emerald"
              >
                Swap in next
              </button>
            </div>
          ) : null}
        </div>

        <div className="border-t border-line/70 px-1.5">
          {items.length > 0 ? (
            <div className="py-1">
              {items.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  lane={lane}
                  selected={timer.itemId === item.id}
                  expanded={expandedId === item.id}
                  onToggleExpanded={(id) =>
                    setExpandedId((current) => (current === id ? null : id))
                  }
                />
              ))}
            </div>
          ) : (
            <p className="px-2.5 py-4 text-[11.5px] text-faint">
              No items yet. Add the first one below.
            </p>
          )}
        </div>

        <AddItemRow pillar={pillar} items={items} />
      </div>
    </section>
  );
}
