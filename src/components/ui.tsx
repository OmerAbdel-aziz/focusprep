import { useEffect, useId, useRef, useState } from "react";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { ChevronDown, X } from "lucide-react";
import type { Lane } from "../types";
import { clamp, cn } from "../lib/utils";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "dangerGhost";
type ButtonSize = "sm" | "md" | "lg" | "icon" | "iconSm";

const buttonBase =
  "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-tech-deep text-white hover:bg-[#5b53ea] active:bg-[#4640c9]",
  secondary:
    "border border-line-strong bg-panel text-ink hover:bg-hover active:bg-raised",
  ghost: "border border-transparent text-muted hover:bg-hover hover:text-ink",
  danger:
    "border border-rose/30 bg-rose/10 text-rose hover:bg-rose/15 active:bg-rose/20",
  dangerGhost:
    "border border-transparent text-rose hover:bg-rose/10 hover:text-rose",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-2.5 text-[12px]",
  md: "h-9 px-3.5 text-[13px]",
  lg: "h-12 px-5 text-[14px]",
  icon: "size-9",
  iconSm: "size-8",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      type={type}
      className={cn(
        buttonBase,
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    />
  );
}

export type ChipTone =
  | "neutral"
  | "tech"
  | "nontech"
  | "emerald"
  | "rose"
  | "outline";

const chipTones: Record<ChipTone, string> = {
  neutral: "border-line-strong bg-raised text-muted",
  tech: "border-tech/20 bg-tech/10 text-tech",
  nontech: "border-nontech/20 bg-nontech/10 text-nontech",
  emerald: "border-emerald/20 bg-emerald/10 text-emerald",
  rose: "border-rose/25 bg-rose/10 text-rose",
  outline: "border-line-strong bg-transparent text-faint",
};

export function Chip({
  tone = "neutral",
  className,
  children,
}: {
  tone?: ChipTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 whitespace-nowrap rounded border px-1.5 text-[11px] font-medium leading-none",
        chipTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function LaneDot({
  lane,
  className,
}: {
  lane: Lane;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-1.5 shrink-0 rounded-full",
        lane === "technical" ? "bg-tech" : "bg-nontech",
        className,
      )}
    />
  );
}

export type ProgressTone =
  | "tech"
  | "nontech"
  | "ink"
  | "emerald"
  | "rose"
  | "neutral";

const progressTones: Record<ProgressTone, string> = {
  tech: "bg-tech",
  nontech: "bg-nontech",
  ink: "bg-ink/70",
  emerald: "bg-emerald",
  rose: "bg-rose",
  neutral: "bg-line-strong",
};

export function Progress({
  value,
  tone = "ink",
  className,
  label,
}: {
  value: number;
  tone?: ProgressTone;
  className?: string;
  label?: string;
}) {
  const safe = clamp(value, 0, 100);
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safe)}
      aria-label={label}
      className={cn(
        "h-1 w-full overflow-hidden rounded-full bg-line/70",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500 ease-out",
          progressTones[tone],
        )}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

export function Kbd({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded border border-line-strong bg-raised px-1 font-sans text-[11px] font-medium text-faint",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  title?: string;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  className,
  disabled,
  ariaLabel,
}: {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "md";
  className?: string;
  disabled?: boolean;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center rounded-lg border border-line bg-deck p-0.5",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            title={option.title}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50",
              size === "sm"
                ? "h-6 px-2 text-[11px]"
                : "h-7 px-2.5 text-[11.5px]",
              active
                ? "bg-raised text-ink"
                : "text-muted hover:text-ink disabled:hover:text-muted",
            )}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-5 w-9 shrink-0 rounded-full border transition-colors duration-150",
        checked
          ? "border-tech/40 bg-tech-deep"
          : "border-line-strong bg-raised hover:bg-hover",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1/2 size-3.5 -translate-y-1/2 rounded-full bg-white shadow-sm transition-[left] duration-150",
          checked ? "left-[18px]" : "left-[2px]",
        )}
      />
    </button>
  );
}

const fieldBase =
  "w-full rounded-lg border border-line-strong bg-[#0b0e14] px-2.5 text-[13px] text-ink placeholder:text-faint transition-colors duration-150 hover:border-[#394153] focus:border-tech/70 focus:outline-none focus:ring-2 focus:ring-tech/15 disabled:cursor-not-allowed disabled:opacity-55";

export const inputClass = cn(fieldBase, "h-9");
export const textareaClass = cn(
  fieldBase,
  "min-h-[72px] resize-y py-2 leading-relaxed",
);

export function TextInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputClass, className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(textareaClass, className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        className={cn(
          inputClass,
          "appearance-none pr-8 [&>option]:bg-deck",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-faint"
      />
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-[12px] font-medium text-muted"
      >
        {label}
      </label>
      {children}
      {hint ? (
        <p className="mt-1 text-[11px] leading-4 text-faint">{hint}</p>
      ) : null}
    </div>
  );
}

export function NumberField({
  id,
  value,
  onChange,
  min,
  max,
  suffix,
  ariaLabel,
  className,
}: {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  suffix?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const next = clamp(Math.round(parsed), min, max);
    setDraft(String(next));
    if (next !== value) onChange(next);
  };

  return (
    <div className={cn("relative", className)}>
      <input
        id={id}
        inputMode="numeric"
        aria-label={ariaLabel}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
        className={cn(inputClass, suffix ? "pr-9" : undefined)}
      />
      {suffix ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-faint"
        >
          {suffix}
        </span>
      ) : null}
    </div>
  );
}

function useDialogBehavior(
  open: boolean,
  onClose: () => void,
): React.RefObject<HTMLDivElement | null> {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      const preferred =
        panelRef.current?.querySelector<HTMLElement>("[data-autofocus]");
      (preferred ?? panelRef.current)?.focus();
    }, 30);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const nodes = panelRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      if (!nodes || nodes.length === 0) return;
      const focusable = Array.from(nodes).filter(
        (node) => node.offsetParent !== null,
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = bodyOverflow;
      previous?.focus?.();
    };
  }, [open]);

  return panelRef;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const panelRef = useDialogBehavior(open, onClose);
  const titleId = useId();
  const descId = useId();

  if (!open) return null;

  const width =
    size === "sm"
      ? "sm:max-w-sm"
      : size === "lg"
        ? "sm:max-w-2xl"
        : "sm:max-w-lg";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div
        aria-hidden="true"
        onMouseDown={onClose}
        className="animate-overlay absolute inset-0 bg-[#04060a]/75"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          "animate-dialog relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-line-strong bg-deck shadow-[0_24px_80px_-12px_rgba(0,0,0,0.8)] focus:outline-none sm:rounded-xl",
          width,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-[16px] font-semibold tracking-[-0.01em] text-ink"
            >
              {title}
            </h2>
            {description ? (
              <p
                id={descId}
                className="mt-1 max-w-[52ch] text-[12.5px] leading-5 text-muted"
              >
                {description}
              </p>
            ) : null}
          </div>
          <Button
            variant="ghost"
            size="iconSm"
            onClick={onClose}
            aria-label="Close dialog"
            className="-mr-1 -mt-1"
          >
            <X size={16} />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {children}
        </div>
        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:pb-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const panelRef = useDialogBehavior(open, onClose);
  const titleId = useId();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        aria-hidden="true"
        onMouseDown={onClose}
        className="animate-overlay absolute inset-0 bg-[#04060a]/70"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="animate-drawer relative z-10 flex h-dvh w-full max-w-[460px] flex-col border-l border-line-strong bg-deck shadow-[0_24px_80px_-12px_rgba(0,0,0,0.7)] focus:outline-none"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2
              id={titleId}
              className="text-[16px] font-semibold tracking-[-0.01em] text-ink"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-[12px] text-faint">{description}</p>
            ) : null}
          </div>
          <Button
            variant="ghost"
            size="iconSm"
            onClick={onClose}
            aria-label="Close settings"
            className="-mr-1 -mt-1"
          >
            <X size={16} />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer ? (
          <div className="border-t border-line px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn("border-line", className)} />;
}
