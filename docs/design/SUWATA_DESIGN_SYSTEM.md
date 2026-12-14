# Suwata Frontend Design System — Typography & Color Palette

## 0. About Suwata

**Suwata** is Bisaya for "write it." It is a journal you can keep private or share. Users write entries like a diary (with pictures and graphics), tick off their daily routine and to-dos, log how they feel, and see it all on a calendar. When they want company, they can share an entry with the community and read the reflections other people leave on it.

### Screens

Suwata has five main screens, always one click away in the top navbar:

**Home · Journals · Calendar · Mood · To-Do**

The user's profile sits at the right end of the navbar.

| Screen | Purpose | Key design-system elements |
|---|---|---|
| Home | Landing view and entry point to everything else | Canvas, Surface cards, Sky-and-hills illustration |
| Journals | Write, browse, and share entries; read community reflections | Peach editor panel, Surface cards, Accent Strong links |
| Calendar | See entries, moods, and routines by date | Mood indicators, Surface, Border |
| Mood | Log and review how the user feels | Mood color system (Fill / Soft / Ink) |
| To-Do | Daily routine and to-do checklists | Checkboxes (Border Strong), Primary and Accent buttons |
| Profile | Account and settings (right end of navbar) | Nav, Surface, theme toggle (Accent) |

Authentication uses the Sign-In Panel (Section 4) and the Google Sign-In Button (Section 5).

---

## 1. Typography

The frontend must exclusively use the following font families:

- **EB Garamond** — Primary display font for page titles, major headings, the Suwata wordmark, and editorial elements such as journal entry titles.
- **Source Serif 4** — Secondary font for body text, journal entry content, paragraphs, labels, forms, and interface content.

### Typography Rules
- Do not introduce additional font families.
- Maintain consistent font usage throughout all pages and components.
- Use appropriate font weights and sizes to establish visual hierarchy.
- Avoid mixing unrelated typography styles.
- Journal entries are the heart of the product: entry titles use EB Garamond, entry body text uses Source Serif 4, and both must remain highly readable at long lengths.

---

## 2. Core Color Palette

These colors establish the application's visual identity and must be preserved exactly.

| Name | Hex | Usage |
|---|---|---|
| Cream | `#FBF6EE` | Warm paper background |
| Aubergine | `#3A2140` | Navbar and sign-in panel |
| Aubergine Deep | `#120D15` | Dark-mode navbar |
| Lavender | `#D8CCEE` | Soft accent fills |
| Lavender Line | `#C7B6E2` | Decorative lines |
| Lavender Strong | `#6B55A3` | Links and meaningful accents |
| Dusty Rose | `#DFA3AC` | Active navigation pill, Sign in and Submit buttons |
| Rose Strong | `#A24D62` | Only when white text on rose is required |
| Peach | `#FBE4D3` | Journal editor panel |

---

## 3. Everyday Colors — Light and Dark Modes

The application must support both light and dark themes using the following exact color assignments.

| Name | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| Canvas | `#FBF6EE` | `#1B151E` | Page background |
| Surface | `#FFFFFF` | `#262029` | Cards (journal entries, to-do lists, calendar, reflections) |
| Surface Warm | `#FBE4D3` | `#33261F` | Journal editor panel |
| Ink | `#2B2130` | `#F3ECE4` | Main text |
| Ink Muted | `#5F5566` | `#BCB1BF` | Secondary text |
| Ink Subtle | `#74697A` | `#9D92A2` | Hints and placeholders |
| Border | `#E9DDCC` | `#3D3343` | Decorative card outlines |
| Border Strong | `#8F8172` | `#7D7084` | Input and checkbox outlines |
| Nav | `#3A2140` | `#120D15` | Navbar |
| Nav Ink | `#F7F0F5` | `#F3ECE4` | Navbar text |
| Nav Ink Muted | `#D9CBDD` | `#BCB1BF` | Secondary navbar text |
| Primary | `#DFA3AC` | `#E3A9B2` | Main buttons (Save entry, Share, Submit) |
| Primary Hover | `#D58F9A` | `#EBBBC2` | Main button hover |
| On Primary | `#2B2130` | `#1B151E` | Text on primary buttons |
| Accent | `#D8CCEE` | `#C3B0E8` | Secondary buttons and toggles |
| Accent Hover | `#CBBCE6` | `#D2C3EE` | Secondary button hover |
| On Accent | `#2B2130` | `#1B151E` | Text on accent elements |
| Accent Line | `#C7B6E2` | `#5B4B72` | Decorative heading lines |
| Accent Strong | `#6B55A3` | `#C3B0E8` | Links and active underlines |
| Focus | `#6B55A3` | `#C3B0E8` | Keyboard focus ring |
| Focus on Nav | `#C7B6E2` | `#C3B0E8` | Focus ring on dark panels |
| Danger | `#962D26` | `#F0A098` | Errors and destructive actions (e.g. delete entry) |
| Selection | `#E6DCF5` | `#4A3C5E` | Highlighted text |

---

## 4. Navigation Bar

The navbar is present on every signed-in screen.

- Background: **Nav** (`#3A2140` light / `#120D15` dark). Text: **Nav Ink**; secondary text: **Nav Ink Muted**.
- Items, left to right: **Home · Journals · Calendar · Mood · To-Do**.
- The active screen is shown as a **Dusty Rose** pill (the Primary color for the current theme), with **On Primary** text.
- The profile control sits at the right end of the navbar and follows the same Nav colors.
- Keyboard focus uses **Focus on Nav**.
- All five screens must remain reachable in one click from every page.

---

## 5. Sign-In Panel

The sign-in panel must retain its distinctive aubergine appearance.

| Name | Light Mode | Dark Mode |
|---|---|---|
| Panel | `#3A2140` | `#2A1B2F` |
| Panel Ink | `#F7F0F5` | `#F3ECE4` |
| Panel Ink Muted | `#D9CBDD` | `#BCB1BF` |
| Field on Panel | `#FBF6EE` | `#1B151E` |
| Field Ink | `#2B2130` | `#F3ECE4` |
| Field Border on Panel | `transparent` | `#7D7084` |
| Link on Panel | `#D8CCEE` | `#C3B0E8` |
| Danger on Panel | `#F0A098` | `#F0A098` |
| Panel Edge | `transparent` | `#3D3343` |

---

## 6. Google Sign-In Button

The Google sign-in button must retain Google's original brand colors.

| Name | Light Mode | Dark Mode |
|---|---|---|
| Google | `#FFFFFF` | `#131314` |
| Google Hover | `#F2F2F2` | `#1F1F20` |
| Google Ink | `#1F1F1F` | `#E3E3E3` |
| Google Border | `transparent` | `#8E918F` |

### Google Logo Colors

The four colors of Google's G logo must remain unchanged:

- Red: `#EA4335`
- Blue: `#4285F4`
- Yellow: `#FBBC05`
- Green: `#34A853`

Do not recolor or replace the official Google logo.

---

## 7. Sky-and-Hills Illustration

For the sky-and-hills illustration (used on Home and the sign-in experience), use only the following predefined colors.

| Part | Light Mode (Day) | Dark Mode (Dusk) |
|---|---|---|
| Sky | `#CDEBF7` | `#4B3F73` |
| Cloud | `#FFFDF8` | `#8A7DAA` |
| Back Hill | `#B7D88C` | `#5E7A56` |
| Front Hill | `#7FAE5E` | `#3E5A3C` |
| Star | Hidden | `#F3E3B5` |

The illustration must transition between its predefined day and dusk palettes when the theme changes.

Do not introduce additional illustration colors.

---

## 8. Mood Color System

These colors are used by Suwata's mood features: the **Mood** screen, mood indicators on the **Calendar**, and the mood a user attaches to a **Journal** entry (chips and icons).

| Mood | Fill (Light / Dark) | Soft (Light / Dark) | Ink (Light / Dark) |
|---|---|---|---|
| Joyful | `#E9B23F` / `#E0AE45` | `#FCEBC2` / `#3A2E14` | `#7A5200` / `#F5CF7A` |
| Calm | `#6FB8A6` / `#6FB8A6` | `#D5EEE7` / `#16322C` | `#1E6656` / `#8FD3C2` |
| Okay | `#B8AF9C` / `#A79F8E` | `#ECE7DC` / `#302C25` | `#5A5447` / `#D3CCBD` |
| Anxious | `#E39A5C` / `#DE955A` | `#FBE0C9` / `#3B2619` | `#8A4513` / `#F2B585` |
| Sad | `#7F9ED6` / `#7F9ED6` | `#DCE5F5` / `#1E2A42` | `#2E4C84` / `#A9C0EC` |
| Angry | `#D8685F` / `#D8685F` | `#F8D9D5` / `#3D1F1D` | `#962D26` / `#F0A098` |

### How each role is used
- **Fill** — solid indicators: calendar day dots, mood icons, chart marks.
- **Soft** — tinted backgrounds: mood chips, calendar day cells, selected mood option.
- **Ink** — text and icons placed on Soft backgrounds.

**Important:** Mood colors are reserved for mood-related components. Do not use them as general-purpose interface colors. Mood must never be communicated by color alone: always pair it with the mood's name or icon.

**Members choose their own mood colors.** The six moods above are every member's starting palette, and their **Fill** values are the default colors. Members can rename and recolor them and add their own (Mood → Customize your mood color). Like pictures in entries, a member's chosen colors are their content and keep their own values. Everything around them (cards, rules, buttons, focus rings) uses design-system colors. Text on a member's color is light-theme **Ink** `#2B2130` or **Surface** `#FFFFFF`, whichever contrasts more (`src/lib/mood.ts`).

---

## 9. Screen-by-Screen Application

How the palette applies to each part of Suwata. No new colors are introduced here; every value comes from the sections above.

### Home
- Page on **Canvas**; content in **Surface** cards with **Border** outlines.
- Sky-and-hills illustration (Section 7) as the hero.
- Page title in EB Garamond, with an **Accent Line** decorative rule beneath it.

### Journals
- **Editor panel:** **Surface Warm** (Peach). Entry title in EB Garamond, body in Source Serif 4.
- **Pictures and graphics** added to entries are user content and keep their own colors. Surrounding controls (toolbars, upload buttons, frames) must use design-system colors.
- **Entry list:** **Surface** cards with **Border**; dates in **Ink Muted**.
- **Private vs. shared:** show the entry's visibility with a text label and icon in **Ink Muted** (private) or **Accent Strong** (shared). Do not use mood colors for this.
- **Share** and **Save** actions use **Primary**; secondary actions use **Accent**.
- **Community reflections:** displayed as **Surface** cards beneath the shared entry, with the author in **Ink** and meta text in **Ink Subtle**. The reflection form follows the standard input rules.
- **Delete** uses **Danger** and requires confirmation in a modal.

### Calendar
- Calendar grid in **Surface** with **Border** gridlines; today's date highlighted with **Accent**.
- Days with entries, routine completion, or a logged mood show the mood **Fill** indicator, or a **Soft** cell tint with **Ink** text.
- Selected day uses **Accent Strong** underline or outline.
- On the Calendar page a day's mood is a small box in the member's mood colour beside the date (under it on phones), outlined in **Border Strong**. The mood's name is in the day's accessible label; on screen the box stands alone. This is the owner's choice for now, an accepted exception to "colour is never the only signal".

### Mood
- Mood picker offers the six moods (Joyful, Calm, Okay, Anxious, Sad, Angry), each as a chip using **Soft** background, **Ink** text, and **Fill** icon.
- The selected mood is indicated by a **Focus**-colored outline plus a check icon, not color alone.
- History and trends use Mood **Fill** colors on **Surface**.

### To-Do
- Checkboxes and inputs outlined with **Border Strong**; checked state fills with **Accent Strong**.
- Completed items use **Ink Muted**, with strikethrough.
- Add and Save actions use **Primary**; filters and toggles use **Accent**.

### Profile
- Opens from the right end of the navbar; panel in **Surface** with **Border**.
- Theme toggle (light/dark) uses **Accent**.
- Sign out uses the secondary (**Accent**) button style.

### Sign-in
- Aubergine panel (Section 5), Google button (Section 6), and the sky-and-hills illustration (Section 7).

---

## 10. Strict Frontend Design Restrictions

The following rules are mandatory:

### Typography
- Only EB Garamond and Source Serif 4 are permitted.
- No additional font families.
- No decorative or unrelated typography systems.

### Colors
- Use only the exact colors defined in this document.
- Do not invent additional shades, tints, or color variations.
- Do not introduce arbitrary RGB, HSL, or HEX values.
- Do not use gradients unless they are explicitly added to this design system.
- Preserve the distinction between light-mode and dark-mode color assignments.
- User-uploaded pictures are the only content exempt from the palette.

### Components
All frontend components must follow the established design system, including:
- Navigation bars and navigation pills
- Buttons and interactive controls
- Cards and containers
- Forms and input fields
- Sign-in and authentication panels
- Modals and dialogs
- Journal editor panels
- Calendar cells, to-do checklists, and mood chips
- Links and focus indicators
- Illustrations and mood indicators

### Theme Consistency
- Every component must support the predefined light and dark color assignments where applicable.
- Avoid mixing light-mode colors into dark-mode components unless explicitly specified.
- Preserve readable text contrast.
- Maintain consistent hover, active, focus, and disabled states.
- Keyboard focus must always be visible (**Focus** / **Focus on Nav**).

---

## 11. Final Implementation Directive

Treat this document as the single source of truth for Suwata's frontend typography and color styling.

Do not redesign, reinterpret, or expand the established color palette.

Do not introduce new visual styling systems, fonts, or colors for aesthetic experimentation.

**The objective is to keep Suwata a cohesive, warm, editorial-inspired space for writing, through the exclusive use of EB Garamond, Source Serif 4, and the predefined color palette.**

Any new frontend component must conform to this design system before implementation.
