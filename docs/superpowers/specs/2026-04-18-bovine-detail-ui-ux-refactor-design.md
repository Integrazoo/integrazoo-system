# Bovine Detail Page UI/UX Refactor

## Overview

Holistic refactor of `src/app/dashboard/bovino/[earTag]/page.tsx` and all its sub-components to improve visual polish, interaction patterns, and mobile responsiveness while keeping the emerald/green theme.

## Key Design Decisions

- **Inline editing** replaces toggle edit mode — click a value to edit in place, auto-save on blur/Enter, Escape to cancel
- **Tabs kept and improved** — badge counts, smoother transitions, horizontally scrollable on mobile
- **Responsive record lists** — tables on desktop, card lists on mobile
- **3 metrics for males, 4 for females** — pregnancy rate card hidden for males
- **Emerald theme refined** — subtler gradients, micro-interactions (hover shadows, scale, fade-ins)

## Shared UI Patterns

### InlineEditableField Component

New reusable component at `src/components/ui/inline-editable-field.tsx`.

**Props:**
- `value` — current value
- `onSave(newValue)` — async callback, called on blur or Enter
- `type` — `text | number | select | date | textarea`
- `label` — field label (small muted text above)
- `icon?` — optional icon next to label
- `disabled?` — if true, no edit affordance (used for earTag)
- `options?` — for select type, array of `{value, label}`
- `formatDisplay?` — custom render function for view mode

**Behavior:**
- View mode: renders value as text. Pencil icon appears on hover.
- Click → transforms to appropriate input type inline.
- Blur or Enter → calls `onSave`, shows inline spinner while saving, reverts to view.
- Escape → cancels edit, reverts to original value.
- Error → red outline + toast notification.
- Keyboard: Tab navigates between fields, Enter saves, Escape cancels.
- `aria-label` on the editable region for accessibility.

### ResponsiveRecordList Component

New reusable component at `src/components/ui/responsive-record-list.tsx`.

**Props:**
- `columns` — array of `{key, label, renderCell?, mobileVisible?}`
- `data` — array of records
- `actions?` — render function for action buttons per row
- `emptyState?` — custom empty state content

**Behavior:**
- `md+`: Standard table with headers.
- Below `md`: Vertical stack of compact cards. Only columns with `mobileVisible: true` shown. Actions as icon buttons in card footer.

### MetricCard Refinement

Existing inline component in `page.tsx`. Add:
- `hover:shadow-md hover:scale-[1.02] transition-all duration-200`
- Optional `hidden` prop for conditional rendering (pregnancy rate for males)

## Component-by-Component Changes

### Hero Card (`page.tsx`)

- Soften gradient: `from-emerald-50/80 to-white`, dark: `from-emerald-950/20`
- Metric strip: 3-col grid for males, 2/4-col for females
- Metric cards: hover micro-interactions (shadow + scale)
- Values: subtle `animate-in fade-in duration-300`
- Bovine name: inline-editable (click to edit)
- Export PDF + Delete: consolidate into `MoreVertical` dropdown menu
- Badge `transition-colors` on hover

### Tabs (`page.tsx`)

- Badge counts on triggers: "Pesagens (5)", "Sanidade (3)", "Historico (12)"
- Active tab: stronger emerald underline indicator
- Tab switching: `animate-in fade-in-0 duration-200` on TabsContent
- Mobile: `overflow-x-auto` with `whitespace-nowrap` triggers instead of cramped grid

### BasicInfoBlock (`basic_info_block.tsx`)

- Remove toggle edit mode entirely
- Each field → `InlineEditableField`
- Grid: 3-col (lg) / 2-col (md) / 1-col with `gap-6`
- earTag: displayed but never editable (lock icon or `opacity-75`)
- sex/status: inline select dropdowns
- observation: inline textarea
- Remove Card header edit button
- Keep Card wrapper with Info icon + title

### BirthInfoBlock (`birth_info_block.tsx`)

- Same inline editing pattern
- Date of birth: click → popover calendar anchored to field, auto-save on select
- Age: read-only computed annotation in `text-emerald-600` below date
- Birth weight: inline number input

### GenealogyBlock (`genealogy_info_block.tsx`)

- Same inline editing pattern for all 6 fields (3 per parent)
- Keep Father/Mother 2-column split with Mars/Venus color-coded headers
- Remove bordered edit-mode sections (always clean view)
- Vertical Separator between columns on desktop, horizontal on mobile stack

### WeighingHistoryBlock (`weighing_info_block.tsx`)

- Stats bar: `bg-emerald-50/50 dark:bg-emerald-950/20 border rounded-xl` + hover effect
- Chart: `stroke="#10b981"` (emerald-500), `strokeWidth={2.5}`, styled dots on hover, softer grid lines
- Records: `ResponsiveRecordList` — table on desktop, cards on mobile
- Add edit/delete actions per weighing record
- Show all records with "show more" if >10
- Keep add-weighing dialog (new records need full form)
- Pass `weighings.length` as tab badge count

### HealthEventsBlock (`health-events-block.tsx`)

- Records: `ResponsiveRecordList` — table desktop, cards mobile
- Mobile cards: type badge + date top, product + dose below, next due if present, actions in footer
- Keep add/edit dialog, polish form spacing with consistent `gap-4` grid
- Refine empty state: larger muted icon, descriptive text, prominent CTA button
- Keep delete AlertDialog as-is
- Pass event count as tab badge

### TimelineBlock (`timeline-block.tsx`)

- Dots: `h-6 w-6` (smaller), `ring-4 ring-background`, `shadow-sm`
- Event cards: `hover:shadow-md transition-shadow duration-200`
- Year dividers: sticky `Badge` pill — `bg-emerald-100 text-emerald-800` (dark mode equivalent)
- Metadata chips: `bg-muted` rounded, less visual noise
- Connector lines: `border-muted-foreground/20` (neutral, not category-colored)
- Pass total event count as tab badge
- Skeleton: match timeline layout (dots + cards)

### Skeleton (`page.tsx` — BovineDetailSkeleton)

- Mirror actual layout: metric card skeletons with proper sizing, tab bar skeleton, content area skeleton

## Cross-Cutting Changes

### Utility Consolidation

Extract from `page.tsx` into `src/lib/utils/bovine-calculations.ts`:
- `computeAge(dob: Date | undefined | null): string`
- `computeGMD(weighings: Weighing[]): string`

### Spacing

- Increase grid gaps from `gap-3` to `gap-4`/`gap-6` where cramped
- Consistent `space-y-6` between tab content sections
- Keep `mb-28` bottom padding (mobile nav clearance)

### Transitions

- All cards: `transition-shadow duration-200`
- Tab content: `animate-in fade-in-0 duration-200`
- Inline edit fields: `transition-all duration-150` on focus/blur

### Accessibility

- `aria-label` on all icon-only buttons (edit, delete, dropdown menu)
- Inline editable fields: proper `aria-role`, keyboard nav (Tab, Enter, Escape)

## Files Affected

**New files:**
- `src/components/ui/inline-editable-field.tsx`
- `src/components/ui/responsive-record-list.tsx`
- `src/lib/utils/bovine-calculations.ts`

**Modified files:**
- `src/app/dashboard/bovino/[earTag]/page.tsx`
- `src/components/bovine/basic_info_block.tsx`
- `src/components/bovine/birth_info_block.tsx`
- `src/components/bovine/genealogy_info_block.tsx`
- `src/components/bovine/weighing_info_block.tsx`
- `src/components/bovine/timeline-block.tsx`
- `src/components/health/health-events-block.tsx`
