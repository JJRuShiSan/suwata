# Design tokens proposal (superseded)

> **Superseded by [SUWATA_DESIGN_SYSTEM.md](./SUWATA_DESIGN_SYSTEM.md)**, the single source of truth for fonts and colours. Kept for the reasoning and contrast notes only.

From the modern-ui-designer review, 2026-12-12. **Not applied yet**; it goes in during the UI phase after screenshots are approved.

## Fonts
- **EB Garamond** (`--font-garamond`, normal + italic) for headings, quote banner and the editor. Use it only at 20px and up.
- **Source Serif 4** (`--font-source-serif`, opsz axis) for UI text at 17px and below. Still a serif, but more legible at small sizes and on the dark navbar.
- Base body text is 17px at line height 1.6; the editor is 20px at 1.7 with lines no wider than 40rem.
- Use the `.nums` class (lining, tabular numbers) for dates, the calendar, the streak and counts.

## Contrast rules found
- Never put white text on rose (2.11) or lavender (1.52). Both use dark ink instead (7.32 and 10.12).
- For white text, use rose-strong `#A24D62` or lavender-strong `#6B55A3`.
- Decorative borders and lavender lines fail 3:1. They are decoration only; anything meaningful uses `accent-strong`.
- Inputs and checkboxes use `border-strong` (3.78 against white).
- Mood colours always come with an icon and a label. A calendar swatch gets a 1px ring in its mood ink.

## UX concerns
1. The My Entries | Community toggle needs a `border-strong` track. The selected segment needs a surface fill, weight 600 and a shadow.
2. The active nav pill also needs `aria-current="page"` and weight 600.
3. Angry red looks close to brand rose. Mark calendar and mood selection with a ring, never a rose fill.
4. In the calendar, use a mood icon in each cell, plus an `aria-label` such as "12 Dec, calm, 1 entry, 2 of 3 tasks".
5. The peach editor panel on cream needs a 1px border. Placeholder text uses `ink-muted`.
6. In dark mode, the navbar needs `border-b`, and the illustration needs a dusk version or `brightness-90`.
7. Overdue tasks are calm: `ink-muted` plus a "move to today" button. Danger red is only for deleting the account.
8. The eye button always shows its text label. Confirm before an entry goes public, with focus starting on the safe choice.
9. Tap targets are at least 44px. Animations use `--ease-calm` at 150 to 250ms.

**Open question:** should Submit be rose with dark text (recommended), or rose-strong with white text?

## Proposed `src/app/globals.css`

```css
@import "tailwindcss";

@theme static {
  --color-cream: #FBF6EE;
  --color-aubergine: #3A2140;
  --color-aubergine-deep: #120D15;
  --color-lavender: #D8CCEE;
  --color-lavender-line: #C7B6E2;
  --color-lavender-strong: #6B55A3;
  --color-rose: #DFA3AC;
  --color-rose-strong: #A24D62;
  --color-peach: #FBE4D3;

  --color-canvas: #FBF6EE;
  --color-surface: #FFFFFF;
  --color-surface-warm: #FBE4D3;
  --color-ink: #2B2130;
  --color-ink-muted: #5F5566;
  --color-ink-subtle: #7A6F80;
  --color-border: #E9DDCC;
  --color-border-strong: #8F8172;
  --color-nav: #3A2140;
  --color-nav-ink: #F7F0F5;
  --color-nav-ink-muted: #D9CBDD;
  --color-primary: #DFA3AC;
  --color-primary-hover: #D58F9A;
  --color-on-primary: #2B2130;
  --color-accent: #D8CCEE;
  --color-accent-hover: #CBBCE6;
  --color-on-accent: #2B2130;
  --color-accent-line: #C7B6E2;
  --color-accent-strong: #6B55A3;
  --color-focus: #6B55A3;
  --color-focus-on-nav: #C7B6E2;
  --color-danger: #962D26;
  --color-selection: #E6DCF5;

  --color-mood-joyful: #E9B23F;  --color-mood-joyful-soft: #FCEBC2;  --color-mood-joyful-ink: #7A5200;
  --color-mood-calm: #6FB8A6;    --color-mood-calm-soft: #D5EEE7;    --color-mood-calm-ink: #1E6656;
  --color-mood-okay: #B8AF9C;    --color-mood-okay-soft: #ECE7DC;    --color-mood-okay-ink: #5A5447;
  --color-mood-anxious: #E39A5C; --color-mood-anxious-soft: #FBE0C9; --color-mood-anxious-ink: #8A4513;
  --color-mood-sad: #7F9ED6;     --color-mood-sad-soft: #DCE5F5;     --color-mood-sad-ink: #2E4C84;
  --color-mood-angry: #D8685F;   --color-mood-angry-soft: #F8D9D5;   --color-mood-angry-ink: #962D26;

  --text-xs: 0.8125rem;   --text-xs--line-height: 1.45;
  --text-sm: 0.9375rem;   --text-sm--line-height: 1.5;
  --text-base: 1.0625rem; --text-base--line-height: 1.6;
  --text-lg: 1.25rem;     --text-lg--line-height: 1.7;
  --text-xl: 1.5rem;      --text-xl--line-height: 1.35;
  --text-2xl: 1.875rem;   --text-2xl--line-height: 1.25;
  --text-3xl: 2.375rem;   --text-3xl--line-height: 1.15;
  --text-4xl: 3rem;       --text-4xl--line-height: 1.1;

  --radius-control: 0.625rem;
  --radius-card: 1rem;
  --radius-panel: 1.5rem;
  --shadow-card: 0 1px 2px rgb(58 33 64 / 0.06), 0 6px 16px -8px rgb(58 33 64 / 0.10);
  --shadow-raised: 0 2px 4px rgb(58 33 64 / 0.06), 0 12px 28px -12px rgb(58 33 64 / 0.18);
  --spacing-gutter: 1rem;
  --spacing-card: 1.5rem;
  --container-prose: 40rem;
  --container-app: 76rem;
  --ease-calm: cubic-bezier(0.2, 0.8, 0.2, 1);
}

@theme inline {
  --font-display: var(--font-garamond), "Iowan Old Style", Georgia, serif;
  --font-serif: var(--font-source-serif), Georgia, "Times New Roman", serif;
}

:root { color-scheme: light dark; }
:root[data-theme="light"] { color-scheme: light; }

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --color-canvas: #1B151E;
    --color-surface: #262029;
    --color-surface-warm: #33261F;
    --color-ink: #F3ECE4;
    --color-ink-muted: #BCB1BF;
    --color-ink-subtle: #9D92A2;
    --color-border: #3D3343;
    --color-border-strong: #7D7084;
    --color-nav: #120D15;
    --color-nav-ink: #F3ECE4;
    --color-nav-ink-muted: #BCB1BF;
    --color-primary: #E3A9B2;
    --color-primary-hover: #EBBBC2;
    --color-on-primary: #1B151E;
    --color-accent: #C3B0E8;
    --color-accent-hover: #D2C3EE;
    --color-on-accent: #1B151E;
    --color-accent-line: #5B4B72;
    --color-accent-strong: #C3B0E8;
    --color-focus: #C3B0E8;
    --color-focus-on-nav: #C3B0E8;
    --color-danger: #F0A098;
    --color-selection: #4A3C5E;

    --color-mood-joyful: #E0AE45;  --color-mood-joyful-soft: #3A2E14;  --color-mood-joyful-ink: #F5CF7A;
    --color-mood-calm: #6FB8A6;    --color-mood-calm-soft: #16322C;    --color-mood-calm-ink: #8FD3C2;
    --color-mood-okay: #A79F8E;    --color-mood-okay-soft: #302C25;    --color-mood-okay-ink: #D3CCBD;
    --color-mood-anxious: #DE955A; --color-mood-anxious-soft: #3B2619; --color-mood-anxious-ink: #F2B585;
    --color-mood-sad: #7F9ED6;     --color-mood-sad-soft: #1E2A42;     --color-mood-sad-ink: #A9C0EC;
    --color-mood-angry: #D8685F;   --color-mood-angry-soft: #3D1F1D;   --color-mood-angry-ink: #F0A098;

    --shadow-card: none;
    --shadow-raised: 0 12px 28px -12px rgb(0 0 0 / 0.6);
  }
}

@layer base {
  html { -webkit-text-size-adjust: 100%; }
  body {
    background-color: var(--color-canvas);
    color: var(--color-ink);
    font-family: var(--font-serif);
    font-size: var(--text-base);
    line-height: var(--text-base--line-height);
    font-optical-sizing: auto;
    -webkit-font-smoothing: antialiased;
  }
  h1, h2, h3 { font-family: var(--font-display); font-weight: 500; text-wrap: balance; }
  p { text-wrap: pretty; }
  ::selection { background-color: var(--color-selection); color: var(--color-ink); }
  ::placeholder { color: var(--color-ink-muted); opacity: 1; }
  :focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; border-radius: 4px; }
  [data-surface="nav"] { --color-focus: var(--color-focus-on-nav); }
  .nums { font-variant-numeric: lining-nums tabular-nums; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

## Proposed font setup in `src/app/layout.tsx`

```tsx
import { EB_Garamond, Source_Serif_4 } from "next/font/google";

const garamond = EB_Garamond({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-garamond", display: "swap" });
const sourceSerif = Source_Serif_4({ subsets: ["latin"], axes: ["opsz"], variable: "--font-source-serif", display: "swap" });

// <html lang="en" className={`${garamond.variable} ${sourceSerif.variable}`}>
// viewport.themeColor: light #3A2140, dark #120D15
```
