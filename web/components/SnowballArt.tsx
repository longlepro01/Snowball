/** The snowball grows with every finished task (square-root, so it never fills the frame). */
export function SnowballArt({ total, className = "" }: { total: number; className?: string }) {
  const r = Math.min(92, 24 + Math.sqrt(total) * 13);
  const cy = 196 - r;
  const flakes = Array.from({ length: 16 }, (_, i) => ({
    x: 20 + ((i * 47) % 180),
    y: 14 + ((i * 61) % 130),
    r: 1.2 + (i % 3),
  }));
  return (
    <svg viewBox="0 0 220 220" className={className} aria-hidden="true">
      {flakes.map((f, i) => (
        <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#fff" opacity={0.65} />
      ))}
      <ellipse cx="110" cy="204" rx={r * 0.95} ry="7" fill="#0003" />
      <g style={{ transition: "all .6s" }}>
        <circle cx="110" cy={cy} r={r} fill="#fff" />
        <circle cx={110 + r * 0.22} cy={cy - r * 0.08} r={r * 0.8} fill="#e4ecff" />
        <circle cx={110 - r * 0.38} cy={cy - r * 0.42} r={r * 0.2} fill="#fff" />
      </g>
    </svg>
  );
}
