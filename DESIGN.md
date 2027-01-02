---
version: alpha
name: Privé Admin
description: A compact salon operations console with a daily agenda, searchable directories and document-style records.
colors:
  surface: "#FFFFFF"
  subtle: "#F5F8FA"
  ink: "#172734"
  muted: "#506373"
  line: "#DCE4E9"
  edge: "#81929F"
  accent: "#00635E"
  solid: "#00635E"
  solid-hover: "#004E49"
  hover: "#E4F2F0"
  selected: "#D6EEE9"
  negative: "#A53732"
  warning: "#865113"
  focus: "#135ECE"
  dark:
    surface: "#101C25"
    subtle: "#192933"
    ink: "#EDF5F8"
    muted: "#B0C5D0"
    line: "#354956"
    edge: "#718E9F"
    accent: "#78DDD0"
    solid: "#00746E"
    solid-hover: "#005F59"
    hover: "#203F42"
    selected: "#214B4B"
    negative: "#FFAAA3"
    warning: "#FFE2A8"
    focus: "#99CEFF"
typography:
  heading:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "22px"
    fontWeight: 600
    letterSpacing: "-0.035em"
  record-title:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "clamp(24px, 3cqw, 32px)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.035em"
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
  clock:
    fontFamily: 'ui-monospace, "SFMono-Regular", Consolas, monospace'
    fontSize: "13px"
    fontWeight: 600
rounded:
  control: "5px"
  table: "8px"
  dialog: "12px"
spacing:
  field: "4px"
  icon: "6px"
  controls: "8px"
  gutter: "clamp(14px, 2vw, 32px)"
  table-gutter: "clamp(12px, 1.4vw, 16px)"
motion:
  return-row:
    duration: 1800ms
    timingFunction: ease-out
components:
  button-primary:
    backgroundColor: "{colors.solid}"
    textColor: "#FFFFFF"
    rounded: "{rounded.control}"
    padding: "5px 10px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "5px 10px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
---

# Privé Admin

Privé is a working console for salon staff. A receptionist should be able to find a visit, check who is working, record a payment and return to the same place in the schedule. Keep the date, person, amount and next action easy to find throughout that trip.

Use the **calendar** for time, a **directory** for comparing many records and a **document** for reading one record. The appointment detail page is the reference for customer, order, sale and legal entity details.

## Visual language

The workspace uses one continuous surface. Align related information, separate sections with space or a thin rule, and reserve shadows for overlays. Keep the strongest emphasis on the record title, the current selection and the primary action.

The front matter mirrors [the shared theme](packages/ui/src/styles/globals.css). Use the matching CSS variables in the app. Light and dark values come from `light-dark()`. The appearance setting supports automatic, light and dark modes.

| Role                       | How to use it                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------- |
| `--surface`, `--subtle`    | Page and control backgrounds, then quieter navigation, table headers and row hover |
| `--ink`, `--muted`         | Names, values and headings, then labels, timestamps and supporting text            |
| `--line`, `--edge`         | Thin separators and table outlines, then stronger input and button boundaries      |
| `--accent`                 | Links, text actions and active navigation text                                     |
| `--solid`, `--solid-hover` | Primary button fill with white text in both themes                                 |
| `--hover`, `--selected`    | Pressed or open controls, then persistent selections                               |
| `--negative`, `--warning`  | Errors, destructive actions and cautions. Include a label or explanation.          |
| `--focus`                  | Keyboard outline, distinct from selection and hover                                |

The distinction between accent text and solid fill matters in dark mode. The light teal used for a link is too bright behind white button text.

### Type and spacing

- Use the system sans-serif stack throughout. The root is 16px. The working area (`.desk`) uses 13px text, 1.45 line height and tabular numerals. Reserve `--clock-font` for schedule times.
- Use 22px for the default page heading, 17px for section headings and 19px for dialog titles. A record title scales from 24px to 32px with its container. Keep labels in sentence case and secondary metadata around 12px.
- Group labels and fields with 4px gaps, icons and text with 6px, and adjacent controls with 8px. Use `--gutter` for page edges. Keep table gutters tighter than page gutters.
- Use Tabler line icons alongside text where they clarify an action. Give every icon-only control an accessible name that identifies its target, such as **Change master** or **Delete invoice.pdf**.

## Shell and responsive layout

The [navigation model](apps/web/src/lib/app-navigation.ts) defines Front desk, Inventory, Finance, Organization and Account. Use the same destinations, order, permissions and document count in the rail and drawer. Keep account utilities at the bottom. Mark the current page with accent text, a selected background and a 3px inset stripe.

**Viewport and pointer rules**

| Condition                                | Behavior                                                                                                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wider than 900px                         | Sticky 224px rail with its own scroll area. The 60px compact rail centers icons and hides text, headings and counts. Remember the choice for the session. |
| 900px or narrower                        | A 48px top bar opens the navigation drawer. The drawer is at most 310px wide and occupies at most 90% of the viewport.                                    |
| Coarse pointer or viewport at most 700px | Increase the standard control minimum from 32px to 44px. Use 16px text in editing inputs and textareas.                                                   |

**Content width rules**

The main area and directory expose the named `schedule` container. Use available content width for the layout inside the shell. Collapsing the rail can give a table enough room to show its desktop columns without a viewport resize.

| Available width | Adaptation                                                                                                                                                                                         |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 961px and above | Standard directory tables use a subtle header, 8px outer corners, a 1px outline and 48px rows with 14px text. Let long content expand the row.                                                     |
| 960px and below | Standard console tables become labeled rows. Lead with the identifying field, reserve space for actions and pair secondary fields in two columns. Preserve table headers for assistive technology. |
| 930px and below | Calendar filters move below date navigation.                                                                                                                                                       |
| 740px and below | Compact record headers and narrow the label column. Keep the title readable when actions wrap.                                                                                                     |
| 650px and below | Calendar date controls take a full line. A select replaces the segmented view switcher.                                                                                                            |

Specialized ledgers and calendars have their own breakpoints. Test long names, account identifiers and translated filenames at the actual width of the containing panel.

## Page patterns

### Calendar and appointments

Keep the calendar toolbar sticky. Group **Today**, previous and next controls, and the date picker together. Move by the selected Day, Week or Month interval. Keep salon and stylist filters close to the view switcher.

Day view aligns Start, Customer, Appointment, Stylist and Salon. Give time a stable left edge and distinguish the current-time marker from appointments. At narrow widths, keep time and customer easy to scan and wrap supporting details. Distinguish an empty day from an empty filtered result or a failed schedule request.

### Directories and financial lists

Put the page title and primary action in the heading, then search, filters and view controls above the results. Keep the identity column easy to scan. Use one outlined table with restrained separators. Put row-specific actions at the trailing edge.

Show currencies, signs, transaction direction, dates and status in text. Align amounts for comparison and distinguish a page subtotal from the total for all matching records. On bank imports, show what will be added and what is already present before asking the operator to proceed.

### Record details

Center one document up to **860px** wide. Place the contextual back link first, followed by the title and record actions. Use a definition list for the summary, then related tables and totals in reading order. Keep the summary together on the page surface.

| Appointment field | Value and action                                                             |
| ----------------- | ---------------------------------------------------------------------------- |
| Client            | Linked customer name                                                         |
| Salon             | Salon name as plain text                                                     |
| Master            | One person with a **Change** action                                          |
| Personnel         | A separate line for each person, or **Unassigned**, with a **Manage** action |

On wide screens, align the summary on a 128px label column, a flexible value and an optional action. Wrap long values within their column. Keep actions next to the field they affect. Removing personnel preserves historical transactions.

Show the transaction recipient explicitly under **Transaction for**. Keep the full appointment ledger and hair assignments on the record. Show **Net total** per currency and omit pagination for these sections.

### Documents

The filename opens the preview. A separate **Download** link saves that file. Keep **Match**, **Unassign** and **Delete** distinct from both. A missing file opens a recovery page with **Try again**. In the narrowest transaction dialogs, give Download its own line.

For a ZIP export, keep account and month visible. Once the archive is ready, **Save ZIP again** reuses it and **Create a new ZIP** requests a fresh export. Explain that the browser may still need Save confirmation.

## Interaction

### Rows and return navigation

Use [the shared row behavior](apps/web/src/lib/clickable-row.ts) and a real primary link. An assigned document opens its file from the row. An unassigned document opens matching, while its filename still opens the file.

- On a fine pointer with hover, tint the row with `--subtle`. Underline the targeted link. Keep secondary actions transparent until the operator interacts with them.
- On touch, show a temporary `--hover` press state. Clear it when the gesture ends or becomes a scroll. Long presses, text selection and copying must leave the user in place.
- Preserve Cmd/Ctrl-click, middle-click and the link context menu. Nested links, buttons and menus handle their own actions.
- Use Tab to reach controls, Up and Down to move between navigable rows, and Enter to open the focused destination. Scroll the focused row into view. Use a 2px focus outline, inset on rows.
- Back follows the actual origin. Opening a customer from an appointment returns to that appointment. Opening a customer from filtered page five restores the query, page, scroll position and originating row. Use a brief 1.8s return highlight, with a static cue for reduced motion.

### Forms and dialogs

Use UI SDK controls and the shared [field](apps/web/src/routes/-components/form-field.tsx) and [action](apps/web/src/routes/-components/form-actions.tsx) components. Use visible labels, full-width editing fields and a minimum field height of 36px or the current control size, whichever is larger.

**Start time** combines one 24-hour input with **Pick time**. Accept `1015` or `10:15`. The popover offers quarter-hour slots, marks the selection and disables booked times with a strike-through. Preserve a valid manually entered time between slots.

Center standard dialogs at up to 440px wide, with 12px clearance on each viewport edge, 12px corners and internal scrolling for tall content. Put the title and close control at the top. Separate the footer with a rule and align Cancel before the primary action. Let actions wrap on small screens.

Explain validation beside the affected field. Preserve edits on failure, keep the error visible and allow retry. During submission, show progress and prevent duplicate submission or accidental dismissal. For destructive actions, name the affected record and explain what will remain.

### Loading, empty and error states

Use [shared page states](apps/web/src/components/page-state.tsx) for initial loading, background updates, empty results and failures. Keep existing rows visible during refresh. Report a failed section where it belongs so other sections remain usable. Offer a specific recovery action, such as clearing filters or retrying the failed request.

Use dismissible notifications for brief outcomes. Replace repeated feedback about the same review action in place. Keep unrelated errors visible and avoid covering pagination or the active dialog.

## Implementation and review

Start with [shared tokens](packages/ui/src/styles/globals.css) and the [web stylesheet entry](apps/web/src/index.css). Import UI SDK behavior from the individual React component entries. Style the documented slots and state attributes. Keep common rules in [shell](apps/web/src/routes/-components/shell.css), [console](apps/web/src/routes/-components/console.css), [records](apps/web/src/routes/-components/records.css) and [forms](apps/web/src/routes/-components/forms.css). Keep page-specific rules beside the route.

Before shipping a change, check the following with representative data.

- Expand and collapse the rail, then check the drawer and wrapping at 320px and 390px. Verify light, dark and automatic appearance.
- Follow a filtered list into a record and back. Check keyboard focus, text selection, nested actions and touch scrolling.
- Exercise loading, empty results, failed requests, retry and pending submissions. Check long labels, negative amounts and multiple currencies.
- Confirm readable contrast, visible focus, meaningful accessible names and reduced-motion behavior.
