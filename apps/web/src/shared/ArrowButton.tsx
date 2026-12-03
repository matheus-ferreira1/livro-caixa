import type { ReactNode } from 'react';

/** The 44px outline button on either side of a page's month or year heading. */
export function ArrowButton({
  label,
  onClick,
  disabled = false,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      disabled={disabled}
      className="flex size-11 items-center justify-center rounded-[10px] border bg-card text-ink hover:bg-accent disabled:cursor-not-allowed disabled:text-disabled-text disabled:hover:bg-card"
    >
      {children}
    </button>
  );
}
