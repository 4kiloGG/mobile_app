# Mobile Code Structure & Quality Guide

Conventions for writing code in this app. How the app works is in [Architecture](docs/architecture.md), and how it looks is in [Design system](docs/design-system.md).

## 1. Directory Layout & Purpose (Top Level)
```
app/                  # Expo Router entrypoints (screens only - keep minimal!)
	(auth)/             # Authentication flow group (login, registration, onboarding slides)
	(main)/             # Post-auth screens (dashboard, tabs, etc.)
	shared/             # Reusable layout wrappers (optional)
components/
	primitives/         # Low-level UI building blocks (Button, Input, Typography, Card, Icon)
	forms/              # Form-specific components (RegistrationForm, LoginForm)
	composite/          # Higher-level composed widgets (ProfileHeader, CommentSystem, DetailPageHeader)
contexts/             # React context providers (AuthContext, ThemeContext)
services/             # API layer (http client, feature service modules)
theme/                # Color tokens, typography, spacing, gradients, shadows
utils/                # Pure utilities (date, formatting, validation helpers, gradients)
schemas/              # TypeScript types & Zod schemas (form & API contracts)
hooks/                # Custom React hooks for shared logic (useDetailPage, useAuthGate)
tests/                # Jest + React Testing Library tests
assets/               # Fonts, images, static resources
```

### Key Principles:
- **Keep only route files in `app/`** – all logic/UI abstractions belong under `components/`, `hooks/`, or feature folders
- **Composite components** handle complex UI patterns (CommentSystem, DetailPageHeader, etc.)
- **Custom hooks** extract shared business logic (useDetailPage for common screen patterns)
- **Utils folder** contains pure functions including UI utilities (gradients, icons)

## 2. Naming Conventions
- React components: `PascalCase.tsx`.
- Utility / service / schema files: `kebab-case.ts`.
- Folder names: lower-kebab (except route group parentheses).
- Avoid duplicate screen copies (one canonical route file).

## 3. Components Architecture & Modularity Strategy

### Component Layers & Responsibilities
| Layer        | Purpose | Rules | Examples |
|--------------|---------|-------|----------|
| primitives   | Styling + minimal props | No business logic or network calls | Button, Typography, Card, ReactionButton |
| forms        | Form state, validation, submit handler | Uses services; no navigation side-effects beyond success callbacks | RegistrationForm, CommentInput |
| composite    | Compose primitives + forms into sections | Accept data via props; encapsulate complex UI patterns | CommentSystem, DetailPageHeader, BlogPostContent |
| screens      | Fetch/prepare data, wire navigation, render composition | Use custom hooks for shared logic; keep under 150 lines | BlogDetailScreen, ForumDetailScreen |

### Modularity Rules (Anti-God Component Strategy)
- **Screen files must be under 150 lines** - extract to composite components if larger
- **Extract repeated patterns** into composite components (headers, content cards, loading states)
- **Use custom hooks** for shared business logic (useDetailPage for common screen patterns)
- **Create utility functions** for pure logic (gradient selection, icon mapping)
- **Prefer composition over inheritance** - build complex components from smaller ones
- **Keep components pure** (no side-effects in render) - business logic goes in hooks

## 4. Styling & Theming
- Tailwind (NativeWind) utilities for speed; centralize brand colors in `theme/colors.ts` & `tailwind.config.js`.
- Abstract repeated utility class bundles into semantic component classes via `@layer components` in `global.css` (e.g. `.btn-primary`, `.heading-xl`).
- Use semantic font utilities: `font-display`, `font-inter`, not raw family names in multiple places.
- Gradients & elevations defined in `theme/` (e.g. `gradients.ts`).

Colours, components and the rules for screens are in the [design system](docs/design-system.md).

## 5. Forms & Validation
- Define a Zod schema per form in `schemas/` (e.g. `schemas/registration.ts`).
- Surface inline errors directly below inputs; disable submit while pending.
- Never store plaintext passwords after submission.

## 6. State Management
- Server data goes through React Query, in a hook. Keys are in `services/cache/`.
- React Context is only for what the whole app needs: sign-in, theme, notifications.
- Everything else stays local to the component.

## 7. Services & API Layer
- One file per feature in `services/`, with one typed function per endpoint.
- All calls go through `services/api/client.ts`, which adds the token, renews it and turns errors into `{ code, message, status }`.

## 8. Auth
- Only `contexts/AuthContext.tsx` stores or removes tokens.
- Only `hooks/useAuthGate.ts` decides where a signed-in or signed-out person is sent.

## 9. Error Handling & UX
- Show non-blocking toast/snackbar for recoverable errors; inline for form validation.
- Log unexpected errors (development console only); avoid leaking stack traces to users.
- Provide empty, loading, and error states for all data-driven screens.

## 10. Accessibility
- Proper `accessibilityLabel`, focus order, touch target size ≥ 44x44.
- Text contrast respects WCAG AA against background colors.

## 11. Performance
- Avoid anonymous functions inside large lists; use `useCallback` or separate components.
- Use FlatList/SectionList for scrollable collections.
- Lazy-load secondary screens; code-split heavy modules if bundle grows.

## 12. Testing Strategy
| Level        | Tools | Scope |
|--------------|-------|-------|
| Unit         | Jest  | Pure utilities, small helpers |
| Component    | React Testing Library | Forms submit, button states |
| Integration  | RTL + mocked services | Auth flow (login success/fail) |
| E2E (future) | Detox/Appium | Critical journeys (registration → dashboard) |

Minimum bar for a new form: validation error test + successful submit test.

## 13. File Size & Complexity Limits
- Max screen file length: ~200 lines (extract if larger).
- Max component cyclomatic complexity: 10 (refactor when exceeded).

## 14. Commit & Branching
- Conventional commits: `feat:`, `fix:`, `refactor:`, `chore:`, `test:`, `docs:`.
- Branch naming: `feat/<area>-<short-desc>` (e.g. `feat/auth-refresh-token`).

## 15. Dependency Guidelines
- Prefer built-in APIs + lightweight libs. Avoid adding a package for trivial utilities.
- All new dependencies require justification (size, maintenance, security).

## 16. Secrets & Configuration
- The only setting is `EXPO_PUBLIC_API_BASE_URL`. There is no default: the app reports an error without it.
- No keys of any kind in the app. It doesn't use Supabase directly.

## 17. Logging & Analytics (future)
- Wrap analytics calls in a single module; never scatter vendor SDK calls.
- Respect user privacy & opt-out flags.

## 18. Deletion & Deprecation
- Mark with `// @deprecated <reason>`; remove after two release cycles.
- Delete unused duplicate screens promptly.

## 19. Review Checklist (PR Template)
- [ ] No duplicate screens/components
- [ ] Components follow layer (screen vs form vs primitive)
- [ ] Styling uses semantic utilities where possible
- [ ] All network calls via services layer
- [ ] Form validation present & tested
- [ ] No secrets / service role keys
- [ ] Types & schemas updated
- [ ] README / code comments updated if behavior changed

## 20. Continuous Improvement
- Regular audit for dead code & duplicated Tailwind classes.
- Track bundle size; remove stale pkg versions.

---
**Adhere to this guide before writing, reviewing, or refactoring. Consistency compounds velocity.**
