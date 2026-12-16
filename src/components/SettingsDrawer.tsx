import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import {
  Database,
  Download,
  RotateCcw,
  Upload,
} from "lucide-react";
import type { AppState, PresetId } from "../types";
import { toDateOnly } from "../lib/date";
import {
  parseImportedState,
  serializeState,
  storageSizeLabel,
} from "../lib/storage";
import { pluralize } from "../lib/format";
import { useStore } from "../store/store";
import {
  Button,
  Divider,
  Drawer,
  Field,
  Kbd,
  NumberField,
  Segmented,
  TextInput,
  Toggle,
} from "./ui";

type ConfirmState =
  | { kind: "reset" }
  | { kind: "import"; state: AppState; fileName: string }
  | null;

export function SettingsDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    state,
    updateSettings,
    resetWorkspace,
    importWorkspace,
    notify,
  } = useStore();
  const { settings } = state;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  useEffect(() => {
    if (!open) {
      setConfirm(null);
    }
  }, [open]);

  const exportData = () => {
    const blob = new Blob([serializeState(state)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `focusprep-${toDateOnly()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify("Workspace exported as JSON.", "success");
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const text = await file.text();
    const parsed = parseImportedState(text);
    if (!parsed) {
      notify("That file is not a FocusPrep export.", "error");
      return;
    }
    setConfirm({ kind: "import", state: parsed, fileName: file.name });
  };

  const confirmAction = () => {
    if (!confirm) return;
    if (confirm.kind === "reset") {
      resetWorkspace();
    } else {
      importWorkspace(confirm.state);
    }
    setConfirm(null);
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Settings"
      description="Saved locally as you go."
      footer={
        <div className="flex items-center gap-2 text-[11px] text-faint">
          <Database size={12} className="shrink-0" />
          <span>
            {storageSizeLabel(state)} in this browser · no account, no server
          </span>
        </div>
      }
    >
      <div className="space-y-5">
        <section className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-[12.5px] font-medium text-ink">
              Deadline mode
            </h3>
            <p className="mt-0.5 text-[11px] leading-4 text-faint">
              Show a countdown and weekly pace in the top bar.
            </p>
          </div>
          <Toggle
            checked={settings.deadlineEnabled}
            onChange={(next) =>
              updateSettings({ deadlineEnabled: next })
            }
            label="Deadline mode"
          />
        </section>

        {settings.deadlineEnabled ? (
          <div className="space-y-3 border-t border-line pt-4">
            <Field label="Target role" htmlFor="settings-role">
              <TextInput
                id="settings-role"
                value={settings.targetRole}
                onChange={(event) =>
                  updateSettings({ targetRole: event.target.value })
                }
                placeholder="e.g. Applied Intuition · Founding SWE"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Target date" htmlFor="settings-date">
                <TextInput
                  id="settings-date"
                  type="date"
                  value={settings.targetDate}
                  onChange={(event) =>
                    updateSettings({ targetDate: event.target.value })
                  }
                />
              </Field>
              <Field label="Weekly goal" htmlFor="settings-goal">
                <NumberField
                  id="settings-goal"
                  value={settings.weeklyHourGoal}
                  onChange={(value) =>
                    updateSettings({ weeklyHourGoal: value })
                  }
                  min={1}
                  max={80}
                  suffix="h / wk"
                />
              </Field>
            </div>
          </div>
        ) : (
          <p className="rounded-lg border border-line bg-raised/40 px-3 py-2 text-[11px] leading-4 text-faint">
            The top-bar countdown is hidden and pacing checks pause. Logging
            still works normally.
          </p>
        )}

        <Divider className="border-t" />

        <section>
          <h3 className="text-[12.5px] font-medium text-ink">
            Focus defaults
          </h3>
          <p className="mt-0.5 text-[11px] leading-4 text-faint">
            The dock preset and how the timer opens.
          </p>
          <div className="mt-3">
            <Field label="Default preset">
              <Segmented
                ariaLabel="Default timer preset"
                value={settings.defaultPresetId}
                onChange={(value) =>
                  updateSettings({ defaultPresetId: value as PresetId })
                }
                options={[
                  { value: "25_5", label: "25/5" },
                  { value: "50_10", label: "50/10" },
                  { value: "custom", label: "Custom" },
                ]}
              />
            </Field>
          </div>
          {settings.defaultPresetId === "custom" ? (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Work block" htmlFor="settings-work">
                <NumberField
                  id="settings-work"
                  value={settings.customWorkMin}
                  onChange={(value) =>
                    updateSettings({ customWorkMin: value })
                  }
                  min={5}
                  max={180}
                  suffix="min"
                />
              </Field>
              <Field label="Break" htmlFor="settings-break">
                <NumberField
                  id="settings-break"
                  value={settings.customBreakMin}
                  onChange={(value) =>
                    updateSettings({ customBreakMin: value })
                  }
                  min={1}
                  max={60}
                  suffix="min"
                />
              </Field>
            </div>
          ) : null}

          <div className="mt-4 flex items-start justify-between gap-4 border-t border-line/60 pt-3.5">
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-ink">
                Full-screen timer on start
              </div>
              <p className="mt-0.5 text-[11px] leading-4 text-faint">
                Open the timer edge to edge when a focus block or break
                starts. Esc leaves full screen without stopping the clock.
              </p>
            </div>
            <Toggle
              checked={settings.fullscreenTimerOnStart}
              onChange={(next) =>
                updateSettings({ fullscreenTimerOnStart: next })
              }
              label="Full-screen timer on start"
            />
          </div>
        </section>

        <Divider className="border-t" />

        <section>
          <h3 className="text-[12.5px] font-medium text-ink">Data</h3>
          <p className="mt-0.5 text-[11px] leading-4 text-faint">
            Everything lives in this browser until you export it.
          </p>

          <div className="mt-3 divide-y divide-line overflow-hidden rounded-lg border border-line">
            <DataRow
              title="Export JSON"
              description="A portable copy of pillars, items and sessions."
              action={
                <Button variant="secondary" size="sm" onClick={exportData}>
                  <Download size={13} />
                  Export
                </Button>
              }
            />
            <DataRow
              title="Import JSON"
              description="Replace this workspace from a FocusPrep export."
              action={
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="sr-only"
                    onChange={handleFile}
                    tabIndex={-1}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={13} />
                    Import
                  </Button>
                </>
              }
            />
            <DataRow
              title="Reset to template"
              description="Clear sessions and restore the eight starter pillars."
              action={
                <Button
                  variant="dangerGhost"
                  size="sm"
                  onClick={() => setConfirm({ kind: "reset" })}
                >
                  <RotateCcw size={13} />
                  Reset
                </Button>
              }
            />
          </div>

          {confirm ? (
            <div className="mt-3 rounded-lg border border-rose/30 bg-rose/[0.06] p-3">
              <p className="text-[12px] font-medium text-rose">
                {confirm.kind === "reset"
                  ? "Reset this workspace?"
                  : "Replace this workspace?"}
              </p>
              <p className="mt-1 text-[11px] leading-5 text-muted">
                {confirm.kind === "reset"
                  ? "Every pillar, item and logged session is replaced by the starter template. Export a copy first if you want to keep your history."
                  : `“${confirm.fileName}” will replace ${pluralize(state.pillars.length, "pillar")}, ${pluralize(state.items.length, "item")} and ${pluralize(state.sessions.length, "session")}. This cannot be undone.`}
              </p>
              <div className="mt-3 flex items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirm(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={confirmAction}
                >
                  {confirm.kind === "reset"
                    ? "Reset workspace"
                    : "Import and replace"}
                </Button>
              </div>
            </div>
          ) : null}
        </section>

        <Divider className="border-t" />

        <section>
          <h3 className="text-[12.5px] font-medium text-ink">Shortcuts</h3>
          <div className="mt-2.5 space-y-2">
            <ShortcutRow keys={["Space"]} label="Start or pause the timer" />
            <ShortcutRow keys={["1"]} label="Jump to the technical slot" />
            <ShortcutRow
              keys={["2"]}
              label="Jump to the non-technical slot"
            />
            <ShortcutRow keys={["Esc"]} label="Close a dialog or drawer" />
          </div>
        </section>
      </div>
    </Drawer>
  );
}

function DataRow({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-panel px-3 py-2.5">
      <div className="min-w-0">
        <div className="text-[12px] font-medium text-ink">{title}</div>
        <div className="mt-0.5 text-[11px] leading-4 text-faint">
          {description}
        </div>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  );
}

function ShortcutRow({ keys, label }: { keys: string[]; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[11.5px] text-muted">{label}</span>
      <span className="flex items-center gap-1">
        {keys.map((key) => (
          <Kbd key={key}>{key}</Kbd>
        ))}
      </span>
    </div>
  );
}
