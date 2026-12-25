export function Arrow({
  direction = "up-right",
  size = 18,
}: {
  direction?: "up-right" | "right" | "down" | "left";
  size?: number;
}) {
  const angle = { "up-right": -45, right: 0, down: 90, left: 180 }[direction];
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      style={{ transform: "rotate(" + angle + "deg)" }}
    >
      <path
        d="M4 12h15m-6-6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function Mark({
  kind = "flower",
}: {
  kind?: "flower" | "grid" | "spark";
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      className="mark"
      fill="currentColor"
    >
      {kind === "flower" ? (
        Array.from({ length: 8 }, (_, i) => (
          <ellipse
            key={i}
            cx="16"
            cy="8.6"
            rx="4.2"
            ry="7.8"
            transform={`rotate(${45 * i} 16 16)`}
          />
        ))
      ) : kind === "grid" ? (
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          transform="rotate(-12 16 16)"
        >
          <rect x="5" y="5" width="22" height="22" />
          <path d="M5 16h22M16 5v22" />
        </g>
      ) : (
        <path d="m16 0 3.1 11.7L29 5l-6.7 10L32 17l-10.5 3.1L27 29l-9.4-6L15 32l-2.8-10L3 27l6.1-9.3L0 15l10.4-2.7L5 3l9 7z" />
      )}
    </svg>
  );
}
