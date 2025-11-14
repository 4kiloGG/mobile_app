# Courses UX Redesign (Coursera-inspired)

This document outlines a pragmatic plan to restructure our course experience to mirror the clarity and efficiency of Coursera/DeepLearning.AI while fitting our existing data model (courses → offerings → weeks → sessions → blocks → resources).

## Goals
- Make it effortless to find “what’s next” and complete a week.
- Provide a consistent top-level navigation within a course: Home, Grades, Forums, Notes, Resources.
- Present weekly content as expandable modules with lesson metadata (type, duration) and per-user progress.
- Enable offline-friendly downloads on each resource and a resume flow.

## Information Architecture
- Course shell (top tabs)
  - Home: weekly modules, upcoming banner (e.g., deadlines), quick actions.
  - Grades: simple table + overall progress.
  - Forums: linked to our community route scoped by course.
  - Notes: user’s private notes per resource/session with search.
  - Resources: flat list of course resources, filters by type.

- Home (weekly view)
  - Sticky Week Switcher (current, previous, next) + “jump to” modal.
  - Optional banner: “Reset my deadlines / Set reminders”.
  - Section groups (e.g., Intro, Setting up your goal), each with LessonCard rows:
    - Icon by type (Video, Reading, Quiz, Assignment, Discussion)
    - Duration and/or pages
    - Completion checkbox
    - Download button (if downloadable)

## Component System
- Atoms
  - IconByResourceType
  - DurationPill / ProgressPill
  - DownloadButton (states: idle, queued, downloading, done)
  - Checkbox (interactive)
- Molecules
  - LessonCard (title, type, duration, state, onPress)
  - WeekHeader (title, notes, expand/collapse)
  - StickyWeekSwitcher (segmented, swipeable)
- Organisms
  - WeeklyModulesList (read-only) — exists
  - WeekBrowser (expandable sessions + blocks + resources) — exists
  - CourseTopTabs (top tab navigator shell)

## Navigation
Use expo-router with nested route group under `/(main)/hub/courses/(course)` to host top tabs:
- `(course)/home.tsx`
- `(course)/grades.tsx`
- `(course)/forums.tsx`
- `(course)/notes.tsx`
- `(course)/resources.tsx`

## Data & Progress
- Read curriculum from `/courses/offerings/{id}/curriculum`.
- Progress (proposed): `resource_progress(user_id, resource_id, status, completed_at)`; fallback to local storage until backend table is added.
- Duration: `resources.estimated_minutes` (if missing, display type label only).

## Visual Style
- Dark-friendly palette (we already use ThemeContext + nativewind tokens).
- Dense list rows with clear hierarchy; visible affordances for download and completion.

## Rollout Plan
1) Scaffold top tabs and new route group (no breaking changes).
2) Compose Home using existing `WeekBrowser`; add segmented week switcher and LessonCard styling.
3) Wire progress (local first), add optimistic toggles.
4) Add downloads (expo-file-system), start with PDFs/images, later video.
5) Polish (skeletons, virtualization, a11y, RTL).

## Acceptance Criteria (Phase 1)
- Navigate into a course → see top tabs. Default lands on Home.
- Home shows current week expanded and others collapsed; each lesson row shows type and a placeholder duration.
- Tapping a lesson navigates to the resource/session detail.
- Progress checkbox toggles locally and persists across app restarts.
- Resources tab lists all resources with filters by type.

## Risks / Dependencies
- Backend progress table & RLS (if we choose server-side progress).
- Video download policy and storage cost.
- Very large courses → ensure list virtualization.
