import { useEffect, useState } from "react";
import { useStore } from "./store/store";
import { TopBar } from "./components/TopBar";
import { FocusView } from "./components/FocusView";
import { RoadmapView } from "./components/RoadmapView";
import { PomodoroDock } from "./components/PomodoroDock";
import { SwapPillarModal } from "./components/SwapPillarModal";
import { AddPillarModal } from "./components/AddPillarModal";
import { SettingsDrawer } from "./components/SettingsDrawer";
import { FocusModeOverlay } from "./components/FocusModeOverlay";
import { Toasts } from "./components/Toasts";

export default function App() {
  const { view, toggleTimer, focusMode } = useStore();
  const [swapOpen, setSwapOpen] = useState(false);
  const [addPillarOpen, setAddPillarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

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
          'input, textarea, select, button, a, [contenteditable="true"]',
        )
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      toggleTimer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleTimer]);

  const openSwap = () => {
    setSettingsOpen(false);
    setAddPillarOpen(false);
    setSwapOpen(true);
  };
  const openAddPillar = () => {
    setSettingsOpen(false);
    setSwapOpen(false);
    setAddPillarOpen(true);
  };
  const openSettings = () => {
    setSwapOpen(false);
    setAddPillarOpen(false);
    setSettingsOpen(true);
  };

  return (
    <div className="min-h-dvh bg-base">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-panel focus:px-3 focus:py-2 focus:text-[12px] focus:text-ink"
      >
        Skip to content
      </a>

      <TopBar onOpenSwap={openSwap} onOpenSettings={openSettings} />

      <main id="main" className="pb-[230px] lg:pb-[170px]">
        {view === "focus" ? (
          <FocusView onOpenSwap={openSwap} />
        ) : (
          <RoadmapView
            onOpenAddPillar={openAddPillar}
            onOpenSettings={openSettings}
          />
        )}
      </main>

      <PomodoroDock />

      <SwapPillarModal
        open={swapOpen}
        onClose={() => setSwapOpen(false)}
        onOpenAddPillar={openAddPillar}
      />
      <AddPillarModal
        open={addPillarOpen}
        onClose={() => setAddPillarOpen(false)}
      />
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
      {focusMode ? <FocusModeOverlay /> : null}
      <Toasts />
    </div>
  );
}
