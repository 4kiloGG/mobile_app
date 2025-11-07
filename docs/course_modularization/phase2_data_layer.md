# Course Modularization – Phase 2 (Data & Services Layer)

## Completed This Iteration
- **Schema scaffolding**: Added `schemas/courses/` with Zod contracts for courses, offerings, curriculum weeks/sessions, and admin mutations.
- **Service modularization**: Split course API helpers into `services/courses/{listings,offerings,admin}.ts` and updated `services/courses.ts` to wrap the new modules for backward compatibility.
- **Attendance integration**: Introduced typed helpers for offering schedules and current session windows to align mobile logic with backend gating.
- **Data validation**: All outgoing payloads now run through Zod validators before POST requests, preventing malformed requests from reaching the API.
- **Reusable hooks**: Implemented `useCourseOffering` and `useCourseSchedule` on top of React Query for typed, cached access to offering details, schedules, and attendance windows.
- **Cache invalidation helpers**: Added shared mutation helpers so offering updates and attendance events automatically refresh the relevant cached queries.
- **Caching layer**: Adopted `@tanstack/react-query`, exposing a shared query client with React Native focus integration for consistent caching across course screens.
- **Service regression tests**: Added Jest coverage for course offering mutations and attendance flows to verify cache invalidation paths.
- **Hook regression tests**: Added Jest suites for `useCourseOffering` and `useCourseSchedule` to validate React Query fetch, refresh, and error handling paths.
- **First UI consumer**: Migrated the student course overview flow to the new hooks, surfacing weekly modules, attendance window state, and recordings from the typed data layer.
- **Shared course context**: Added a lightweight `CourseProvider` so hub screens remember the active course/offering while navigating the modular experience.

## Next (Phase 2 Continuation)
1. Finish migrating all course-facing screens (session detail, attendance history, admin flows) to the modular hooks and schemas.
2. Expand `CourseContext` with derived schedule helpers and persistence so student screens can preselect offerings without query params.
3. Plan the rollout strategy (feature flags or staged screens) to toggle the new modular course experience without disrupting production traffic.

## Open Questions / Dependencies
- Confirm backend payload for offering creation/update (recurrence, instructor metadata) before finalizing request schemas.
- Determine whether session blocks and resources require separate fetch endpoints or ship within the schedule payload at scale.
- Validate if manual attendance should bypass window enforcement for admin flows so mobile can surface accurate messaging.
