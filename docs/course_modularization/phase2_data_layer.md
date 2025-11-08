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
- **Context persistence**: Persist the last-offering selection in `CourseContext` via AsyncStorage with hydration guards so course navigation restores the prior state without query params.
- **Derived offering data**: Exposed the active offering detail and refresh helper through `CourseContext`, updating hub screens to reuse the shared fetch instead of duplicating queries.
- **Schedule-derived resources**: Aggregated session resources inside `CourseContext`, replaced the legacy recordings feed with a resource list, and introduced shared course components for offerings, attendance, and weekly modules.
- **Resource detail screen**: Added a dedicated resource detail view powered by the shared context and resource detail endpoint, completing the student-facing resource flow.

## Next (Phase 2 Continuation)
1. Layer additional derived helpers onto `CourseContext` (e.g., memoized lookup tables, formatted resource metadata) so downstream screens avoid duplicating logic.
2. Finish migrating the remaining admin tooling and legacy course flows onto the modular hooks, ensuring they respect the persisted offering state and the new resource model.
3. Plan the rollout strategy (feature flags or staged screens) to toggle the new modular course experience without disrupting production traffic.

## Open Questions / Dependencies
- Confirm backend payload for offering creation/update (recurrence, instructor metadata) before finalizing request schemas.
- Determine whether session blocks and resources require separate fetch endpoints or ship within the schedule payload at scale.
- Validate if manual attendance should bypass window enforcement for admin flows so mobile can surface accurate messaging.
