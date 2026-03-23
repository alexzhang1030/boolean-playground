import { useEffect, useRef } from 'react';

type TextEditorOverlayProps = {
  value: string;
  x: number;
  y: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: number;
  color: string;
  textAlign: 'left' | 'center' | 'right';
  onChange: (value: string) => void;
  onCommit: () => void;
};

export function TextEditorOverlay({
  value,
  x,
  y,
  fontSize,
  fontFamily,
  fontWeight,
  color,
  textAlign,
  onChange,
  onCommit,
}: TextEditorOverlayProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  return (
    <input
      ref={inputRef}
      data-testid="text-editor-overlay"
      aria-label="Inline text editor"
      className="text-editor-overlay"
      value={value}
      style={{
        left: x,
        top: y,
        fontSize,
        fontFamily,
        fontWeight,
        color,
        textAlign,
        transform: textAlign === 'center' ? 'translateX(-50%)' : textAlign === 'right' ? 'translateX(-100%)' : undefined,
      }}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onCommit}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === 'Escape') {
          event.preventDefault();
          onCommit();
        }
      }}
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    />
  );
}
