---
description: Apply the "Mature SaaS" professional design system to a React page or component.
---

# Mature SaaS Design System Workflow

Use this workflow whenever the user asks to "redesign", "style", or "fix the UI" of a page to match the project's professional standard.

## 1. Layout System (The "Fit-to-Page" Frame)
- **Viewport Lock**: Outer container must have `height: 100vh` and `overflow: hidden`.
- **Scroll Area**: Only the internal content area (`flex: 1`) should have `overflow-y: auto`.
- **Sidebar Integrity**: The main container must have `width: 100%` and `margin: 0`. **Zero gaps allowed** next to the sidebar.

## 2. Visual Hierarchy & Typography
- **Background Aesthetics**:
  - **Base**: `#F8FAFC` (Slate 50).
  - **Pattern**: Technical Dot Grid (`radial-gradient(#CBD5E1 1.5px, transparent 1.5px)` with `background-size: 24px 24px`).
  - **Ambient Glows**:
    - Top Center: Indigo spread (`rgba(99, 102, 241, 0.15)`).
    - Bottom Right: Violet accent (`rgba(139, 92, 246, 0.1)`).
- **Typography**:
  - Primary Text: `#1E293B` (Slate 800) - NEVER use pure black.
  - Secondary Text: `#475569` (Slate 600) or `#64748B` (Slate 500).
- **Headings**: Use `semi-bold` (600/700) weights. Letter spacing `-0.02em` for headings > 1rem.
- **Spacing**: Use generous, uniform spacing (e.g., `padding: 2rem`, `gap: 1.5rem`).

## 3. The Control Bar (Header)
- **Sticky**: `position: sticky; top: 0; z-index: 10`.
- **Glass Effect**: `background: rgba(255,255,255,0.9); backdrop-filter: blur(12px)`.
- **Content**: Consolidate Title, Stats, Filters, and Actions into this single row.

## 4. Interactive Elements
- **Primary Action (Creation)**:
  - **Gradient**: `linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)` (Indigo to Violet).
  - **Shadow**: Colored glow (e.g., `rgba(99, 102, 241, 0.25)`).
  - **Hover**: `translateY(-1px)` and slightly brighter/deeper shadow.
- **Secondary Actions**: White background, Slate-200 border. Darken to Slate-50 on hover.

## 5. Empty States & Placeholders
- **Theme**: **Indigo/Slate** (NO GREEN).
- **Background**: Soft Gradient (e.g., `#F8FAFC` to `#EFF6FF`).
- **Border**: Dashed Indigo-300 (`#A5B4FC`).
- **Icon**: Large, centered, Indigo-500 (`#6366F1`).

## 6. Constraints
- **Responsiveness**: Use `grid-template-columns: repeat(auto-fill, minmax(280px, 1fr))` for cards.
- **No Neon**: Avoid highly saturated colors outside of small accents.
