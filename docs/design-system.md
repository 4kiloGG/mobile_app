# Design system

How the Gibi Gubae app looks and behaves. The values are in `theme/`; this page says when to use which.

## Principles

1. **Readable first.** Text meets WCAG AA contrast (4.5 to 1) in light and dark mode.
2. **Say what is happening.** Every screen that loads data shows loading, empty, error and content.
3. **Easy to tap.** Every control is at least 44 by 44.
4. **One way to do each thing.** Use the existing component before making another.

## Colours

Read colours with `const { colors } = useThemeTokens()`, so dark mode works. Don't write hex values in screens.

| Token | Light | Dark | Use for |
| --- | --- | --- | --- |
| `bg` | `#F4F7FA` | `#000` | Page background |
| `surface`, `surfaceElevated` | `#F4F7FA`, `#FFFFFF` | `#111C18`, `#1A2622` | Cards and fields |
| `primary` | `#03291F` | `#CDCC80` | Main buttons, links, active items |
| `primaryContrast` | `#FFFFFF` | `#03291F` | Text on `primary` |
| `charcoal` | `#333333` | `#F5F5F5` | Main text. It turns light in dark mode despite its name |
| `textMuted` | `#555555` | `#8DA59D` | Secondary text |
| `borderSubtle` | `#d7e3df` | `#273831` | Borders |
| `forest` | `#03291F` | `#03291F` | Brand green. Backgrounds only, with white text |
| `successText` | `#166534` | `#86EFAC` | Success text |
| `statusError`, `danger` | `#dc2626`, `#DC2626` | `#dc2626`, `#F87171` | Errors and destructive actions |
| `accent*`, `olive`, `lemongrass` | | | Decoration only. Too pale for text or icons in light mode |

Two traps: `forest` stays dark in dark mode, so never use it for text on a surface. The Tailwind class `text-charcoal` stays dark too; use `Typography` or the token instead.

## Text

Use `Typography` with a variant, not React Native's `Text`.

| Variant | Use for |
| --- | --- |
| `headingXL`, `headingLg` | Welcome and page titles |
| `headingMd`, `headingSm` | Sections and card titles |
| `body`, `bodyMd` | Normal text |
| `bodySm`, `bodySmMuted`, `bodyXs` | Details and captions |

Headings use the Sora font and body text uses Inter.

## Spacing and shape

- Spacing goes in steps of 4: `spacing[2]` is 8, `spacing[4]` is 16, `spacing[6]` is 24.
- Corners: `radii.md` (8) for fields, `lg` (12) or `xl` (16) for cards, `pill` for chips.
- Shadows: `shadows.sm` for cards, `md` and `lg` for things that float.
- Motion: use the durations in `theme/motion.ts`. Respect the phone's reduced-motion setting, and stop animations when the screen closes.

## Components

| Need | Use |
| --- | --- |
| Page title with a back button | `ProfessionalHeader` |
| Action | `Button`: `solid` for the main one, `outline` or `ghost` for others, `danger` to delete |
| Text input | `TextField`, with a `label` |
| Choosing from a list | `Select` |
| Date or time | `DateTimeField` (in `components/forms/`) |
| Search | `SearchBar` |
| State such as Active or Closed | `StatusBadge` with a `tone`. The words carry the meaning, not only the colour |
| Loading | `ListSkeleton` or `CardSkeleton` from `Skeleton` |
| Nothing to show | `EmptyState`, with an action if there is a next step |
| Loading failed | `LoadError` with a retry (in `components/composite/`) |
| Short confirmation | `useToast()` |
| Important message | `ModalNotice` |

All are in `components/primitives/` unless noted.

## A typical screen

1. `ProfessionalHeader` at the top, with `onBack` unless it is a tab.
2. A search field if the list can be long.
3. While loading: `ListSkeleton`. If it failed: `LoadError`. If empty: `EmptyState`.
4. A `FlatList` with pull-to-refresh, never a long list inside a `ScrollView`.
5. `KeyboardAvoidingView` around forms, with `behavior={Platform.OS === 'ios' ? 'padding' : undefined}`. On Android `KeyboardSpace` in the root layout already ends every screen at the keyboard, so a second one would leave a gap.
6. A question before anything that can't be undone.

## Words on screen

- Use the words of the [glossary](https://github.com/4kiloGG/backend_service/blob/dev-main/GLOSSARY.md).
- Short, plain sentences. Many readers use English as a second language.
- An error says what happened and what to do: "Registration is closed. Ask the course manager."
- Put a label above each field. A placeholder disappears when typing starts.

## Accessibility

- Give icon-only buttons an `accessibilityLabel`, and controls an `accessibilityRole`.
- Set `accessibilityState` for selected, disabled and busy.
- Check both themes, and a large font size in the phone's settings.

## Only breaks on a real phone

Jest and the web version look fine with all of these. The first five are checked by `tests/components/PhoneLayout.test.tsx`.

| On a phone | Do this |
| --- | --- |
| A `Pressable` with `style={({ pressed }) => ...}` loses its whole layout | Add `cssInterop={false}` |
| The `space-x-*` and `space-y-*` classes do nothing | Use `gap-*` |
| The first tap only closes the keyboard | Add `keyboardShouldPersistTaps="handled"` to every scroll area around a field, and to the page behind a pop-up form |
| The back button doesn't close a pop-up | Give every `Modal` an `onRequestClose` |
| A screen reader says only "button" | Add an `accessibilityLabel` |
| Content hides under the status bar or the tab bar | Use the safe-area insets, except the top one inside the tabs |
| Camera, push and audio | Test them on a phone; an emulator is not enough |
