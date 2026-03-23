export function Grid() {
  const lines = [] as JSX.Element[];
  for (let x = 0; x <= 900; x += 40) {
    lines.push(<line key={`x-${x}`} x1={x} y1={0} x2={x} y2={600} stroke="rgba(255,255,255,0.05)" />);
  }
  for (let y = 0; y <= 600; y += 40) {
    lines.push(<line key={`y-${y}`} x1={0} y1={y} x2={900} y2={y} stroke="rgba(255,255,255,0.05)" />);
  }
  return <g pointerEvents="none">{lines}</g>;
}
