# Design System & Component Catalog

**Design Language**: Evidence-First Supervisor Console  
**Typography**: Inter (Latin) with Noto Sans Devanagari (Marathi / Hindi)  
**WCAG Target**: WCAG 2.2 Level AA  
**Tokens File**: `src/styles/tokens.css`  

---

## 1. Color Tokens & Semantic Roles

| Token | Light Value | Dark Value | Semantic Purpose |
|:---|:---:|:---:|:---|
| `--brand-primary` | `#0F766E` (Deep Teal) | `#5EEAD4` (Teal Mint) | Primary action buttons, active navigation, brand accents. |
| `--brand-secondary` | `#4338CA` (Indigo) | `#A5B4FC` (Periwinkle) | Secondary controls, speed toggles, cluster borders. |
| `--surface-canvas` | `#F7F9F8` | `#0B1412` | Viewport background canvas. |
| `--surface-card` | `#FFFFFF` | `#14211E` | Elevated data cards, tables, panels. |
| `--text-primary` | `#0F172A` | `#F8FAFC` | Primary headings, table data (contrast ratio $> 11:1$). |
| `--text-secondary` | `#475569` | `#94A3B8` | Subtitles, table headers, metadata ($> 4.8:1$). |
| `--success` | `#15803D` (Forest Green) | `#4ADE80` (Light Green) | Verified status, affirmative consent, clean risk. |
| `--warning` | `#B45309` (Warm Amber) | `#FBBF24` (Amber Gold) | Medium risk, needs review, quota warnings. |
| `--danger` | `#B91C1C` (Crimson) | `#F87171` (Coral Red) | High risk, blackout active, purge confirmation. |

---

## 2. Reusable Component Catalog

### 2.1 `app-audio-player` (`AudioPlayerComponent`)
- **Location**: `src/app/shared/components/audio-player/audio-player.component.ts`
- **Inputs**:
  - `audioSrc: string` (signed streaming URL or blob)
  - `startMs?: number` / `startHighlightMs?: number` (clip loop start)
  - `endMs?: number` / `endHighlightMs?: number` (clip loop end)
  - `durationSeconds?: number`
- **Features**:
  - 40-bar deterministic SVG waveform envelope.
  - Interactive scrubbing: click anywhere on waveform to seek audio.
  - Variable speed playback controls: `1.0x`, `1.25x`, `1.5x`, `2.0x`.
  - Accessible keyboard shortcuts (Space/Enter to toggle playback).

### 2.2 `app-dialog` (`DialogComponent`)
- **Location**: `src/app/shared/components/dialog/dialog.component.ts`
- **Inputs**: `isOpen: boolean`, `title: string`, `subtitle?: string`
- **Outputs**: `closed: EventEmitter<void>`
- **Accessibility & Focus Trap**:
  - Automatically captures focus on the first interactive element upon opening.
  - Restricts Tab / Shift+Tab cycling within the dialog perimeter.
  - Listens for Escape key (`keydown.escape`) to dismiss.
  - Sets `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`.

### 2.3 `app-status-chip` (`StatusChipComponent`)
- **Location**: `src/app/shared/components/status-chip/status-chip.component.ts`
- **Inputs**: `status: 'verified' | 'needs_review' | 'disputed' | 'pending'`
- **Design Principle**: Color is never used alone. Pairs background tint with high-contrast text and dual icons (`✓ Verified`, `⚡ Needs Review`, `✕ Disputed`, `○ Pending`).

### 2.4 `app-risk-chip` (`RiskChipComponent`)
- **Location**: `src/app/shared/components/risk-chip/risk-chip.component.ts`
- **Inputs**: `level: 'low' | 'medium' | 'high'` (or alias `risk`)
- **Outputs**: Visual chip (`✓ LOW RISK`, `⚡ MED RISK`, `⚠ HIGH RISK`).

### 2.5 `app-kpi-card` (`KpiCardComponent`)
- **Location**: `src/app/shared/components/kpi-card/kpi-card.component.ts`
- **Inputs**: `label: string`, `value: string | number`, `subtext?: string`, `trend?: string`, `tone?: 'default' | 'success' | 'warning' | 'danger'`

### 2.6 `app-toast-container` (`ToastComponent`)
- **Location**: `src/app/shared/components/toast/toast.component.ts`
- **Service**: `ToastService` (`info()`, `success()`, `warning()`, `error()`)
- **Accessibility**: Renders in fixed viewport with `role="region" aria-live="polite"`. Auto-dismisses after 5 seconds with visible dismiss button.

---

## 3. Keyboard & Assistive Technology Navigation

| Key / Shortcut | Context | Action |
|:---|:---|:---|
| **Tab / Shift+Tab** | Global Viewport | Cycles sequential focus through interactive controls. |
| **Tab (First Press)** | Global Top | Focuses `.skip-link` ("Skip to main content") bypassing sidebar. |
| **Enter / Space** | Data Tables | Opens detail drawer / inspector for the selected survey row. |
| **Escape (ESC)** | Modals & Drawers | Closes open dialog and returns focus to triggering element. |
| **Space** | Audio Waveform | Plays / pauses currently loaded audio segment. |

