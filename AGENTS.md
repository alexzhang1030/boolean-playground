# Agent Context & Project Guidelines

## Journey Memory System
**Use `journey/` as the shared project memory across agent sessions.**

- **Read `journey/design.md` first** at the start of each session. It is the canonical snapshot of the project: current strategy, key design decisions, trade-offs, constraints, and scope.
- **Use `journey/logs/`** for chronological process notes, progress, experiments, and failed paths.
- **Use `journey/research/`** for research notes and background findings.
- **Update `journey/design.md`** whenever the effective understanding of the project changes. Do not leave important decisions or trade-offs only in logs.
- **For any new project, planning-focused request, or sufficiently complex task**, start with a fresh plan and write it to `journey/plans/YYYY-MM-DD-{title}.md` before implementing. Treat files in `journey/plans/` as the canonical plans. As work progresses, record concise updates in `journey/logs/YYYY-MM-DD-{title}.md` using the same date and title convention. In chat, provide only a brief summary and the relevant file path(s).

## Package Manager
**IMPORTANT: This project uses Bun, NOT npm/yarn/pnpm**

```bash
# ✅ Correct
bun install
bun run dev
bun run build

# ❌ Wrong
npm install
npm run dev
```

## Development Workflow
**ALWAYS commit current work before starting new changes:**

```bash
# Before implementing new features or making changes
git add -A
git commit -m "descriptive message"
```

This ensures:
- Clean checkpoints for rollback
- Clear change history
- Safe experimentation
- Easy git bisect debugging

## Project Overview
This is a Kyub-inspired voxel-based 3D modeling tool for laser-cut furniture design.

**Core Concept:**
- Build 3D models from cube units (Boxels)
- Automatically generate flat cutting patterns (Plates)
- Create finger joints for assembly
- Export SVG/DXF for laser cutting

## Tech Stack
- **Runtime:** Bun
- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8
- **3D:** Three.js via @react-three/fiber + @react-three/drei
- **State:** Zustand
- **Geometry:** clipper2-js for polygon operations
- **Icons:** lucide-react

## Architecture
```
User Interaction → Zustand Store → Boxel Components → Geometry Utils → Plate Generation
```

## Current Implementation Status

### ✅ Completed
- Basic 3D environment (studio lighting, camera, shadows)
- Boxel add/remove/select system
- Face-normal based placement
- Radial menu UI (tool switching)
- Plate generation algorithm (face merging via Clipper2)
- Basic rotation and push/pull

### 🚧 In Progress / Missing
- [ ] Finger joint generation (THE core feature)
- [ ] SVG export
- [ ] Undo/Redo system
- [ ] Proper push/pull (extend geometry, not just scale)
- [ ] Matrix mode (non-orthogonal building)
- [ ] Wood texture + burnt edge materials
- [ ] Assembly labeling
- [ ] Nesting algorithm

## Key Files
- `src/store.ts` - Zustand state management
- `src/types.ts` - TypeScript interfaces
- `src/utils/geometry.ts` - Plate calculation & Clipper2 integration
- `src/components/Boxel.tsx` - Individual boxel component
- `src/components/Plate.tsx` - Merged plate visualization
- `src/components/UI/RadialMenu.tsx` - Tool selection UI

## Development Commands
```bash
bun run dev      # Start dev server
bun run build    # Production build
bun run lint     # ESLint check
bun run preview  # Preview production build
```

## Important Notes
- Boxels use integer grid coordinates (snapping)
- Plates are grouped by plane equation: normal·point = constant
- Clipper2 operates at 1000x scale for integer precision
- Material thickness will be critical for joint calculations (not yet implemented)

## Next Priorities
Based on TODOS.md and current state:
1. Improve push/pull mechanics
2. Implement undo/redo
3. Generate finger joints
4. SVG export functionality
