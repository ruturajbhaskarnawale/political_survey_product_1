# ADR-003: Data Visualization & Charting Strategy

**Status**: Accepted  
**Date**: 2026-10-29  
**Deciders**: Senior Angular Architect, Product Designer  

---

## Context
The supervisor console requires clear, accessible data visualizations:
- Bar charts for booth completion and quota progress.
- Dot plots with 95% confidence intervals for demographic and margin-of-error distributions.
- Sparklines for temporal survey submission trends.
- Word Error Rate (WER) and latency percentiles.

The specification mandates:
- Every chart must have an accessible alternate table view.
- Colors must be paired with text/icons (never rely on color alone).
- Clean rendering in both light and dark mode.
- High performance without excessive bundle weight.

## Options Considered
1. **Chart.js 4 (`chart.js`)**: Already listed in `package.json` at `^4.6.1`. Lightweight canvas charting with modular tree-shaking (~60 kB).
2. **Apache ECharts (`echarts`)**: Comprehensive charting library, but very large bundle weight (>400 kB) and complex Angular wrapper setup.
3. **Pure SVG / CSS Custom Micro-Charts**: Native SVG components for sparklines and interval dot plots.

## Decision
Adopt a **Hybrid Approach**:
1. **Chart.js 4**: For complex aggregate charts (distribution histograms, multi-series trend lines, confusion matrix).
2. **Native SVG / CSS Micro-Components**: For inline sparklines, quota progress bars, and dot-plots with confidence intervals.
3. **Mandatory Table Alternate (`<table class="sr-only">` or Toggle)**: Every chart card must include a toggle to view the underlying raw data table for full WCAG 2.2 AA screen-reader accessibility.

## Consequences
- **Positive**: Leverages existing pinned dependency (`chart.js`); minimizes bundle overhead; ensures 100% accessible tabular alternatives.
- **Negative**: Canvas-based Chart.js tooltips require custom styling hooks to conform to custom dark/light theme tokens.

