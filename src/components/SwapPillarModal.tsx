import { Check, Plus } from "lucide-react";
import type { Lane, Pillar } from "../types";
import {
  itemsForPillar,
  laneLabel,
  pillarStats,
  pillarTypeLabel,
} from "../lib/domain";
import { formatMinutes, pluralize } from "../lib/format";
import { cn } from "../lib/utils";
import { useStore } from "../store/store";
import { Button, Chip, LaneDot, Modal } from "./ui";

export function SwapPillarModal({
  open,
  onClose,
  onOpenAddPillar,
}: {
  open: boolean;
  onClose: () => void;
  onOpenAddPillar: () => void;
}) {
  const { state, swapInPillar, clearFocus } = useStore();
  const activeTechnical = state.activeFocus.technicalPillarId;
  const activeNonTechnical = state.activeFocus.nonTechnicalPillarId;

  const groups: Array<{
    lane: Lane;
    activeId: string | null;
    pillars: Pillar[];
  }> = [
    {
      lane: "technical",
      activeId: activeTechnical,
      pillars: state.pillars
        .filter((pillar) => pillar.lane === "technical")
        .sort((a, b) => a.stage - b.stage),
    },
    {
      lane: "non_technical",
      activeId: activeNonTechnical,
      pillars: state.pillars
        .filter((pillar) => pillar.lane === "non_technical")
        .sort((a, b) => a.stage - b.stage),
    },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Swap pillars"
      description="One technical and one non-technical pillar can hold a focus slot. Swapping keeps every logged minute and checkmark."
      size="lg"
      footer={
        <>
          <Button
            variant="secondary"
            onClick={() => {
              onClose();
              onOpenAddPillar();
            }}
          >
            <Plus size={14} />
            New pillar
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Done
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {groups.map((group) => {
          const activePillar = group.pillars.find(
            (pillar) => pillar.id === group.activeId,
          );
          return (
            <section key={group.lane}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-px w-4",
                      group.lane === "technical" ? "bg-tech" : "bg-nontech",
                    )}
                  />
                  <h3 className="text-[12px] font-medium text-ink">
                    {laneLabel(group.lane)}
                  </h3>
                  <span className="text-[11px] text-faint">
                    {pluralize(group.pillars.length, "pillar")}
                  </span>
                </div>
                {activePillar ? (
                  <button
                    type="button"
                    onClick={() => clearFocus(group.lane)}
                    className="text-[11px] text-faint transition-colors hover:text-rose"
                  >
                    Clear slot
                  </button>
                ) : null}
              </div>

              <div className="mt-2 space-y-1.5">
                {group.pillars.map((pillar) => {
                  const active = pillar.id === group.activeId;
                  const stats = pillarStats(pillar.id, state.items);
                  const count = itemsForPillar(state.items, pillar.id).length;
                  const content = (
                    <>
                      <span className="mt-0.5">
                        <LaneDot lane={group.lane} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-[12.5px] font-medium text-ink">
                            {pillar.title}
                          </span>
                          {active ? (
                            <Chip
                              tone={
                                group.lane === "technical"
                                  ? "tech"
                                  : "nontech"
                              }
                              className="h-[18px] px-1.5"
                            >
                              In focus
                            </Chip>
                          ) : null}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-faint">
                          <span>Stage {pillar.stage}</span>
                          <span aria-hidden="true">·</span>
                          <span>{pillarTypeLabel(pillar.type)}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {stats.done}/{pluralize(count, "item")}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatMinutes(stats.minutes)}
                          </span>
                        </span>
                      </span>
                      {active ? (
                        <Check size={14} className="mt-0.5 shrink-0 text-tech" />
                      ) : (
                        <span className="shrink-0 text-[11px] font-medium text-muted">
                          Swap in
                        </span>
                      )}
                    </>
                  );

                  if (active) {
                    return (
                      <div
                        key={pillar.id}
                        aria-current="true"
                        className={cn(
                          "flex items-start gap-2.5 rounded-lg border px-3 py-2.5",
                          group.lane === "technical"
                            ? "border-tech/25 bg-tech/[0.06]"
                            : "border-nontech/25 bg-nontech/[0.06]",
                        )}
                      >
                        {content}
                      </div>
                    );
                  }

                  return (
                    <button
                      key={pillar.id}
                      type="button"
                      onClick={() => {
                        swapInPillar(pillar.id);
                        onClose();
                      }}
                      className="flex w-full items-start gap-2.5 rounded-lg border border-line bg-panel px-3 py-2.5 text-left transition-colors duration-150 hover:border-line-strong hover:bg-hover"
                    >
                      {content}
                    </button>
                  );
                })}
                {group.pillars.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-line-strong px-3 py-4 text-[11.5px] text-faint">
                    No {laneLabel(group.lane).toLowerCase()} pillars yet.
                    Create one to open the lane.
                  </p>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </Modal>
  );
}
