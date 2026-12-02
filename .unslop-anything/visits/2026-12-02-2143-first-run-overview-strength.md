# RIDGE UX treatment

Baseline: [first-run, overview, and strength review](2026-12-02-1912-first-run-overview-strength.md).

**Score — 21/24, up from 11/24.** Task path 2 → 3 · Truth 0 → 4 · Web conventions 2 → 4 · States and input 2 → 4 · Access 2 → 3 · Product specificity 3 → 3. The exercise-specific controls and previous-performance hint serve the recording task. The overview keeps the approved standard sidebar, cards, table, and chart.

## Changes

- Strength fields preserve comma and point during entry and normalize the value on blur. New sets open with null measurements. The explicit duplicate button copies a set. Completion checks the exercise's required fields and exposes its state with `aria-pressed`. Set and exercise deletion can be undone without replacing unrelated edits. [Editor](../../frontend/src/pages/WorkoutEditorPage.tsx)
- The edit route mounts the form after loading the requested workout or recovering its matching IndexedDB draft. Failed loading offers retry, and missing records offer a path back to the journal. The create request keeps its original payload across ambiguous failures, so a response lost after commit can be retried against the same workout. [Editor loader](../../frontend/src/pages/WorkoutEditorPage.tsx), [draft synchronization](../../frontend/src/features/workouts/useWorkouts.ts)
- The overview and picker display loading, request failure, retry, and successful empty states. Cached data remains available after a failed refresh. The weekly chart uses full paginated results, adds the count scale and weekly total, and waits for data before rendering. Duplicate retries preserve the request ID and date. The recent workout title is a real link. [Overview](../../frontend/src/pages/DashboardPage.tsx), [picker](../../frontend/src/features/workouts/ExercisePickerDialog.tsx)
- One compact summary card replaces four separate cards. The first workout link moved from about 825 CSS px to 501 CSS px on the 375 px fixture. Calendar-count captions match the completed-only totals. The exercise heading has fewer competing numbers. The 768 px editor header wraps within the available space. [Overview](../../frontend/src/pages/DashboardPage.tsx), [editor](../../frontend/src/pages/WorkoutEditorPage.tsx)
- Primary actions on the scoped screens and shared top bar use the existing shadcn/ui secondary variant. Idle text contrast for login and finish moved from 2.94:1 to 16.44:1 in light mode and 14.50:1 in dark mode. The coral chart and focus colors continue to convey data and focus. [Login](../../frontend/src/pages/LoginPage.tsx), [top bar](../../frontend/src/app/AppShell.tsx)

## Verification

- `make lint`, `make test` with a disposable PostgreSQL instance, and `npm --prefix frontend run build` passed. The frontend suite passed six tests. Two existing Playwright scenarios passed in Chromium against the built app and disposable Go/PostgreSQL backend, including persistence after reload and account isolation.
- Additional browser runs verified comma and point input, blank measurement payloads, required fields, undo, keyboard navigation, duplicate retry, contextual API failures, and Escape focus restoration. A committed POST whose response was lost was retried and patched under the same ID. An offline draft was reopened and synchronized after reconnection.
- Captured both themes at 375, 768, 1280, and 1920 CSS px. Checked the overview and strength editor under native Chromium 200% page zoom at 1280 physical layout px (640 CSS px) and under 200% root text size at 320 and 640 CSS px. At 768 CSS px, the entire 44 px delete button could be clicked. Before and after captures are in `/private/tmp/ridge3-unslop-review`.
- The detector scanned ten changed application files and returned zero findings. Performance was not profiled. A physical phone, live screen reader, and production deployment were outside the run.

## Visual self-check

- The overview retains the common dashboard shell. Recent workouts, the recovery check-in, and completed-workout counts give it training context. The editor's exercise-specific controls carry the strongest product character.
- The previous-performance hint stays by the current movement. The overview shows the number of journal entries beside the week range and on the chart scale.
- The overview has three fewer summary cards. Neutral primary buttons prioritize contrast, and the coral bar marks recorded activity. Set completion has a check icon and a programmatic state.
- The new-entry menu stays in the header. The recent workout is one link, and the editor actions wrap. A fresh visual reviewer flagged crowded set numbering and the unlabelled chart value. The final pass simplified the set label and added the chart total and scale. The existing check-in links and header action placement were preserved.
