import type { PenAnchor } from '../model/geometry-types';

function segmentToSvg(current: PenAnchor, next: PenAnchor) {
  const outHandle = current.outHandle;
  const inHandle = next.inHandle;

  if (!outHandle && !inHandle) {
    return `L ${next.position.x} ${next.position.y}`;
  }

  const control1 = outHandle ?? current.position;
  const control2 = inHandle ?? next.position;
  return `C ${control1.x} ${control1.y}, ${control2.x} ${control2.y}, ${next.position.x} ${next.position.y}`;
}

export function anchorsToSvgPath(anchors: PenAnchor[], closed: boolean) {
  if (anchors.length === 0) return '';

  const commands = [`M ${anchors[0].position.x} ${anchors[0].position.y}`];
  for (let index = 0; index < anchors.length - 1; index += 1) {
    commands.push(segmentToSvg(anchors[index], anchors[index + 1]));
  }

  if (closed && anchors.length > 1) {
    commands.push(segmentToSvg(anchors[anchors.length - 1], anchors[0]));
    commands.push('Z');
  }

  return commands.join(' ');
}
