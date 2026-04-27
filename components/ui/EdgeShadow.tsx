// Subtle right-edge shadow hints that more columns exist to the right when a
// container overflows horizontally. inset box-shadow is not a gradient
// (CLAUDE.md §4.1). Hidden on lg+ where horizontal scroll is unnecessary.
export function EdgeShadow() {
  return (
    <div
      aria-hidden
      className="lg:hidden pointer-events-none absolute inset-y-0 right-0 w-8"
      style={{ boxShadow: "inset -12px 0 8px -8px rgba(0,0,0,0.15)" }}
    />
  );
}
