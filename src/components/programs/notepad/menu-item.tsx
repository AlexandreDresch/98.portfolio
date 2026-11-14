import { cn } from "@/lib/utils";

export function MenuItem({
  label,
  shortcut,
  disabled,
  onClick,
  separator,
}: {
  label?: string;
  shortcut?: string;
  disabled?: boolean;
  onClick?: () => void;
  separator?: boolean;
}) {
  if (separator)
    return (
      <div className="border-t border-b border-t-[#808080] border-b-white mx-1 my-0.5" />
    );
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex items-center justify-between w-full px-5 py-0.5 text-left text-[12px] whitespace-nowrap",
        disabled
          ? "text-[#808080] pointer-events-none"
          : "hover:bg-[#000080] hover:text-white",
      )}
    >
      <span>{label}</span>
      {shortcut && <span className="ml-6 text-[11px]">{shortcut}</span>}
    </button>
  );
}
