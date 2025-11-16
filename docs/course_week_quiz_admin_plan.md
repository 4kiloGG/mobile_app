# Course Week Quiz Admin Experience Plan

_Last updated: 2025-11-16_

## Goals
- Let admins/course managers create, edit, publish, and delete weekly quizzes without leaving the curriculum surface.
- Keep quiz metadata (title, attempts, passing score, timer) and question management in one modal-style flow.
- Reuse existing backend endpoints in `backend_service/routers/courses/courses_router.py`.
- Respect week publish/release guards; prevent edits on published quizzes unless user confirms.

## Backend overview
- Endpoints already exist for quiz CRUD, question CRUD, learner fetch, attempts listing.
- No schema changes required; we only need to surface additional data on the client:
  - `QuizQuestionAdminResponse` (quiz + questions array)
  - `WeekQuizCreateRequest` / `WeekQuizUpdateRequest`
  - `QuizQuestionCreateRequest` / `QuizQuestionUpdateRequest`
- All mutations require `admin` or `course_manager` role; client already sends bearer token.

## Client data contracts
1. **Schemas (`schemas/courses/curriculum.ts`)**
   - Add Zod schemas + TypeScript types for `QuizQuestion`, `QuizQuestionAdminResponse`, `QuizAttemptSummary` (if we want attempt stats later).
   - Extend `courseWeekWithSessionsSchema` summary to include `quiz_summary` (already present) and add separate `quizDetailSchema` for editor.

2. **Services (`services/courses.ts` + new `services/courses/quizzes.ts`)**
   - Implement typed helpers for:
     - `getWeekQuizAdmin(weekId, token)`
     - `createWeekQuiz(weekId, payload, token)`
     - `updateWeekQuiz(quizId, payload, token)`
     - `deleteWeekQuiz(weekId, token)`
     - `createQuizQuestion(quizId, payload, token)`
     - `updateQuizQuestion(questionId, payload, token)`
     - `deleteQuizQuestion(questionId, token)`
   - Each helper should parse responses via the new schemas and bubble API errors through the normalized client error shape.

3. **Hook updates (`hooks/useCurriculumData.ts`)**
   - Track `quizSummaries` (already) and add `refreshQuizSummary(weekId)` helper that pulls the curriculum schedule again or uses a lighter `/weeks/{id}/quiz` fetch.
   - Provide `loadQuizDetail(weekId)` returning `QuizQuestionAdminResponse` for the editor sheet.

## UX flow
1. **WeekQuizSummaryCard**
   - Buttons trigger a new `WeekQuizEditorSheet` component.
   - `onCreate` opens the sheet in "create" mode, closing once quiz is saved.
   - `onManage` loads quiz detail & questions, supporting edits + new questions.

2. **WeekQuizEditorSheet (new component)**
   - Renders within a modal/bottom sheet (reuse existing `Modal` pattern from curriculum screen).
   - Sections:
     - Metadata form (title, description, passing score, max attempts, timer, publish toggle).
     - Question list view with reorder handles (phase 2) and quick stats.
     - Question form dialog (inline accordion) for create/update.
   - Actions:
     - "Save metadata" → `updateWeekQuiz` (if quiz exists) or `createWeekQuiz` (if new).
     - "Add question" → `createQuizQuestion` with validation per question type.
     - "Delete question" confirmation → `deleteQuizQuestion`.
     - Publish toggle uses `updateWeekQuiz` `published=true/false` with optimistic UI.
     - Danger zone button to delete entire quiz (calls `deleteWeekQuiz`).

3. **Question form handling**
   - Support four types; show dynamic inputs:
     - MC / Multi-select: options list editor (chips + add row) + answer selection.
     - True/False: auto-populated options, radio answer.
     - Short answer: free-text answer key.
   - Validate at least one option for selection types and positive points.

4. **State management**
   - Keep metadata + question list in local component state derived from API.
   - Track `draftChanges` to enable dirty prompts when closing.
   - Provide inline error messaging on API failures (toast + inline text).

5. **Edge cases & safeguards**
   - If week is unpublished, allow quiz creation but show reminder that students won’t see it until week release + quiz publish.
   - When deleting quiz, confirm and refresh summary state.
   - Handle missing quiz gracefully (auto-switch to create mode).
   - Block edits while mutation pending to avoid duplicate calls.

## Implementation steps
1. Add schemas/types for quiz admin payloads/responses (mobile).
2. Add `services/courses/quizzes.ts` and export helpers from `services/courses.ts`.
3. Update `WeekQuizSummaryCard` props to remove placeholder alerts and accept callbacks from curriculum screen.
4. Build `WeekQuizEditorSheet` component + supporting subcomponents (`QuestionList`, `QuestionForm`).
5. Wire into `app/(main)/(admin)/courses/(course)/curriculum.tsx` with new state hooks + service calls.
6. Refresh schedule/quiz summary after every mutation to keep UI in sync.
7. Add Jest tests for the question form logic (validation & option handling) and hook-level tests if time permits.

## Follow-up ideas (not in initial scope)
- Attempt analytics view (list attempts, pass rate) using `/quizzes/{quiz_id}/attempts`.
- Learner preview mode to render quiz exactly as students see it.
- Drag-and-drop question ordering.
- Offline draft support via local persistence.