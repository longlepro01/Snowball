/**
 * Rolly, Snowball's mascot: a round snowball with a scarf.
 * Moods change the face; the parent picks an animation class.
 */
export type Mood = "happy" | "cheer" | "sleepy" | "think";

export function Mascot({
  mood = "happy",
  className = "",
  scarf = "#ff5fa2",
}: {
  mood?: Mood;
  className?: string;
  scarf?: string;
}) {
  const eyes =
    mood === "sleepy" ? (
      <>
        <path d="M70 92 q8 6 16 0" stroke="#1d2340" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M114 92 q8 6 16 0" stroke="#1d2340" strokeWidth="5" fill="none" strokeLinecap="round" />
      </>
    ) : mood === "cheer" ? (
      <>
        <path d="M68 96 q10 -14 20 0" stroke="#1d2340" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M112 96 q10 -14 20 0" stroke="#1d2340" strokeWidth="6" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <>
        <ellipse cx="78" cy="92" rx="9" ry={mood === "think" ? 9 : 12} fill="#1d2340" />
        <ellipse cx="122" cy="92" rx="9" ry={mood === "think" ? 9 : 12} fill="#1d2340" />
        <circle cx="81" cy="87" r="3.5" fill="#fff" />
        <circle cx="125" cy="87" r="3.5" fill="#fff" />
      </>
    );
  const mouth =
    mood === "cheer" ? (
      <path d="M84 116 q16 22 32 0 z" fill="#1d2340" />
    ) : mood === "sleepy" ? (
      <ellipse cx="100" cy="120" rx="6" ry="4" fill="#1d2340" />
    ) : mood === "think" ? (
      <path d="M90 120 h20" stroke="#1d2340" strokeWidth="5" strokeLinecap="round" />
    ) : (
      <path d="M86 114 q14 14 28 0" stroke="#1d2340" strokeWidth="5" fill="none" strokeLinecap="round" />
    );

  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <ellipse cx="100" cy="190" rx="58" ry="8" fill="#000" opacity=".12" />
      {/* body */}
      <circle cx="100" cy="104" r="78" fill="#ffffff" stroke="#cfd8f6" strokeWidth="4" />
      <path d="M40 130 a70 70 0 0 0 120 0 a80 60 0 0 1 -120 0" fill="#dfe6ff" />
      <circle cx="68" cy="58" r="12" fill="#fff" opacity=".9" />
      {/* cheeks */}
      <ellipse cx="62" cy="112" rx="11" ry="7" fill="#ff9ec7" opacity=".7" />
      <ellipse cx="138" cy="112" rx="11" ry="7" fill="#ff9ec7" opacity=".7" />
      {eyes}
      {mouth}
      {/* scarf */}
      <path d="M34 140 q66 34 132 0 l-4 16 q-62 30 -124 0 z" fill={scarf} />
      <path d="M128 150 l10 34 l16 -6 l-8 -32 z" fill={scarf} />
      {mood === "sleepy" && (
        <text x="150" y="44" fontSize="26" fontWeight="900" fill="#7584ff" fontFamily="sans-serif">
          z
        </text>
      )}
    </svg>
  );
}
