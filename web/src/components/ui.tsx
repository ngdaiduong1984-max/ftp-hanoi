import { Eye, EyeOff, Loader2 } from "lucide-react";
import { forwardRef, useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";

const BUTTON: Record<ButtonVariant, string> = {
  primary: "bg-action text-white hover:bg-action-hover dark:text-bg disabled:opacity-60",
  secondary: "bg-surface text-ink border border-line hover:bg-surface-2 disabled:opacity-60",
  ghost: "text-ink-2 hover:bg-surface-2 hover:text-ink",
};

export function Button({
  variant = "primary",
  busy,
  className = "",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; busy?: boolean }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || busy}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-medium transition-colors ${BUTTON[variant]} ${className}`}
    >
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: ReactNode;
  error?: string | null;
}

export const TextField = forwardRef<HTMLInputElement, FieldProps>(function TextField(
  { label, hint, error, className = "", ...rest },
  ref,
) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? `${id}-d` : undefined}
        className="h-11 w-full rounded-lg border border-line bg-surface px-3 text-[15px] text-ink placeholder:text-ink-3 focus:border-action focus:outline-none focus:ring-2 focus:ring-action/25 aria-[invalid]:border-son"
        {...rest}
      />
      {(hint || error) && (
        <p id={`${id}-d`} className={`mt-1.5 text-[13px] ${error ? "text-son" : "text-ink-3"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
});

export function PasswordField({ label, hint, error, className = "", ...rest }: FieldProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const [caps, setCaps] = useState(false);
  const note = error || (caps ? "Đang bật Caps Lock." : hint);
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={shown ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-d` : undefined}
          onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))}
          className="h-11 w-full rounded-lg border border-line bg-surface pl-3 pr-11 text-[15px] text-ink placeholder:text-ink-3 focus:border-action focus:outline-none focus:ring-2 focus:ring-action/25 aria-[invalid]:border-son"
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-3 hover:text-ink"
        >
          {shown ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
        </button>
      </div>
      {note && (
        <p id={`${id}-d`} className={`mt-1.5 text-[13px] ${error || caps ? "text-son" : "text-ink-3"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "info"; children: ReactNode }) {
  const cls = tone === "error" ? "bg-son-soft text-son" : "bg-action-soft text-ink";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg px-3.5 py-3 text-sm leading-relaxed ${cls}`}>
      {children}
    </div>
  );
}
