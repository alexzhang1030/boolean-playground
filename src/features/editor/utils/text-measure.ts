export function textAnchorOffset(textAlign: 'left' | 'center' | 'right') {
  return textAlign === 'center' ? -0.5 : textAlign === 'right' ? -1 : 0;
}
