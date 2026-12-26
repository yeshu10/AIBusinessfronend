import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

export const CHART_PALETTE = [
  "#2563EB",
  "#38BDF8",
  "#172554",
  "#0EA5E9",
  "#16A34A",
  "#64748B",
] as const;

type ButtonVariant = "primary" | "secondary" | "outline" | "danger" | "ghost";
type ButtonSize = "sm" | "md";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[#2563EB] text-white border border-transparent shadow-2xs hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#2563EB]",
  secondary:
    "bg-[#172554] text-white border border-transparent shadow-2xs hover:bg-[#1E3A8A]",
  outline:
    "bg-white text-[#0F172A] border border-[#E2E8F0] shadow-2xs hover:bg-[#F8FAFC]",
  danger:
    "bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] hover:bg-[#FEE2E2]",
  ghost: "bg-transparent text-[#64748B] border border-transparent hover:bg-[#F1F5F9] hover:text-[#0F172A]",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = "primary",
  size = "sm",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...props}
    />
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] ${className}`}
    >
      {children}
    </section>
  );
}

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder-[#64748B]/70 transition focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:text-[#64748B] ${className}`}
      {...props}
    />
  );
}

export function Select({
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] transition focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 ${className}`}
      {...props}
    />
  );
}

export function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B]/70 transition focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 ${className}`}
      {...props}
    />
  );
}

type BadgeVariant = "neutral" | "blue" | "sky" | "success" | "warning" | "error";

const BADGE_STYLES: Record<BadgeVariant, string> = {
  neutral: "bg-[#F1F5F9] text-[#0F172A] ring-[#E2E8F0]",
  blue: "bg-[#EFF6FF] text-[#2563EB] ring-[#BFDBFE]",
  sky: "bg-[#F0F9FF] text-[#0EA5E9] ring-[#BAE6FD]",
  success: "bg-[#F0FDF4] text-[#16A34A] ring-[#BBF7D0]",
  warning: "bg-[#FFFBEB] text-[#D97706] ring-[#FDE68A]",
  error: "bg-[#FEF2F2] text-[#DC2626] ring-[#FECACA]",
};

export function Badge({
  variant = "neutral",
  children,
  className = "",
}: {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${BADGE_STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-lg rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            Close
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function TableContainer({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] ${className}`}
    >
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}
