import { useEffect, useRef, useState } from "react";
import { Repeat2 } from "lucide-react";
import type { Lane } from "../types";
import { activeFocusCount, buildFinding } from "../lib/domain";
import { formatDayHeading } from "../lib/date";
import { useStore } from "../store/store";
import { PillarSlot } from "./PillarSlot";
import { Button, Kbd } from "./ui";

export function FocusView({ onOpenSwap }: { onOpenSwap: () => void }) {
  const { state } = useStore();
  const [flash, setFlash] = useState<Lane | null>(null);
  const flashTimer = useRef<number | null>(null);
  const active = activeFocusCount(state);
  const finding = buildFinding(state);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.repeat ||
        (event.key !== "1" && event.key !== "2")
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;

      const lane: Lane =
        event.key === "1" ? "technical" : "non_technical";
      setFlash(lane);
      if (flashTimer.current !== null) {
        window.clearTimeout(flashTimer.current);
      }
      flashTimer.current = window.setTimeout(() => setFlash(null), 1200);
      const node = document.getElementById(`slot-${lane}`);
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      node?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "center",
      });
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (flashTimer.current !== null) {
        window.clearTimeout(flashTimer.current);
      }
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-2 pt-7 sm:px-6 sm:pt-8 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11.5px] text-faint">
            <span>{formatDayHeading()}</span>
            <span aria-hidden="true">·</span>
            <span>{active}/2 focus slots filled</span>
          </div>
          <h1 className="mt-1.5 text-[26px] font-semibold leading-tight tracking-[-0.025em] text-ink">
            Today
          </h1>
          <p className="mt-1.5 max-w-[760px] text-[12.5px] leading-5 text-muted">
            {finding}
          </p>
        </div>
        <Button variant="secondary" onClick={onOpenSwap}>
          <Repeat2 size={14} />
          Swap pillars
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <PillarSlot
          lane="technical"
          flash={flash === "technical"}
          onOpenSwap={onOpenSwap}
        />
        <PillarSlot
          lane="non_technical"
          flash={flash === "non_technical"}
          onOpenSwap={onOpenSwap}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-faint">
        <span className="flex items-center gap-1.5">
          <Kbd>Space</Kbd>
          start / pause the block
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>1</Kbd>
          <Kbd>2</Kbd>
          jump to a focus slot
        </span>
        <span className="hidden items-center gap-1.5 sm:flex">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-emerald/70"
          />
          every change saves locally
        </span>
      </div>
    </div>
  );
}
