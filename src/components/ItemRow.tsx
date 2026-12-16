import {
  Check,
  ChevronRight,
  Flag,
  Trash2,
} from "lucide-react";
import type {
  BehavioralSubType,
  DrillDifficulty,
  DrillLanguage,
  Lane,
  PillarItem,
} from "../types";
import { formatMinutes } from "../lib/format";
import { formatShortDate } from "../lib/date";
import { cn } from "../lib/utils";
import { useStore } from "../store/store";
import type { PillarItemPatch } from "../store/store";
import {
  Button,
  Chip,
  Field,
  inputClass,
  Select,
  Textarea,
  TextInput,
  Toggle,
} from "./ui";

export function ItemRow({
  item,
  lane,
  selected,
  expanded,
  onToggleExpanded,
}: {
  item: PillarItem;
  lane: Lane;
  selected: boolean;
  expanded: boolean;
  onToggleExpanded: (id: string) => void;
}) {
  const { selectItem, toggleItem } = useStore();
  const selectedAccent =
    lane === "technical"
      ? "shadow-[inset_1px_0_0_#7c86ff]"
      : "shadow-[inset_1px_0_0_#f2a33c]";

  return (
    <div>
      <div
        data-selected={selected || undefined}
        className={cn(
          "group flex items-start gap-2.5 rounded-md px-2 py-2.5 transition-colors duration-150",
          selected ? cn("bg-[#151a29]", selectedAccent) : "hover:bg-hover/70",
        )}
      >
        <button
          type="button"
          role="checkbox"
          aria-checked={item.completed}
          aria-label={
            item.completed
              ? `Mark ${item.title} incomplete`
              : `Mark ${item.title} complete`
          }
          onClick={() => toggleItem(item.id)}
          className={cn(
            "mt-[3px] flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150",
            item.completed
              ? "border-emerald/50 bg-emerald/15 text-emerald"
              : "border-line-strong text-transparent hover:border-muted",
          )}
        >
          <Check size={10} strokeWidth={3} />
        </button>

        <button
          type="button"
          aria-pressed={selected}
          title="Set as the focus timer target"
          onClick={() => selectItem(item.id)}
          className="min-w-0 flex-1 py-0.5 text-left"
        >
          <span
            className={cn(
              "block text-[13px] font-medium leading-[18px] tracking-[-0.005em]",
              item.completed
                ? "text-faint line-through decoration-line-strong"
                : "text-ink",
            )}
          >
            {item.title}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-4 text-faint">
            <ItemMeta item={item} />
            {item.type === "drill" && item.needsReview ? (
              <Chip tone="rose" className="h-[18px]">
                <Flag size={9} />
                Needs review
              </Chip>
            ) : null}
          </span>
        </button>

        <div className="flex shrink-0 flex-col items-end gap-1">
          <span
            className={cn(
              "font-mono text-[11px] tabular-nums",
              item.loggedMinutes > 0 ? "text-muted" : "text-faint",
            )}
            title={`${formatMinutes(item.loggedMinutes)} logged`}
          >
            {formatMinutes(item.loggedMinutes)}
          </span>
          <button
            type="button"
            onClick={() => onToggleExpanded(item.id)}
            aria-expanded={expanded}
            aria-label={`${expanded ? "Hide" : "Show"} details for ${item.title}`}
            className="flex size-5 items-center justify-center rounded text-faint transition-colors hover:bg-hover hover:text-ink"
          >
            <ChevronRight
              size={13}
              className={cn(
                "transition-transform duration-150",
                expanded && "rotate-90",
              )}
            />
          </button>
        </div>
      </div>

      {expanded ? <ItemDetails item={item} /> : null}
    </div>
  );
}

function MetaDot({ label, on }: { label: string; on: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1",
        on ? "text-emerald" : "text-faint",
      )}
      title={on ? `${label}: done` : `${label}: not done`}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1 rounded-full",
          on ? "bg-emerald" : "bg-line-strong",
        )}
      />
      {label}
    </span>
  );
}

function ItemMeta({ item }: { item: PillarItem }) {
  switch (item.type) {
    case "course":
      return item.moduleNumber ? (
        <span>Module {item.moduleNumber}</span>
      ) : (
        <span>Course module</span>
      );
    case "drill":
      return (
        <>
          <span>{item.difficulty}</span>
          {item.pattern ? (
            <>
              <span aria-hidden="true" className="text-line-strong">
                ·
              </span>
              <span>{item.pattern}</span>
            </>
          ) : null}
        </>
      );
    case "system_design":
      return (
        <>
          <MetaDot label="Diagram" on={item.hasDiagram} />
          <MetaDot label="Mock" on={item.mockCompleted} />
        </>
      );
    case "behavioral":
      return <span>{item.subType}</span>;
    case "project":
      return (
        <>
          <span>Milestone {item.milestoneOrder}</span>
          <MetaDot label="Demo" on={item.demoReady} />
        </>
      );
  }
}

function ItemDetails({ item }: { item: PillarItem }) {
  const { updateItem, deleteItem } = useStore();
  const patch = (value: PillarItemPatch) => updateItem(item.id, value);
  const id = item.id;

  return (
    <div className="border-t border-line/60 bg-[#0e1117] px-3 pb-3 pt-3">
      <div className="grid grid-cols-1 gap-3">
        <Field label="Title" htmlFor={`${id}-title`}>
          <TextInput
            id={`${id}-title`}
            value={item.title}
            onChange={(event) => patch({ title: event.target.value })}
          />
        </Field>

        {item.type === "course" ? (
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Module" htmlFor={`${id}-module`}>
              <input
                id={`${id}-module`}
                type="number"
                min={1}
                max={99}
                value={item.moduleNumber ?? ""}
                onChange={(event) =>
                  patch({
                    moduleNumber:
                      event.target.value === ""
                        ? undefined
                        : Number(event.target.value),
                  })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Resource" htmlFor={`${id}-resource`}>
              <TextInput
                id={`${id}-resource`}
                type="url"
                placeholder="https://…"
                value={item.resourceUrl ?? ""}
                onChange={(event) => patch({ resourceUrl: event.target.value })}
              />
            </Field>
          </div>
        ) : null}

        {item.type === "drill" ? (
          <>
            <ToggleRow
              label="Needs review"
              description="Push this problem into a later review pass."
              checked={item.needsReview}
              onChange={(next) => patch({ needsReview: next })}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Language" htmlFor={`${id}-language`}>
                <Select
                  id={`${id}-language`}
                  value={item.language}
                  onChange={(event) =>
                    patch({ language: event.target.value as DrillLanguage })
                  }
                >
                  <option value="Python">Python</option>
                  <option value="C++">C++</option>
                </Select>
              </Field>
              <Field label="Difficulty" htmlFor={`${id}-difficulty`}>
                <Select
                  id={`${id}-difficulty`}
                  value={item.difficulty}
                  onChange={(event) =>
                    patch({
                      difficulty: event.target.value as DrillDifficulty,
                    })
                  }
                >
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                  <option value="Practical">Practical</option>
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Pattern" htmlFor={`${id}-pattern`}>
                <TextInput
                  id={`${id}-pattern`}
                  placeholder="e.g. graphs / BFS"
                  value={item.pattern ?? ""}
                  onChange={(event) => patch({ pattern: event.target.value })}
                />
              </Field>
              <Field label="Source" htmlFor={`${id}-source`}>
                <TextInput
                  id={`${id}-source`}
                  type="url"
                  placeholder="https://…"
                  value={item.sourceUrl ?? ""}
                  onChange={(event) => patch({ sourceUrl: event.target.value })}
                />
              </Field>
            </div>
          </>
        ) : null}

        {item.type === "system_design" ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <MiniToggle
                label="Diagram done"
                checked={item.hasDiagram}
                onChange={(next) => patch({ hasDiagram: next })}
              />
              <MiniToggle
                label="Mock completed"
                checked={item.mockCompleted}
                onChange={(next) => patch({ mockCompleted: next })}
              />
            </div>
            <Field label="Key tradeoffs" htmlFor={`${id}-tradeoffs`}>
              <Textarea
                id={`${id}-tradeoffs`}
                rows={2}
                placeholder="What would you defend in the interview?"
                value={item.keyTradeoffs ?? ""}
                onChange={(event) =>
                  patch({ keyTradeoffs: event.target.value })
                }
              />
            </Field>
          </>
        ) : null}

        {item.type === "behavioral" ? (
          <>
            <Field label="Format" htmlFor={`${id}-subtype`}>
              <Select
                id={`${id}-subtype`}
                value={item.subType}
                onChange={(event) =>
                  patch({ subType: event.target.value as BehavioralSubType })
                }
              >
                <option value="STAR Story">STAR story</option>
                <option value="Company Research">Company research</option>
                <option value="Outreach">Outreach</option>
                <option value="Mock">Mock</option>
                <option value="Reading">Reading</option>
              </Select>
            </Field>
            <Field label="Prompt" htmlFor={`${id}-prompt`}>
              <Textarea
                id={`${id}-prompt`}
                rows={2}
                placeholder="The question this item should answer."
                value={item.prompt ?? ""}
                onChange={(event) => patch({ prompt: event.target.value })}
              />
            </Field>
            <Field label="Outline" htmlFor={`${id}-outline`}>
              <Textarea
                id={`${id}-outline`}
                rows={3}
                placeholder="Situation · task · action · result"
                value={item.bulletOutline ?? ""}
                onChange={(event) =>
                  patch({ bulletOutline: event.target.value })
                }
              />
            </Field>
          </>
        ) : null}

        {item.type === "project" ? (
          <>
            <ToggleRow
              label="Demo ready"
              description="You can show this milestone without live fixing."
              checked={item.demoReady}
              onChange={(next) => patch({ demoReady: next })}
            />
            <Field label="Acceptance criteria" htmlFor={`${id}-criteria`}>
              <Textarea
                id={`${id}-criteria`}
                rows={2}
                placeholder="What does done look like?"
                value={item.acceptanceCriteria ?? ""}
                onChange={(event) =>
                  patch({ acceptanceCriteria: event.target.value })
                }
              />
            </Field>
          </>
        ) : null}

        <Field label="Notes" htmlFor={`${id}-notes`}>
          <Textarea
            id={`${id}-notes`}
            rows={2}
            placeholder="Context, a stuck point, the next move."
            value={item.notes ?? ""}
            onChange={(event) => patch({ notes: event.target.value })}
          />
        </Field>

        <div className="flex items-center justify-between gap-3 pt-0.5">
          <span className="text-[11px] text-faint">
            Added {formatShortDate(item.createdAt)}
            {item.loggedMinutes > 0
              ? ` · ${formatMinutes(item.loggedMinutes)} logged`
              : ""}
          </span>
          <Button
            variant="dangerGhost"
            size="sm"
            onClick={() => deleteItem(item.id)}
            disabled={item.loggedMinutes > 0}
            title={
              item.loggedMinutes > 0
                ? "Items with logged time can't be removed"
                : "Remove this item"
            }
          >
            <Trash2 size={12} />
            Remove
          </Button>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-line/70 bg-raised/40 px-2.5 py-2">
      <div className="min-w-0">
        <div className="text-[12px] font-medium text-ink">{label}</div>
        <div className="mt-0.5 text-[11px] leading-4 text-faint">
          {description}
        </div>
      </div>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function MiniToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-line/70 bg-raised/40 px-2.5 py-2">
      <span className="text-[11.5px] text-muted">{label}</span>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}
