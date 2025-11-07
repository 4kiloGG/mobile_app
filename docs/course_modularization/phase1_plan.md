# Course Modularization Integration – Phase 1 Deliverable

## Target Directory Structure (Post-Refactor)

```
mobile_app/
├── app/
│   ├── (main)/
│   │   ├── hub/
│   │   │   ├── courses/
│   │   │   │   ├── index.tsx                # Course landing w/ weekly modules
│   │   │   │   ├── offering-detail.tsx      # Offering-level summary & progress
│   │   │   │   ├── session-detail.tsx       # Session objectives/resources view
│   │   │   │   └── attendance-history.tsx   # Student per-offering attendance log
│   │   │   └── attendance/
│   │   │       ├── scanner.tsx              # Reskinned QR scanner entry point
│   │   │       └── status-card.tsx          # Shared component for window state
│   │   └── (admin)/
│   │       └── courses/
│   │           ├── index.tsx                # Admin course list (lightweight)
│   │           └── manager/
│   │               ├── wizard.tsx           # Course → Offering → Week → Session stepper
│   │               ├── offering-editor.tsx  # CRUD + scheduling for offerings
│   │               ├── week-editor.tsx      # Manage weekly modules & sessions
│   │               ├── session-editor.tsx   # Attach resources/assignments
│   │               └── attendance-dashboard.tsx
│   └── _layout.tsx
├── components/
│   ├── attendance/
│   │   ├── AttendanceScreen.tsx             # Student scanner shell (refactored)
│   │   ├── QRCodeGenerator.tsx              # Admin generator w/ offering support
│   │   └── ManualAttendanceForm.tsx         # Moderator bulk entry (offering-aware)
│   ├── courses/
│   │   ├── CourseProgressHeader.tsx
│   │   ├── WeeklyAccordion.tsx
│   │   ├── SessionCard.tsx
│   │   └── ResourceList.tsx
│   └── shared/
│       └── EmptyState.tsx
├── contexts/
│   ├── CourseContext.tsx                    # Provides active course/offering state
│   └── CourseAdminContext.tsx               # Admin-only editing helpers
├── hooks/
│   ├── useCourseSchedule.ts
│   ├── useCourseOffering.ts
│   ├── useAttendanceWindow.ts
│   └── useCourseResources.ts
├── schemas/
│   ├── attendance.ts                        # Updated with offering + window types
│   ├── courses/
│   │   ├── index.ts                         # Barrel export
│   │   ├── course.ts                        # Course + offering metadata
│   │   ├── curriculum.ts                    # Week/session/resource schemas
│   │   └── admin.ts                         # Payloads for CRUD operations
├── services/
│   ├── attendance.ts                        # Offering-aware QR/manual calls
│   ├── courses/
│   │   ├── listings.ts                      # Student/admin overview fetches
│   │   ├── offerings.ts                     # CRUD + schedule endpoints
│   │   ├── sessions.ts                      # Session detail/resources
│   │   └── admin.ts                         # Admin mutations (enroll, assets)
│   └── cache/
│       └── queryClient.ts                   # React Query setup + keys
├── state/
│   ├── courseStore.ts                       # Optional Zustand for optimistic updates
│   └── featureFlags.ts                      # Remote config toggles for rollout
└── tests/
    ├── components/
    ├── hooks/
    └── services/
```

## Phase 1 – Requirements & Inventory Findings

### 1. Backend Contract Inventory

| Capability | Method | Endpoint | Notes |
|------------|--------|----------|-------|
| Student course list | GET | `/courses/my` | Returns enrolled course summaries |
| Offering weekly schedule | GET | `/courses/offerings/{offering_id}/schedule` | Week → sessions payload (requires new schema mapping) |
| Current session window | GET | `/courses/offerings/{offering_id}/sessions/current` | Used to decide attendance action states |
| Course curriculum (admin) | GET | `/courses/{course_id}/curriculum` (to confirm) | Validate when backend exposes combined view |
| Attendance QR scan | POST | `/attendance/qr` | Payload returns `course_offering_id` when applicable |
| Manual attendance | POST | `/attendance/manual` | Accepts `course_offering_id` or course/event id |
| Attendance listing | GET | `/attendance?course_offering_id=` | Cursor/list support, admin only |
| QR generation | GET | `/attendance/qr/offering/{offering_id}` | New image payload for schedule-specific QR |
| Course recordings | GET | `/courses/{course_id}/recordings` | Ensure session association exists |
| Enrollment management | POST/DELETE | `/courses/{course_id}/enrollments` | Confirm compatibility with offerings |
| Media upload | POST | `/media/upload?entity=course&entity_id=` | Reuse for session assets |

Pending validation:
- API for creating/updating offerings & sessions (identify final routes once backend exposes writer services).
- Curriculum content (resources, assignments) endpoints—coordinate with backend before Phase 2.

### 2. Existing Mobile Usage Audit

- **Services touching courses:** `services/courses.ts` (flat course + recordings API), `services/attendance.ts` (course/event QR only) require rework to split per module.
- **UI consumers:** `app/(main)/hub/my-courses.tsx`, `hub/course.tsx`, admin manager screen, and shared components rely on legacy course-centric payloads.
- **Gaps:** No concept of offerings/weeks; attendance screen assumes `course:` or `event:` payload; admin flow lacks timetable editing.

### 3. Persona Goals & Outcomes

- **Student**: view assigned offering roadmap, understand weekly objectives, know when attendance window is open, revisit past sessions.
- **Instructor/Moderator**: quickly generate/share offering QR, monitor attendance live, perform manual corrections, upload session-specific assets.
- **Admin**: configure offerings, curate weekly modules, enrol cohorts, ensure compliance across multiple offerings.

### 4. Data Contract Drafts (Zod Outline)

- `CourseSummarySchema`: mirrors backend minimal course metadata.
- `CourseOfferingSchema`: `{ id, course_id, title, start_date, end_date, instructor, timezone, weeks: WeekSchema[] }`.
- `WeekSchema`: `{ index, topic, start_date, end_date, sessions: SessionSchema[] }`.
- `SessionSchema`: `{ id, title, description, scheduled_start, scheduled_end, resources: ResourceSchema[], attendance_window: AttendanceWindowStatusSchema }`.
- `AttendanceWindowStatusSchema`: `{ window_open: boolean, opens_at?, closes_at?, window_state: 'upcoming'|'open'|'closed' }`.
- `AttendanceRecordSchema`: updated to include `course_offering_id` and user-facing timestamps.
- Create Zod discriminated unions for attendance payloads (`course`, `offering`, `event`).

Mapping work for Phase 2:
- Validate Zod contracts against backend Pydantic models (`schemas/course_curriculum/*`, `schemas/attendance.py`).
- Confirm optional vs required fields (e.g., some sessions may skip resources).

### 5. Outstanding Questions for Backend Sync

1. Are offering creation/updating endpoints finalised, and what is the expected payload shape (especially for recurring sessions)?
2. Does `/courses/offerings/{id}/schedule` include resource/media metadata or do we fetch session resources separately?
3. Should manual attendance bypass window checks for admins (states we need to surface in UI)?
4. Is there a consolidated endpoint for course progress (completion metrics) or do we derive client-side?

### 6. Deliverables Ready for Phase 2

- Proposed directory layout agreed for implementation stage.
- Endpoint inventory captured for schema drafting.
- Target data contracts outlined with key fields.
- Persona-driven use cases documented to guide UX redesign.
- Questions prepared for backend coordination prior to schema implementation.

> Next action: move into Phase 2 by scaffolding `schemas/courses/` and re-organising `services/` according to the structure above, once backend contract confirmations are in place.
