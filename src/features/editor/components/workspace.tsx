import { TopToolbar } from './top-toolbar';
import { LeftPanel } from './left-panel';
import { RightPanel } from './right-panel';
import { BottomStack } from './bottom-stack';
import { SvgCanvas } from '../canvas/svg-canvas';

export function Workspace() {
  return (
    <div className="app-shell">
      <TopToolbar />
      <div className="workbench">
        <LeftPanel />
        <main className="workspace-panel">
          <div className="workspace-header">
            <h1>Boolean Playground</h1>
            <p>React + SVG workbench for rectangle boolean operations.</p>
          </div>
          <SvgCanvas />
        </main>
        <RightPanel />
      </div>
      <BottomStack />
    </div>
  );
}
