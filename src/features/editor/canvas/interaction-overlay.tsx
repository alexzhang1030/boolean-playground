type InteractionOverlayProps = {
  draftRect: { x: number; y: number; width: number; height: number } | null;
};

export function InteractionOverlay({ draftRect }: InteractionOverlayProps) {
  if (!draftRect) return null;
  return (
    <rect
      x={draftRect.x}
      y={draftRect.y}
      width={draftRect.width}
      height={draftRect.height}
      fill="rgba(250, 204, 21, 0.18)"
      stroke="#facc15"
      strokeDasharray="6 4"
      pointerEvents="none"
    />
  );
}
