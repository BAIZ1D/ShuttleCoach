---
created: 2026-12-08T01:25:00Z
title: Remove AI-style icons (Zap, Dumbbell, Sparkles) and pill badges across the app
area: ui
priority: high
---

## User Feedback (2026-12-08)

> "I want all the AI like icons and pills gone from the app. It's very obvious AI design. The thunderbolt, the barbell, the sparkle and also the pills. Come on, no AI like design choices. Other than that, okay. Use tried and tested app designs for those. Use internet if needed too."

## Scope

Audit `frontend/src/` and replace:
1. AI-cliché Lucide icons (`Zap`/thunderbolt, `Dumbbell`/barbell, `Sparkles`/sparkle, etc.) with authentic, minimal sports/tactical/utility iconography or clean typography.
2. Pill-shaped badges (`rounded-full` status pills, chip clusters, decorative badges) with grounded, tried-and-tested mobile sports/coaching UI patterns (segmented controls, clean inline metadata rows, tabular numbers, subtle dividers, standard iOS/Material list & toolbar conventions).
