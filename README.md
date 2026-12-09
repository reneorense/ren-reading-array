# REN Afterhours Reading Array 2.3 — latest-five live edition

Static, zero-cost, responsive article gallery. CSS perspective monitors and optional Three.js WebGL decorative geometry. Articles remain accessible HTML links. The live feed reads the five newest published WordPress posts across all categories. Draft, scheduled, private, password-protected, and stale fallback articles are excluded. No API keys or credentials.

## Deploy
GitHub Pages serves this repository from the main branch. The WordPress homepage keeps its native carousel and links to this separate 3D Reading Array.

## Dependencies
Three.js r180 / npm 0.180.0, including RoundedBoxGeometry, MIT: https://github.com/mrdoob/three.js/tree/r180. Version-pinned jsDelivr ES module imports; no paid assets. Existing WordPress images are linked, not redistributed.

## Selection rules
- WordPress public REST API: status=publish, orderby=date, order=desc, per_page=5.
- All categories compete in one newest-first list; no one-per-category balancing.
- The page refreshes from WordPress on load, every two minutes while visible, and when returning to a tab after two minutes. Refresh remains available for an immediate check. No GitHub rebuild or manual copy is needed when a post is published or its featured image changes.
- Featured images use the exact WordPress attachment assigned to each post, preferring a resized variant and falling back to its full-size asset.
- If the live API is unavailable on first load, the array remains empty and displays a retry message instead of exposing unpublished posts.
