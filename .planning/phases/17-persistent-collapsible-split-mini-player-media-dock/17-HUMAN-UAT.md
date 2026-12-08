---
status: partial
phase: 17-persistent-collapsible-split-mini-player-media-dock
source: [17-VERIFICATION.md]
started: 2026-12-08T01:13:30Z
updated: 2026-12-08T01:13:30Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. Live Camera real MediaStream persistence across expanded ↔ minimized on mobile browser
expected: Starting Live Camera auto-minimizes into the 56px mini-player strip with a live 64x44px video preview, pose/shuttle tracking keeps updating the tactical court below without flickering or re-prompting camera permissions, and tapping Expand/Minimize preserves the stream uninterrupted until Stop is tapped.
result: [pending]

### 2. 360px mobile portrait layout & touch-target ergonomics of expanded splits and 56px mini-player / rally stepper
expected: On a 360px-wide mobile viewport in both Green and Dark themes across EN/ID/MS/TH, the expanded LiveCameraDock (<=42dvh), expanded VideoAnalysisDock (<=45dvh), 56px LiveCamera mini-player, and 5-slot VideoAnalysis rally stepper (< Prev | Shot N/M · Stroke | Next > | Expand | Close) show zero horizontal overflow, legible truncation, and comfortable 48px touch targets above an interactive court.
result: [pending]

### 3. Calibration handoff visual flow while Live Camera is active
expected: Tapping Court Line Setup from an active LiveCameraDock minimizes the dock into Row 2, opens CourtCalibrationModal cleanly above it, and saving calibration immediately updates court projection without interrupting the camera stream.
result: [pending]

## Summary

total: 3
passed: 0
issues: 0
pending: 3
skipped: 0
blocked: 0

## Gaps
