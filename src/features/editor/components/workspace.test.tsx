import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../app/App';
import { useEditorStore } from '../store/editor-store';

describe('workspace', () => {
  it('renders studio-style workbench regions', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: /select/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pen/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /text/i })).toBeInTheDocument();
    expect(screen.getByText(/^objects$/i)).toBeInTheDocument();
    expect(screen.getByTestId('svg-canvas')).toBeInTheDocument();
    expect(screen.getByText(/inspector/i)).toBeInTheDocument();
    expect(screen.getByText(/operation stack/i)).toBeInTheDocument();
  });

  it('renders committed text objects on the canvas', () => {
    render(<App />);

    act(() => {
      useEditorStore.getState().createText({ x: 100, y: 120, content: 'Hello' });
    });

    const text = screen.getByTestId('text-shape');
    expect(text).toBeInTheDocument();
    expect(text).toHaveTextContent('Hello');
  });

  it('creates text on canvas click and commits inline edits', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^text$/i }));
    fireEvent.mouseDown(screen.getByTestId('svg-canvas'), { clientX: 320, clientY: 180 });

    const editor = screen.getByTestId('text-editor-overlay');
    expect(editor).toBeInTheDocument();

    await user.type(editor, 'Hello text');
    fireEvent.blur(editor);

    const text = screen.getByTestId('text-shape');
    expect(text).toHaveTextContent('Hello text');
    expect(screen.queryByTestId('text-editor-overlay')).not.toBeInTheDocument();
  });

  it('keeps both shapes selected after shift-click multi-select', async () => {
    const user = userEvent.setup();
    render(<App />);

    const rectA = screen.getByTestId('shape-source-1');
    const rectB = screen.getByTestId('shape-source-2');

    await user.click(rectA);
    await user.keyboard('{Shift>}');
    await user.click(rectB);
    await user.keyboard('{/Shift}');

    const unionButtons = screen.getAllByRole('button', { name: /^union$/i });
    expect(unionButtons[0]).toBeEnabled();
    expect(unionButtons[1]).toBeEnabled();
  });

  it('reopens text for inline editing on double click and deletes empty text on commit', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^text$/i }));
    fireEvent.mouseDown(screen.getByTestId('svg-canvas'), { clientX: 320, clientY: 180 });
    await user.type(screen.getByTestId('text-editor-overlay'), 'Hello text');
    fireEvent.blur(screen.getByTestId('text-editor-overlay'));

    await user.click(screen.getByRole('button', { name: /^select$/i }));
    fireEvent.doubleClick(screen.getByTestId('text-shape'));

    const editor = screen.getByTestId('text-editor-overlay');
    expect(editor).toHaveValue('Hello text');

    await user.clear(editor);
    fireEvent.blur(editor);

    expect(screen.queryByTestId('text-shape')).not.toBeInTheDocument();
  });

  it('supports undo and redo for committed text edits on non-apple platforms', async () => {
    const user = userEvent.setup();
    render(<App />);

    act(() => {
      useEditorStore.getState().createText({ x: 100, y: 120, content: 'Hello' });
    });

    fireEvent.doubleClick(screen.getByTestId('text-shape'));
    const editor = screen.getByTestId('text-editor-overlay');
    await user.clear(editor);
    await user.type(editor, 'Updated');
    fireEvent.blur(editor);

    expect(screen.getByTestId('text-shape')).toHaveTextContent('Updated');

    await user.keyboard('{Control>}z{/Control}');
    expect(screen.getByTestId('text-shape')).toHaveTextContent('Hello');

    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');
    expect(screen.getByTestId('text-shape')).toHaveTextContent('Updated');
  });

  it('disables boolean actions when selection includes text', () => {
    render(<App />);

    act(() => {
      useEditorStore.getState().createText({ x: 100, y: 120, content: 'Hello' });
    });

    const rectA = screen.getByTestId('shape-source-1');
    const text = screen.getByTestId('text-shape');

    fireEvent.click(rectA);
    fireEvent.click(text, { shiftKey: true });

    const unionButtons = screen.getAllByRole('button', { name: /^union$/i });
    expect(unionButtons[0]).toBeDisabled();
    expect(unionButtons[1]).toBeDisabled();
  });

  it('supports drawing and boolean actions after multi-select', () => {
    render(<App />);

    const canvas = screen.getByTestId('svg-canvas');
    const rectA = screen.getByTestId('shape-source-1');
    const rectB = screen.getByTestId('shape-source-2');

    fireEvent.click(rectA);
    fireEvent.click(rectB, { shiftKey: true });
    fireEvent.click(screen.getAllByRole('button', { name: /^union$/i })[0]);

    expect(screen.queryByText(/rect 1/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/rect 2/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/shape 1/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/path info/i)).toBeInTheDocument();
    expect(screen.getAllByTestId('result-path').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /^rectangle$/i }));
    fireEvent.mouseDown(canvas, { clientX: 300, clientY: 220 });
    fireEvent.mouseMove(canvas, { clientX: 360, clientY: 280 });
    fireEvent.mouseUp(canvas, { clientX: 360, clientY: 280 });

    expect(screen.getAllByText(/rect 1/i).length).toBeGreaterThan(0);
  });

  it('starts rectangle drawing from the visible canvas background', () => {
    render(<App />);

    const canvas = screen.getByTestId('svg-canvas');
    const background = canvas.querySelector('rect[fill="#111827"]');
    expect(background).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^rectangle$/i }));
    fireEvent.mouseDown(background as Element, { clientX: 300, clientY: 220 });
    fireEvent.mouseMove(canvas, { clientX: 360, clientY: 280 });
    fireEvent.mouseUp(canvas, { clientX: 360, clientY: 280 });

    expect(screen.getAllByText(/rect 3/i).length).toBeGreaterThan(0);
  });

  it('maps mouse coordinates into svg viewBox coordinates when drawing', () => {
    render(<App />);

    const canvas = screen.getByTestId('svg-canvas') as unknown as SVGSVGElement;
    const originalGetBoundingClientRect = canvas.getBoundingClientRect.bind(canvas);
    canvas.getBoundingClientRect = () => ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 450,
      bottom: 300,
      width: 450,
      height: 300,
      toJSON: () => ({}),
    }) as DOMRect;

    fireEvent.click(screen.getByRole('button', { name: /^rectangle$/i }));
    fireEvent.mouseDown(canvas, { clientX: 225, clientY: 150 });
    fireEvent.mouseMove(canvas, { clientX: 275, clientY: 200 });
    fireEvent.mouseUp(canvas, { clientX: 275, clientY: 200 });

    const rect = screen.getByTestId('shape-source-3');
    expect(rect.getAttribute('x')).toBe('450');
    expect(rect.getAttribute('y')).toBe('300');
    expect(rect.getAttribute('width')).toBe('100');
    expect(rect.getAttribute('height')).toBe('100');

    canvas.getBoundingClientRect = originalGetBoundingClientRect;
  });

  it('creates a closed pen shape after clicking back to the first anchor', () => {
    render(<App />);

    const canvas = screen.getByTestId('svg-canvas');
    fireEvent.click(screen.getByRole('button', { name: /^pen$/i }));

    fireEvent.mouseDown(canvas, { clientX: 320, clientY: 180 });
    fireEvent.mouseUp(canvas, { clientX: 320, clientY: 180 });
    fireEvent.mouseDown(canvas, { clientX: 460, clientY: 200 });
    fireEvent.mouseUp(canvas, { clientX: 460, clientY: 200 });
    fireEvent.mouseDown(canvas, { clientX: 400, clientY: 320 });
    fireEvent.mouseUp(canvas, { clientX: 400, clientY: 320 });

    expect(screen.getByTestId('draft-pen-start')).toBeInTheDocument();

    fireEvent.mouseDown(canvas, { clientX: 320, clientY: 180 });
    fireEvent.mouseUp(canvas, { clientX: 320, clientY: 180 });

    expect(screen.getAllByText(/shape 1/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/pen shape/i)).toBeInTheDocument();
    expect(screen.queryByTestId('draft-pen-path')).not.toBeInTheDocument();
  });

  it('rejects closing a pen shape with fewer than three anchors', () => {
    render(<App />);

    const canvas = screen.getByTestId('svg-canvas');
    fireEvent.click(screen.getByRole('button', { name: /^pen$/i }));

    fireEvent.mouseDown(canvas, { clientX: 320, clientY: 180 });
    fireEvent.mouseUp(canvas, { clientX: 320, clientY: 180 });
    fireEvent.mouseDown(canvas, { clientX: 460, clientY: 200 });
    fireEvent.mouseUp(canvas, { clientX: 460, clientY: 200 });
    fireEvent.mouseDown(canvas, { clientX: 320, clientY: 180 });
    fireEvent.mouseUp(canvas, { clientX: 320, clientY: 180 });

    expect(screen.queryByText(/shape 1/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('draft-pen-path')).toBeInTheDocument();
  });

  it('supports destructive booleans between a rectangle and a pen-authored shape', () => {
    render(<App />);

    const canvas = screen.getByTestId('svg-canvas');
    fireEvent.click(screen.getByRole('button', { name: /^pen$/i }));

    fireEvent.mouseDown(canvas, { clientX: 140, clientY: 120 });
    fireEvent.mouseUp(canvas, { clientX: 140, clientY: 120 });
    fireEvent.mouseDown(canvas, { clientX: 280, clientY: 120 });
    fireEvent.mouseUp(canvas, { clientX: 280, clientY: 120 });
    fireEvent.mouseDown(canvas, { clientX: 220, clientY: 260 });
    fireEvent.mouseUp(canvas, { clientX: 220, clientY: 260 });
    fireEvent.mouseDown(canvas, { clientX: 140, clientY: 120 });
    fireEvent.mouseUp(canvas, { clientX: 140, clientY: 120 });

    fireEvent.click(screen.getByRole('button', { name: /^select$/i }));
    fireEvent.click(screen.getByTestId('shape-source-1'));
    fireEvent.click(screen.getByTestId('pen-path'), { shiftKey: true });
    fireEvent.click(screen.getAllByRole('button', { name: /^union$/i })[0]);

    expect(screen.queryByTestId('shape-source-1')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('result-path').length).toBeGreaterThan(0);
    expect(screen.getByText(/path info/i)).toBeInTheDocument();
  });

  it('allows dragging boolean result paths after replacement', () => {
    render(<App />);

    const canvas = screen.getByTestId('svg-canvas');
    const rectA = screen.getByTestId('shape-source-1');
    const rectB = screen.getByTestId('shape-source-2');

    fireEvent.click(rectA);
    fireEvent.click(rectB, { shiftKey: true });
    fireEvent.click(screen.getAllByRole('button', { name: /^union$/i })[0]);

    const resultPath = screen.getByTestId('result-path');
    const initialD = resultPath.getAttribute('d');

    fireEvent.mouseDown(resultPath, { clientX: 180, clientY: 140 });
    fireEvent.mouseMove(canvas, { clientX: 220, clientY: 170 });
    fireEvent.mouseUp(canvas, { clientX: 220, clientY: 170 });

    expect(screen.getByTestId('result-path').getAttribute('d')).not.toBe(initialD);
  });

  it('supports ctrl-based undo and redo keyboard shortcuts on non-apple platforms', async () => {
    const user = userEvent.setup();
    render(<App />);

    const canvas = screen.getByTestId('svg-canvas');
    await user.click(screen.getByRole('button', { name: /^rectangle$/i }));
    fireEvent.mouseDown(canvas, { clientX: 300, clientY: 220 });
    fireEvent.mouseMove(canvas, { clientX: 360, clientY: 280 });
    fireEvent.mouseUp(canvas, { clientX: 360, clientY: 280 });
    expect(screen.getAllByText(/rect 3/i).length).toBeGreaterThan(0);

    fireEvent.keyDown(window, { key: 'z', metaKey: true });
    expect(screen.getByTestId('shape-source-3')).toBeInTheDocument();

    await user.keyboard('{Control>}z{/Control}');
    expect(screen.queryByTestId('shape-source-3')).not.toBeInTheDocument();

    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');
    expect(screen.getByTestId('shape-source-3')).toBeInTheDocument();
  });

  it('supports meta-based undo and redo keyboard shortcuts on apple platforms', () => {
    const originalPlatform = window.navigator.platform;
    Object.defineProperty(window.navigator, 'platform', {
      configurable: true,
      value: 'MacIntel',
    });

    render(<App />);

    const canvas = screen.getByTestId('svg-canvas');
    fireEvent.click(screen.getByRole('button', { name: /^rectangle$/i }));
    fireEvent.mouseDown(canvas, { clientX: 300, clientY: 220 });
    fireEvent.mouseMove(canvas, { clientX: 360, clientY: 280 });
    fireEvent.mouseUp(canvas, { clientX: 360, clientY: 280 });
    expect(screen.getByTestId('shape-source-3')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(screen.getByTestId('shape-source-3')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'z', metaKey: true });
    expect(screen.queryByTestId('shape-source-3')).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'z', metaKey: true, shiftKey: true });
    expect(screen.getByTestId('shape-source-3')).toBeInTheDocument();

    Object.defineProperty(window.navigator, 'platform', {
      configurable: true,
      value: originalPlatform,
    });
  });
});
