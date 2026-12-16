import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Plus } from "lucide-react";
import type { Lane, PillarType, StageId } from "../types";
import {
  STAGES,
  defaultTypeForLane,
  laneLabel,
  typeOptionsForLane,
} from "../lib/domain";
import { uid } from "../lib/utils";
import { useStore } from "../store/store";
import {
  Button,
  Field,
  Modal,
  Segmented,
  Select,
  Textarea,
  TextInput,
} from "./ui";

export function AddPillarModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { state, addPillar } = useStore();
  const [name, setName] = useState("");
  const [lane, setLane] = useState<Lane>("technical");
  const [type, setType] = useState<PillarType>("course");
  const [stage, setStage] = useState<StageId>(1);
  const [description, setDescription] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setLane("technical");
    setType("course");
    setStage(1);
    setDescription("");
    setError(false);
  }, [open]);

  const currentLaneId =
    lane === "technical"
      ? state.activeFocus.technicalPillarId
      : state.activeFocus.nonTechnicalPillarId;
  const currentLanePillar = state.pillars.find(
    (pillar) => pillar.id === currentLaneId,
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const title = name.trim();
    if (!title) {
      setError(true);
      return;
    }
    addPillar({
      id: uid("pillar"),
      title,
      description: description.trim(),
      lane,
      type,
      stage,
      createdAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a pillar"
      description="A pillar is one track on the roadmap. It can enter a focus slot now or wait in the backlog without losing anything."
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="add-pillar-form" variant="primary">
            <Plus size={14} />
            Create pillar
          </Button>
        </>
      }
    >
      <form id="add-pillar-form" onSubmit={submit} className="space-y-4">
        <Field label="Name" htmlFor="add-pillar-name">
          <TextInput
            id="add-pillar-name"
            data-autofocus
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError(false);
            }}
            placeholder="e.g. Distributed systems readings"
            aria-invalid={error}
          />
          {error ? (
            <p className="mt-1 text-[11px] text-rose">
              Give the pillar a name first.
            </p>
          ) : null}
        </Field>

        <Field
          label="Lane"
          hint={
            currentLanePillar
              ? `${laneLabel(lane)} slot is held by ${currentLanePillar.title}. This pillar will start queued.`
              : `The ${laneLabel(lane).toLowerCase()} slot is open; this pillar will take it.`
          }
        >
          <Segmented
            ariaLabel="Pillar lane"
            value={lane}
            onChange={(next) => {
              setLane(next);
              setType(defaultTypeForLane(next));
            }}
            options={[
              { value: "technical", label: "Technical" },
              { value: "non_technical", label: "Non-technical" },
            ]}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Format" htmlFor="add-pillar-type">
            <Select
              id="add-pillar-type"
              value={type}
              onChange={(event) =>
                setType(event.target.value as PillarType)
              }
            >
              {typeOptionsForLane(lane).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Stage" htmlFor="add-pillar-stage">
            <Select
              id="add-pillar-stage"
              value={String(stage)}
              onChange={(event) =>
                setStage(Number(event.target.value) as StageId)
              }
            >
              {STAGES.map((stageOption) => (
                <option key={stageOption.id} value={stageOption.id}>
                  {stageOption.id} · {stageOption.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field
          label="Description"
          htmlFor="add-pillar-description"
          hint="One line that says what this track is for."
        >
          <Textarea
            id="add-pillar-description"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional"
          />
        </Field>
      </form>
    </Modal>
  );
}
