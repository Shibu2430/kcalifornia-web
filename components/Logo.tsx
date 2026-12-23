// The kcalifornia mark: a skyline of rating colours (from Greg's design)
export function Skyline({ size = 34, dark = false }: { size?: number; dark?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      <rect x="2" y="16" width="5" height="16" rx="2.5" fill="#45b551" />
      <rect x="9" y="9" width="5" height="23" rx="2.5" fill="#e6a000" />
      <rect x="16" y="3" width="5" height="29" rx="2.5" fill={dark ? "#ef6a4e" : "#e0563b"} />
      <rect x="23" y="12" width="5" height="20" rx="2.5" fill="#e39d57" />
      <rect x="30" y="20" width="3" height="12" rx="1.5" fill={dark ? "#ffffff" : "#1c1d21"} />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <span className="kcal">kcal</span>ifornia
    </span>
  );
}
