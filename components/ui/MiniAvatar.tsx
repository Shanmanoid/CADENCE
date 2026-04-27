type Size = 16 | 20 | 24;

interface MiniAvatarProps {
  initials: string;
  size?: Size;
  title?: string;
}

const DIMENSIONS: Record<Size, { box: string; text: string }> = {
  16: { box: "w-4 h-4", text: "text-[8px]" },
  20: { box: "w-5 h-5", text: "text-[9px]" },
  24: { box: "w-6 h-6", text: "text-[10px]" },
};

export function MiniAvatar({ initials, size = 20, title }: MiniAvatarProps) {
  const { box, text } = DIMENSIONS[size];
  return (
    <span
      title={title}
      aria-hidden={title ? undefined : true}
      className={`${box} ${text} inline-flex items-center justify-center shrink-0 bg-bg-elevated border border-rule font-mono tabular-nums tracking-[0.04em] text-text-primary leading-none`}
    >
      {initials}
    </span>
  );
}
