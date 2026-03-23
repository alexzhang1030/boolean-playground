import { useEffect } from 'react';
import './app.css';
import { AppShell } from './app-shell';
import { useEditorStore } from '../features/editor/store/editor-store';

function isApplePlatform() {
  return /Mac|iPhone|iPad|iPod/.test(window.navigator.platform);
}

export default function App() {
  useEffect(() => {
    useEditorStore.getState().reset();

    const handleKeyDown = (event: KeyboardEvent) => {
      const usesMeta = isApplePlatform();
      const hasExpectedModifier = usesMeta ? event.metaKey : event.ctrlKey;
      if (!hasExpectedModifier) return;

      const key = event.key.toLowerCase();
      if (key !== 'z') return;

      event.preventDefault();
      if (event.shiftKey) {
        useEditorStore.getState().redo();
        return;
      }
      useEditorStore.getState().undo();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return <AppShell />;
}
