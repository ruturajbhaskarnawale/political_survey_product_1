# ADR-004: Privacy-Safe Geospatial & Map Visualization Architecture

**Status**: Accepted  
**Date**: 2026-10-29  
**Deciders**: Security Reviewer, Product Designer, Senior Angular Architect  

---

## Context
The supervisor portal must visualize survey collection locations, surveyor walking paths, GPS accuracy circles, and geographic clustering anomalies to detect ghost interviews.

**Regulatory & Security Constraints**:
- Under India's Digital Personal Data Protection (DPDP) Act 2023, exact GPS coordinates of surveyed citizens constitute sensitive field telemetry.
- Third-party commercial map tiles (e.g. Google Maps SDK, Mapbox API) leak surveyor and respondent coordinates, IP addresses, and request headers to external cloud analytics.

## Options Considered
1. **Google Maps Platform / Mapbox GL**: Feature-rich, but requires external API keys and transmits user coordinates to commercial servers.
2. **Leaflet with Privacy-Safe Tile Server / Self-Hosted Vector Tiles**: Lightweight (~40 kB), open-source, supports client-side tile caching and zero telemetry tracking.
3. **Static SVG Assembly Constituency Choropleths**: Simple SVG boundary paths without interactive street-level zooming.

## Decision
Adopt **Leaflet (`leaflet` + `@types/leaflet`) with Privacy-Safe Raster / Self-Hosted OpenStreetMap Tiles**:
1. **No External Coordinates Transmitted**: Tile requests are generic XYZ raster tiles. Citizen GPS coordinates are rendered strictly client-side as Leaflet circle/marker overlays.
2. **Accuracy Radius Visualization**: Render an SVG accuracy circle around every survey coordinate based on `accuracy_radius_meters`.
3. **Mock Location Indication**: Flag coordinates with `is_mock_location == true` using a high-contrast warning marker with exclamation icon (never color alone).
4. **Offline / Fallback Mode**: If tile fetching is blocked or offline, degrade gracefully to an SVG coordinate scatterplot without crashing.

## Consequences
- **Positive**: Strict DPDP compliance; zero third-party telemetry leakage; lightweight bundle footprint.
- **Negative**: Requires adding `leaflet` dependency (~40 kB gzipped) and Leaflet CSS styles to the build assets.

