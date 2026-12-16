import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Plus, X } from "lucide-react";
import type {
  BehavioralSubType,
  DrillDifficulty,
  DrillLanguage,
  Pillar,
  PillarItem,
} from "../types";
import { buildItem } from "../lib/domain";
import { cn } from "../lib/utils";
import { useStore } from "../store/store";
import {
  Button,
  Field,
  inputClass,
  Select,
  TextInput,
} from "./ui";

function placeholderFor(pillar: Pillar): string {
  switch (pillar.type) {
    case "course":
      return "Add a module or lesson…";
    case "drill":
      return pillar.title.toLowerCase().includes("leetcode")
        ? "Add a problem…"
        : "Add a practical…";
    case "system_design":
      return "Add a design topic…";
    case "behavioral":
      return "Add a story, mock, or outreach…";
    case "project":
      return "Add a milestone…";
  }
}

export function AddItemRow({
  pillar,
  items,
}: {
  pillar: Pillar;
  items: PillarItem[];
}) {
  const { addItem } = useStore();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [pattern, setPattern] = useState("");
  const [difficulty, setDifficulty] = useState<DrillDifficulty>(() =>
    pillar.title.toLowerCase().includes("practical") ? "Practical" : "Medium",
  );
  const [language, setLanguage] = useState<DrillLanguage>(() =>
    pillar.title.toLowerCase().includes("c++") ? "C++" : "Python",
  );
  const [subType, setSubType] = useState<BehavioralSubType>("STAR Story");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    setTitle("");
    setPattern("");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = title.trim();
    if (!value) return;

    const moduleNumber =
      pillar.type === "course"
        ? Math.max(
            0,
            ...items.map((item) =>
              item.type === "course" ? (item.moduleNumber ?? 0) : 0,
            ),
          ) + 1
        : undefined;
    const milestoneOrder =
      pillar.type === "project"
        ? Math.max(
            0,
            ...items.map((item) =>
              item.type === "project" ? item.milestoneOrder : 0,
            ),
          ) + 1
        : undefined;

    addItem(
      buildItem(
        pillar,
        {
          title: value,
          moduleNumber,
          milestoneOrder,
          pattern: pillar.type === "drill" ? pattern : undefined,
          difficulty: pillar.type === "drill" ? difficulty : undefined,
          language: pillar.type === "drill" ? language : undefined,
          subType: pillar.type === "behavioral" ? subType : undefined,
        },
        new Date().toISOString(),
      ),
    );
    setTitle("");
    setPattern("");
    inputRef.current?.focus();
  };

  return (
    <div className="border-t border-line/60 px-1.5 py-1.5">
      {open ? (
        <form
          onSubmit={submit}
          className="px-1 py-1"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              close();
            }
          }}
        >
          <div className="flex items-center gap-1.5">
            <input
              ref={inputRef}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={placeholderFor(pillar)}
              aria-label={placeholderFor(pillar)}
              className={cn(inputClass, "h-8 text-[12.5px]")}
            />
            <Button
              type="submit"
              variant="primary"
              size="iconSm"
              aria-label="Add item"
              disabled={!title.trim()}
            >
              <Plus size={14} />
            </Button>
            <Button
              variant="ghost"
              size="iconSm"
              onClick={close}
              aria-label="Cancel adding item"
            >
              <X size={14} />
            </Button>
          </div>

          {pillar.type === "drill" ? (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Field
                label="Language"
                htmlFor={`${pillar.id}-add-language`}
              >
                <Select
                  id={`${pillar.id}-add-language`}
                  value={language}
                  onChange={(event) =>
                    setLanguage(event.target.value as DrillLanguage)
                  }
                  className="h-8 text-[12px]"
                >
                  <option value="Python">Python</option>
                  <option value="C++">C++</option>
                </Select>
              </Field>
              <Field
                label="Difficulty"
                htmlFor={`${pillar.id}-add-difficulty`}
              >
                <Select
                  id={`${pillar.id}-add-difficulty`}
                  value={difficulty}
                  onChange={(event) =>
                    setDifficulty(event.target.value as DrillDifficulty)
                  }
                  className="h-8 text-[12px]"
                >
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                  <option value="Practical">Practical</option>
                </Select>
              </Field>
              <Field
                label="Pattern"
                htmlFor={`${pillar.id}-add-pattern`}
                className="col-span-2"
              >
                <TextInput
                  id={`${pillar.id}-add-pattern`}
                  value={pattern}
                  onChange={(event) => setPattern(event.target.value)}
                  placeholder="e.g. graphs / BFS"
                  className="h-8 text-[12px]"
                />
              </Field>
            </div>
          ) : null}

          {pillar.type === "behavioral" ? (
            <div className="mt-2">
              <Field label="Format" htmlFor={`${pillar.id}-add-subtype`}>
                <Select
                  id={`${pillar.id}-add-subtype`}
                  value={subType}
                  onChange={(event) =>
                    setSubType(event.target.value as BehavioralSubType)
                  }
                  className="h-8 text-[12px]"
                >
                  <option value="STAR Story">STAR story</option>
                  <option value="Company Research">Company research</option>
                  <option value="Outreach">Outreach</option>
                  <option value="Mock">Mock</option>
                  <option value="Reading">Reading</option>
                </Select>
              </Field>
            </div>
          ) : null}
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center gap-1.5 rounded-md px-2 py-2 text-[11.5px] font-medium text-faint transition-colors duration-150 hover:bg-hover hover:text-ink"
        >
          <Plus size={12} />
          Add item
        </button>
      )}
    </div>
  );
}
