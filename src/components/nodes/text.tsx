export const face = {
  fontFamily: 'Heebo, Arial, sans-serif',
  direction: 'rtl' as const,
}
export const words = (lines: string[], x: number, y: number, step: number) =>
  lines.map((line, i) => (
    <tspan x={x} y={y + i * step} key={i}>
      {line}
    </tspan>
  ))
