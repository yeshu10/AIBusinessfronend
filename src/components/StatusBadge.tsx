interface StatusBadgeProps {
  healthy: boolean;
  label: string;
}

export function StatusBadge({ healthy, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${
        healthy
          ? "bg-[#F0FDF4] text-[#16A34A] ring-[#BBF7D0]"
          : "bg-[#FEF2F2] text-[#DC2626] ring-[#FECACA]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${healthy ? "bg-[#16A34A]" : "bg-[#DC2626]"}`}
      />
      {label}
    </span>
  );
}
