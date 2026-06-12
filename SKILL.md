---
name: rtl-frontend
description: >
  Essential rules and best practices for building RTL (Right-to-Left) frontend projects
  for Persian (Farsi), Arabic, Hebrew, and other RTL languages. Use this skill whenever
  the user is building any UI component, page, layout, form, or full project that involves
  RTL languages — even if they only mention "فارسی", "عربی", "RTL", "راست به چپ", or
  "Persian/Arabic/Hebrew UI". Also trigger when user says things like "داشبورد فارسی",
  "صفحه لاگین فارسی", "کامپوننت RTL", or any request to build UI with Farsi/Arabic text.
  This skill covers HTML, CSS, React, Vue, Tailwind, and all major frontend stacks.
---

# RTL Frontend Development — راهنمای جامع

This skill covers the **complete, production-grade** ruleset for building RTL-first or RTL-aware frontend projects. Every rule here exists because ignoring it causes real visual, functional, or accessibility bugs in RTL layouts.

---

## 1. THE GOLDEN RULE — HTML `dir` at the Root

**Always set `dir="rtl"` on `<html>`.** This single attribute is the foundation of everything else. Without it, nothing works correctly — not Flexbox order, not Grid columns, not scrollbars, not browser UI, not focus order.

```html
<!-- ✅ CORRECT — dir on <html> fixes everything globally -->
<html lang="fa" dir="rtl">
<html lang="ar" dir="rtl">
<html lang="he" dir="rtl">

<!-- ❌ WRONG — CSS-only direction, does NOT fix layout order -->
<html lang="fa">
<style>body { direction: rtl; }</style>

<!-- ❌ WRONG — dir only on body, misses <html>-level browser behaviors -->
<html lang="fa">
<body dir="rtl">
```

**Why `<html dir="rtl">` and not just CSS?**

| What changes with `<html dir="rtl">` | CSS `direction: rtl` alone |
|--------------------------------------|---------------------------|
| ✅ Flexbox row order flips | ✅ Text alignment flips |
| ✅ Grid column order flips | ❌ Flexbox order unchanged |
| ✅ Scrollbar moves to left side | ❌ Grid order unchanged |
| ✅ Browser UI (alerts, selects) go RTL | ❌ Scrollbar stays right |
| ✅ Tab/focus order follows visual order | ❌ Focus order wrong |
| ✅ `<input>` placeholder aligns right | ❌ Native elements broken |

---

## 1.1 DOM ORDER — The Most Misunderstood RTL Rule

This is the root cause of **most RTL bugs**.

### The Rule:
**Write your HTML in the logical reading order for your language.** With `dir="rtl"` on `<html>`, the browser will render it visually correct automatically.

```html
<!-- Persian navbar: "لوگو" is first in reading order (right side) -->
<!-- ✅ CORRECT — HTML order matches reading order, dir="rtl" handles visual flip -->
<html dir="rtl">
<nav>
  <a href="/">لوگو</a>          <!-- renders on RIGHT ✅ -->
  <ul>
    <li>خانه</li>
    <li>درباره ما</li>
    <li>تماس</li>
  </ul>
  <button>ورود</button>          <!-- renders on LEFT ✅ -->
</nav>
```

```html
<!-- ❌ WRONG — Developer thinks "right = first in HTML" and writes it backwards -->
<!-- This makes the DOM order wrong for screen readers and keyboard nav -->
<html lang="fa"> <!-- NO dir attribute! -->
<nav style="direction:rtl">
  <button>ورود</button>          <!-- visually right but semantically last -->
  <ul>...</ul>
  <a href="/">لوگو</a>          <!-- visually left but semantically first -->
</nav>
```

### What breaks without global `dir="rtl"`:

```html
<!-- Without dir="rtl" on html, a flex row: -->
<div style="display:flex">
  <div>اول</div>    <!-- renders LEFT  ❌ should be RIGHT -->
  <div>دوم</div>    <!-- renders RIGHT ❌ should be LEFT  -->
</div>

<!-- With dir="rtl" on html: -->
<div style="display:flex">
  <div>اول</div>    <!-- renders RIGHT ✅ -->
  <div>دوم</div>    <!-- renders LEFT  ✅ -->
</div>
```

### Component order rule:
In an RTL page, always ask: **"What comes first when reading right-to-left?"** — that element goes first in the DOM. Trust `dir="rtl"` to handle the visual position.

```html
<!-- Card with icon + title + action -->
<!-- Reading order: title first, then description, action at end -->
<div class="card">
  <h2>عنوان کارت</h2>           <!-- rightmost ✅ -->
  <p>توضیحات کارت</p>
  <button>بیشتر بخوانید</button> <!-- leftmost ✅ -->
</div>
<!-- With dir="rtl" this renders exactly right — no CSS tricks needed -->
```

For **mixed-direction pages** (e.g., RTL site with English code blocks):
```html
<p dir="rtl">این متن فارسی است</p>
<code dir="ltr">const x = 1;</code>
```

---

## 2. CSS LOGICAL PROPERTIES — The Modern Way

**Never use physical properties (left/right) for layout.** Use logical properties that automatically flip with direction.

| ❌ Physical (Don't Use) | ✅ Logical (Use This) |
|------------------------|----------------------|
| `margin-left` | `margin-inline-start` |
| `margin-right` | `margin-inline-end` |
| `padding-left` | `padding-inline-start` |
| `padding-right` | `padding-inline-end` |
| `border-left` | `border-inline-start` |
| `border-right` | `border-inline-end` |
| `left: 0` | `inset-inline-start: 0` |
| `right: 0` | `inset-inline-end: 0` |
| `text-align: left` | `text-align: start` |
| `text-align: right` | `text-align: end` |
| `float: left` | `float: inline-start` |
| `float: right` | `float: inline-end` |

**When physical properties are acceptable:**
- Decorative elements that don't depend on reading direction (e.g., a centered hero image)
- Explicitly directional icons that should NOT flip (warning: test this assumption)

---

## 2.1 MIXED-DIRECTION TEXT — unicode-bidi

When Persian/Arabic and Latin/numbers appear in the **same line**, the Unicode Bidi Algorithm runs automatically — but it can produce wrong results. Control it explicitly:

```html
<!-- ❌ Without isolation: bidi algorithm may reorder punctuation/numbers wrong -->
<p dir="rtl">قیمت: 1,200,000 تومان است.</p>
<!-- The comma in the number may appear on wrong side -->

<!-- ✅ Isolate LTR segments inside RTL text -->
<p dir="rtl">قیمت: <bdi>1,200,000</bdi> تومان است.</p>

<!-- ✅ Or with CSS isolation -->
<p dir="rtl">
  تماس با
  <span style="unicode-bidi: isolate; direction: ltr;">+98 21 1234 5678</span>
</p>

<!-- ✅ URLs, emails always need isolation -->
<p dir="rtl">
  سایت ما:
  <a href="..." dir="ltr" style="unicode-bidi: isolate;">https://example.com</a>
</p>
```

**The `<bdi>` element** is purpose-built for this — use it for:
- Phone numbers inside Persian text
- Prices and formatted numbers
- English brand names in Persian sentences
- Any LTR content embedded in RTL paragraph

---

## 3. TYPOGRAPHY — Persian/Arabic Fonts

### Font Stack

```css
/* Persian (Farsi) */
body {
  font-family: 'Vazirmatn', 'IRANSans', 'Tahoma', 'Arial', sans-serif;
}

/* Arabic */
body {
  font-family: 'Cairo', 'Tajawal', 'Noto Sans Arabic', 'Arial', sans-serif;
}

/* Hebrew */
body {
  font-family: 'Heebo', 'Assistant', 'Arial', sans-serif;
}
```

### Loading Vazirmatn (Best Persian Font — Google Fonts)
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@100..900&display=swap" rel="stylesheet">
```

### Font Rules
- **NEVER** use Latin-only fonts (Roboto, Inter, etc.) as the primary font for RTL text — they will fall back to system fonts for Arabic/Persian characters, causing mixed weights and heights.
- Always include a fallback: `Tahoma` and `Arial` have decent Persian support as last resort.
- **Line height** for Persian/Arabic should be `1.7–2.0` (Latin fonts use 1.4–1.6; RTL scripts need more vertical space due to diacritics).
- **Letter spacing (`letter-spacing`):** Set to `0` or `normal` for Arabic/Persian — negative or positive tracking breaks glyph connections in connected scripts.

```css
/* ✅ RTL-safe typography defaults */
body[dir="rtl"] {
  font-family: 'Vazirmatn', Tahoma, Arial, sans-serif;
  line-height: 1.8;
  letter-spacing: 0;
}
```

---

## 4. NUMBERS — Persian vs Arabic Numerals

A critical detail most developers miss:

```javascript
// Persian/Farsi numerals: ۰۱۲۳۴۵۶۷۸۹
// Arabic-Indic numerals: ٠١٢٣٤٥٦٧٨٩
// Western (ASCII): 0123456789

// CSS approach — forces Persian numerals in Farsi contexts:
.persian-numbers {
  font-feature-settings: "ss01"; /* Vazirmatn Persian digits */
}

// Or use unicode directly in content
```

**Decide and be consistent:** Most Persian web apps today use Western (ASCII) numerals — this is acceptable and avoids complexity. If you use Persian numerals, you need a conversion utility:

```javascript
const toPersianNumerals = (num) => 
  num.toString().replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);

const toWesternNumerals = (str) =>
  str.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
```

---

## 5. FLEXBOX IN RTL

Flexbox **automatically respects `dir`** — `flex-start` becomes the right side in RTL. This is correct behavior but easy to forget.

```css
/* In RTL, this aligns to the RIGHT (which is "start") */
.container {
  display: flex;
  justify-content: flex-start; /* → items go to RIGHT in RTL */
}
```

**Key Flexbox RTL rules:**
- `row` direction flows right-to-left automatically ✅
- `row-reverse` flows left-to-right (use when you explicitly need LTR order in RTL context)
- `column` and `column-reverse` are unaffected by dir

**Common pitfall — icon + text combos:**
```html
<!-- ❌ Broken in RTL — hardcoded margin-left -->
<button>
  <icon /> 
  <span style="margin-left: 8px">ذخیره</span>
</button>

<!-- ✅ Correct — gap handles both directions -->
<button style="display:flex; align-items:center; gap:8px;">
  <icon />
  <span>ذخیره</span>
</button>
```

---

## 6. GRID IN RTL

CSS Grid **also respects `dir`** — column 1 is on the right in RTL.

```css
/* In RTL: column 1 = rightmost, column 3 = leftmost */
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}
```

**Sidebar layouts:**
```css
/* RTL sidebar: sidebar appears on RIGHT by default */
.layout {
  display: grid;
  grid-template-columns: 1fr 280px; /* content | sidebar */
}
/* In RTL, sidebar (last column) is on the LEFT — which is what you want */
```

---

## 7. ICONS AND DIRECTIONAL ASSETS

**Not all icons should flip in RTL.** This is one of the most nuanced areas.

### Icons that SHOULD flip (mirrored in RTL):
- Arrows (next/prev, forward/back)
- Chevrons used for navigation
- "Back" button icons
- Breadcrumb separators
- List indent/outdent
- Text direction icons
- Checkmark with directional meaning

### Icons that should NOT flip:
- Play/pause/stop buttons (media controls are universal)
- Clock/time icons
- Phone icons
- Warning/error triangles
- Logos and brand marks
- Wrench/settings icons

```css
/* Flip directional icons in RTL */
[dir="rtl"] .icon-arrow-right,
[dir="rtl"] .icon-chevron-right,
[dir="rtl"] .icon-back {
  transform: scaleX(-1);
}

/* Or use a utility class */
.icon-directional {
  display: inline-block;
}
[dir="rtl"] .icon-directional {
  transform: scaleX(-1);
}
```

---

## 8. FORMS IN RTL

Forms need special attention. Each input type has different RTL behavior.

```html
<!-- Text inputs: align to right, placeholder also RTL -->
<input 
  type="text" 
  dir="rtl"
  placeholder="نام خود را وارد کنید"
/>

<!-- But number/email/phone inputs should be LTR data, RTL label -->
<label dir="rtl">شماره تلفن</label>
<input type="tel" dir="ltr" placeholder="09123456789" />

<!-- Search: icon position flips, input text is RTL -->
<div class="search-wrapper" dir="rtl">
  <input type="search" />
  <icon class="search-icon" /> <!-- Will be on LEFT in RTL (which is "end") -->
</div>
```

**Validation messages** must also be RTL:
```css
.error-message {
  text-align: start; /* Aligns to right in RTL */
  direction: inherit;
}
```

---

## 9. SCROLL AND OVERFLOW IN RTL

RTL changes where the scrollbar appears and where `scrollLeft` = 0.

```css
/* Scrollbar appears on LEFT in RTL (correct behavior, browser handles it) */
.scrollable {
  overflow-x: auto;
  direction: rtl;
}
```

**JavaScript scroll position in RTL:**
```javascript
// ⚠️ scrollLeft behavior varies by browser in RTL:
// Chrome/Edge: scrollLeft is 0 at rightmost position, negative going left
// Firefox: scrollLeft is 0 at rightmost, positive going left  
// Safari: scrollLeft is 0 at rightmost, positive going left

// Use scrollEnd utility for cross-browser RTL scroll:
const getScrollEnd = (el) => {
  const { scrollLeft, scrollWidth, clientWidth } = el;
  return Math.abs(scrollLeft) + clientWidth >= scrollWidth - 1;
};
```

---

## 10. ANIMATIONS AND TRANSITIONS IN RTL

Animations using `translateX` must be reversed in RTL:

```css
/* LTR slide-in from left */
@keyframes slideIn {
  from { transform: translateX(-100%); }
  to   { transform: translateX(0); }
}

/* RTL: slide-in from right */
[dir="rtl"] .slide-in {
  animation-name: slideInRTL;
}
@keyframes slideInRTL {
  from { transform: translateX(100%); }
  to   { transform: translateX(0); }
}

/* Better approach: use logical values where possible */
@keyframes slideInLogical {
  from { translate: -100% 0; } /* Respects direction in modern browsers */
  to   { translate: 0 0; }
}
```

**Toast/notification position:**
```css
/* LTR: toasts bottom-right */
.toast { bottom: 1rem; right: 1rem; }

/* RTL: toasts should be bottom-LEFT (= inline-end) */
.toast {
  bottom: 1rem;
  inset-inline-end: 1rem; /* Automatically right in LTR, left in RTL */
}
```

---

## 11. TAILWIND CSS IN RTL

Tailwind v3+ has built-in RTL support with the `rtl:` variant.

```html
<!-- ✅ Using RTL modifier -->
<div class="ml-4 rtl:ml-0 rtl:mr-4">...</div>

<!-- ✅ Even better: use logical property plugins -->
<div class="ms-4">...</div>  <!-- margin-inline-start -->
<div class="me-4">...</div>  <!-- margin-inline-end -->
<div class="ps-4">...</div>  <!-- padding-inline-start -->
<div class="pe-4">...</div>  <!-- padding-inline-end -->
```

**Tailwind config for RTL project:**
```javascript
// tailwind.config.js
module.exports = {
  // Enable RTL variant
  // (enabled by default in v3, but confirm)
  theme: {
    extend: {
      fontFamily: {
        sans: ['Vazirmatn', 'Tahoma', 'Arial', 'sans-serif'],
      },
    },
  },
}
```

---

## 12. REACT RTL PATTERNS

### Context-based direction provider:
```jsx
// DirectionContext.jsx
import { createContext, useContext } from 'react';

const DirectionContext = createContext('rtl');

export const DirectionProvider = ({ dir = 'rtl', children }) => (
  <DirectionContext.Provider value={dir}>
    <div dir={dir}>
      {children}
    </div>
  </DirectionContext.Provider>
);

export const useDirection = () => useContext(DirectionContext);
```

### RTL-aware spacing component:
```jsx
// Use gap instead of margin for flex children
const Stack = ({ children, gap = 8 }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap }}>
    {children}
  </div>
);
// ✅ Works in both RTL and LTR — gap doesn't have a direction
```

---

## 13. MUI / SHADCN / CHAKRA RTL SETUP

### Material UI (MUI):
```jsx
import { createTheme, ThemeProvider } from '@mui/material';
import rtlPlugin from 'stylis-plugin-rtl';
import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';
import { prefixer } from 'stylis';

const cacheRtl = createCache({
  key: 'muirtl',
  stylisPlugins: [prefixer, rtlPlugin],
});

const theme = createTheme({ direction: 'rtl' });

function RTLApp() {
  return (
    <CacheProvider value={cacheRtl}>
      <ThemeProvider theme={theme}>
        <App />
      </ThemeProvider>
    </CacheProvider>
  );
}
```

### Chakra UI:
```jsx
import { ChakraProvider, extendTheme } from '@chakra-ui/react';

const theme = extendTheme({ direction: 'rtl' });

// Wrap app:
<ChakraProvider theme={theme}>
  <App />
</ChakraProvider>
```

---

## 13.1 THIRD-PARTY LIBRARIES — RTL Gotchas

Many popular libraries assume LTR. Always verify before using:

| Library | RTL Support | Fix |
|---------|-------------|-----|
| Swiper.js | ✅ Built-in | Set `dir="rtl"` on container |
| Splide | ✅ Built-in | `direction: 'rtl'` in options |
| Chart.js | ⚠️ Partial | Set `rtl: true` in options |
| ApexCharts | ✅ Good | `chart: { rtl: true }` |
| React Select | ⚠️ Partial | Set `menuPlacement` + custom styles |
| React DatePicker | ❌ Poor | Use `react-datepicker` with locale, or use Jalali libs |
| Quill editor | ⚠️ Manual | Add RTL toolbar button |
| TipTap | ✅ Good | Built-in RTL support |
| Leaflet maps | ✅ Unaffected | Maps are not direction-sensitive |
| Recharts | ⚠️ Partial | Legends may need manual RTL styling |

```javascript
// Swiper RTL
<Swiper dir="rtl" ...>

// Chart.js RTL
const chart = new Chart(ctx, {
  options: {
    plugins: { legend: { rtl: true } },
    scales: { x: { reverse: true } }
  }
});

// ApexCharts RTL
const options = {
  chart: { rtl: true }
};
```

---

## 13.2 KEYBOARD / FOCUS ORDER IN RTL

Tab order must match visual reading order (right → left in RTL). With proper `dir="rtl"` on `<html>`, browsers handle this automatically — **but only if DOM order is correct** (see section 1.1).

```html
<!-- ✅ Tab order: لوگو → خانه → درباره → تماس → ورود (right to left) -->
<html dir="rtl">
<nav>
  <a href="/">لوگو</a>       <!-- tab 1 — rightmost -->
  <a href="/home">خانه</a>   <!-- tab 2 -->
  <a href="/about">درباره</a><!-- tab 3 -->
  <a href="/contact">تماس</a><!-- tab 4 -->
  <button>ورود</button>      <!-- tab 5 — leftmost -->
</nav>
```

```html
<!-- ❌ BROKEN — CSS tricks to move elements visually but DOM order is wrong -->
<!-- Screen readers and keyboard users get: ورود → تماس → درباره → خانه → لوگو -->
<html lang="fa"> <!-- NO dir! -->
<nav style="direction:rtl; display:flex; flex-direction:row-reverse">
  <button>ورود</button>      <!-- DOM first = tab 1, but VISUAL leftmost -->
  ...
</nav>
```

**Never use `flex-direction: row-reverse` or `order` property to fake RTL.** Always rely on `dir="rtl"` + correct DOM order.

---

## 14. RESPONSIVE DESIGN — MOBILE-FIRST RTL

### The Philosophy: Mobile-First means writing the smallest layout first, then scaling up.

**Never use `display:none` or `visibility:hidden` to switch between layouts.** Every hidden element wastes bandwidth, hurts performance, and breaks screen readers. Instead, build one component that *adapts* at every size.

---

### 14.1 VIEWPORT & META TAG

The foundation of any mobile-first project:

```html
<head>
  <meta charset="UTF-8">
  <!-- REQUIRED: without this, mobile browsers zoom out and RTL breaks -->
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <html lang="fa" dir="rtl">
</head>
```

---

### 14.2 BREAKPOINT SYSTEM — The Standard Scale

Define once, use everywhere. These are production-grade breakpoints matching real device ranges:

```css
/* tokens/breakpoints.css */
:root {
  --bp-xs:  320px;   /* Very small phones (iPhone SE, Galaxy A) */
  --bp-sm:  480px;   /* Large phones (iPhone Pro Max, Galaxy S) */
  --bp-md:  768px;   /* Tablets portrait (iPad, Tab S) */
  --bp-lg:  1024px;  /* Tablets landscape + small laptops */
  --bp-xl:  1280px;  /* Desktops */
  --bp-2xl: 1536px;  /* Large monitors */
}
```

```css
/* Mobile-first media queries — always min-width, NEVER max-width as primary */

/* Base styles (no query) = mobile — 320px and up */
.container { padding-inline: 1rem; }

/* Large phone */
@media (min-width: 480px) {
  .container { padding-inline: 1.5rem; }
}

/* Tablet */
@media (min-width: 768px) {
  .container { padding-inline: 2rem; }
}

/* Desktop */
@media (min-width: 1024px) {
  .container {
    padding-inline: 2rem;
    max-width: 1200px;
    margin-inline: auto;
  }
}

/* Large desktop */
@media (min-width: 1280px) {
  .container { max-width: 1440px; }
}
```

**Why min-width (not max-width)?**
- Mobile-first = start with the simplest layout, add complexity for larger screens
- `max-width` is desktop-first — you're overriding rich styles down to mobile
- min-width queries compose cleanly; max-width queries create specificity wars

---

### 14.3 COMPONENT SIZING — Fluid + Fixed Hybrid

The rule: **fluid width, fixed minimum, fluid typography.**

```css
/* ✅ Fluid component — adapts without breakpoints */
.card {
  width: 100%;              /* Full width on mobile */
  max-width: 480px;         /* Cap on desktop */
  padding: clamp(1rem, 4vw, 2rem);  /* Scales with viewport */
}

/* ✅ Fluid type scale — no jumping at breakpoints */
:root {
  --text-sm:   clamp(0.75rem,  2vw,  0.875rem);  /* 12–14px */
  --text-base: clamp(0.9375rem, 2.5vw, 1.0625rem); /* 15–17px */
  --text-lg:   clamp(1rem,     3vw,  1.25rem);   /* 16–20px */
  --text-xl:   clamp(1.125rem, 4vw,  1.5rem);    /* 18–24px */
  --text-2xl:  clamp(1.375rem, 5vw,  2rem);      /* 22–32px */
  --text-3xl:  clamp(1.75rem,  6vw,  3rem);      /* 28–48px */
}

body { font-size: var(--text-base); }
h1   { font-size: var(--text-3xl); }
h2   { font-size: var(--text-2xl); }
```

```css
/* ✅ Fluid spacing scale */
:root {
  --space-xs:  clamp(0.25rem, 1vw,  0.5rem);
  --space-sm:  clamp(0.5rem,  2vw,  0.75rem);
  --space-md:  clamp(0.75rem, 3vw,  1.25rem);
  --space-lg:  clamp(1rem,    4vw,  2rem);
  --space-xl:  clamp(1.5rem,  5vw,  3rem);
  --space-2xl: clamp(2rem,    7vw,  5rem);
}
```

---

### 14.4 LAYOUTS — One Component, All Screens

#### Navbar — Mobile hamburger → Desktop full

```html
<!-- Same DOM, different layout per breakpoint — NO hidden elements -->
<header class="header" dir="rtl">
  <a href="/" class="logo">لوگو</a>

  <!-- Nav items: stack on mobile, inline on desktop -->
  <nav class="nav">
    <a href="/home">خانه</a>
    <a href="/about">درباره</a>
    <a href="/contact">تماس</a>
  </nav>

  <!-- Hamburger: visible on mobile, hidden via CSS (not display:none) on desktop -->
  <button class="hamburger" aria-label="منو" aria-expanded="false">
    <span></span><span></span><span></span>
  </button>
</header>
```

```css
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-inline: var(--space-md);
  padding-block: var(--space-sm);
}

/* Mobile nav: hidden off-screen (NOT display:none — keeps in DOM, accessible) */
.nav {
  position: fixed;
  inset-block: 0;
  inset-inline-end: -100%;   /* Off-screen to the LEFT in RTL */
  width: min(280px, 80vw);
  background: var(--color-surface);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-xl) var(--space-lg);
  transition: inset-inline-end 0.3s ease;
  z-index: 100;
}

/* Open state — JS toggles this class */
.nav.open {
  inset-inline-end: 0;
}

/* Hamburger: only visible on mobile */
.hamburger {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

/* Desktop: nav inline, hamburger gone */
@media (min-width: 768px) {
  .nav {
    position: static;
    flex-direction: row;
    width: auto;
    padding: 0;
    background: transparent;
  }

  .hamburger {
    display: none;  /* ✅ OK here — hamburger has no content, hides a control */
  }
}
```

#### Grid that reflows — NOT two separate components

```css
/* ✅ One grid, all screen sizes */
.product-grid {
  display: grid;
  gap: var(--space-md);

  /* Auto-fit: fills as many columns as fit — no breakpoints needed */
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
}

/* If you need explicit breakpoint control: */
.card-grid {
  display: grid;
  gap: var(--space-md);
  grid-template-columns: 1fr;                  /* mobile: 1 col */
}

@media (min-width: 480px) {
  .card-grid { grid-template-columns: repeat(2, 1fr); }   /* large phone: 2 col */
}

@media (min-width: 1024px) {
  .card-grid { grid-template-columns: repeat(3, 1fr); }   /* desktop: 3 col */
}

@media (min-width: 1280px) {
  .card-grid { grid-template-columns: repeat(4, 1fr); }   /* wide: 4 col */
}
```

#### Sidebar layout — stacks on mobile, side-by-side on desktop

```css
/* ✅ Same HTML, different layout */
.page-layout {
  display: grid;
  gap: var(--space-lg);
  grid-template-columns: 1fr;              /* mobile: full width, sidebar below */
}

@media (min-width: 1024px) {
  .page-layout {
    grid-template-columns: 1fr 280px;      /* desktop: content | sidebar */
    /* In RTL: sidebar appears on LEFT (= inline-end) ✅ */
  }
}
```

#### Table → Cards on mobile

Tables on mobile are notorious. **Never hide a table and show cards separately.** Reflow the table:

```css
/* ✅ Table reflows to card-like layout on mobile */
@media (max-width: 767px) {
  table, thead, tbody, th, td, tr {
    display: block;
  }

  thead tr {
    /* Move headers off-screen but keep for screen readers */
    position: absolute;
    inset-inline-start: -9999px;
    inset-block-start: -9999px;
  }

  td {
    position: relative;
    padding-inline-start: 50%;  /* Space for label */
    text-align: start;
  }

  /* Show column header as label via data attribute */
  td::before {
    content: attr(data-label);
    position: absolute;
    inset-inline-start: var(--space-sm);
    font-weight: 700;
    white-space: nowrap;
  }
}
```

```html
<!-- Add data-label to each td -->
<tr>
  <td data-label="نام">علی رضایی</td>
  <td data-label="ایمیل">ali@example.com</td>
  <td data-label="وضعیت">فعال</td>
</tr>
```

---

### 14.5 TOUCH TARGETS — Mobile UX Rules

```css
/* ✅ All interactive elements must be at least 44×44px on mobile */
button,
a,
input,
select,
[role="button"] {
  min-block-size: 44px;
  min-inline-size: 44px;
}

/* Increase tap target without changing visual size */
.icon-btn {
  position: relative;
  width: 24px;
  height: 24px;
}

.icon-btn::after {
  content: '';
  position: absolute;
  inset: -10px;  /* Extends tap area 10px in all directions */
}

/* Persian text: slightly larger font on mobile for readability */
@media (max-width: 480px) {
  body { font-size: 1rem; }       /* 16px minimum — avoids iOS zoom on focus */
  input, select, textarea {
    font-size: 1rem !important;   /* iOS zooms in if font-size < 16px */
  }
}
```

**Critical iOS rule:** If any `<input>` has `font-size < 16px`, iOS Safari auto-zooms on focus. This breaks RTL layout badly. Always set input font-size ≥ 16px.

---

### 14.6 CONTAINER QUERIES — Component-level Responsiveness

Modern approach: component responds to its *container* size, not the viewport. Perfect for reusable RTL components:

```css
/* Card adapts based on its container, not viewport */
.card-wrapper {
  container-type: inline-size;
  container-name: card;
}

.card {
  display: flex;
  flex-direction: column;  /* stack on narrow containers */
  gap: var(--space-md);
}

/* When container is at least 400px wide → side by side */
@container card (min-width: 400px) {
  .card {
    flex-direction: row;
    align-items: center;
  }
}
```

This means the same card component works correctly whether it's in:
- A full-width page → horizontal layout
- A sidebar → vertical layout
- A modal → vertical layout
No extra CSS, no media query overrides.

---

### 14.7 TAILWIND RESPONSIVE + RTL

Tailwind's responsive prefixes are mobile-first by default:

```html
<!-- Mobile: full width stacked, Tablet: 2 col, Desktop: 3 col -->
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

<!-- Text: small on mobile, larger on desktop -->
<h1 class="text-xl sm:text-2xl lg:text-4xl font-bold">
  عنوان صفحه
</h1>

<!-- Padding: small on mobile, larger on desktop -->
<section class="px-4 sm:px-6 lg:px-8">

<!-- Sidebar: hidden on mobile (pushed below), shown on desktop -->
<!-- ✅ Use grid reflow, NOT hidden/shown -->
<div class="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
  <main>محتوا</main>
  <aside>سایدبار</aside>  <!-- stacks below on mobile, right column on desktop (left in RTL) -->
</div>

<!-- RTL + Responsive combined -->
<div class="ms-0 sm:ms-4 lg:ms-8">  <!-- margin-inline-start grows with screen -->
```

**Tailwind breakpoints (mobile-first):**
```
sm:   640px
md:   768px
lg:   1024px
xl:   1280px
2xl:  1536px
```

---

### 14.8 WHAT TO NEVER DO

```css
/* ❌ NEVER — hides content from screen readers and wastes bandwidth */
.desktop-nav { display: none; }
@media (min-width: 768px) {
  .mobile-nav  { display: none; }
  .desktop-nav { display: flex; }
}

/* ❌ NEVER — desktop-first, overrides cascade is messy */
@media (max-width: 767px) { ... }  /* fighting against defaults */

/* ❌ NEVER — magic pixel values not tied to a system */
@media (max-width: 812px) { ... }  /* where does 812 come from? */
@media (min-width: 993px) { ... }  /* use the scale from 14.2 */

/* ❌ NEVER — fixed widths that break on small screens */
.modal { width: 600px; }   /* broken on 320px phone */
.modal { width: min(600px, 95vw); padding: var(--space-md); } /* ✅ */

/* ❌ NEVER — absolute font sizes without fluid scaling */
h1 { font-size: 48px; }  /* too big on mobile */
h1 { font-size: clamp(1.75rem, 6vw, 3rem); } /* ✅ */
```

---

Before shipping any RTL UI, verify these:

**Foundation:**
- [ ] `<html dir="rtl" lang="fa">` is set (NOT just CSS `direction: rtl`)
- [ ] `<meta name="viewport" content="width=device-width, initial-scale=1.0">` is present
- [ ] DOM order matches logical reading order (right-to-left) — NOT reversed with CSS tricks
- [ ] No `flex-direction: row-reverse` or CSS `order` used to fake RTL layout

**Typography:**
- [ ] Persian/Arabic font loaded and applied (Vazirmatn for Farsi)
- [ ] `line-height` is at least `1.7` for Persian text
- [ ] `letter-spacing` is `0` for Persian/Arabic text
- [ ] Mixed RTL+LTR inline content uses `<bdi>` or `unicode-bidi: isolate`
- [ ] Input/select font-size ≥ 16px (prevents iOS auto-zoom)

**Spacing & Layout:**
- [ ] No hardcoded `margin-left` / `margin-right` — use logical properties
- [ ] No hardcoded `padding-left` / `padding-right` — use logical properties
- [ ] No hardcoded `left:` / `right:` in positioned elements — use `inset-inline-*`
- [ ] No fixed pixel widths without `min()` / `clamp()` guard

**Responsive:**
- [ ] All media queries are `min-width` (mobile-first), not `max-width`
- [ ] Breakpoints from standard scale (320/480/768/1024/1280/1536)
- [ ] No duplicate components hidden/shown per breakpoint — one component, adapts
- [ ] Touch targets are at least 44×44px on mobile
- [ ] Table reflows to card layout on mobile (not hidden + separate cards)
- [ ] Modal/dialog uses `width: min(600px, 95vw)` or fluid constraint
- [ ] Font sizes use `clamp()` — no hard jump at breakpoints
- [ ] Tested at: 320px / 375px / 768px / 1024px / 1280px

**Components:**
- [ ] Arrows and chevrons are flipped; non-directional icons (media, logos) are NOT flipped
- [ ] Forms: text inputs are RTL, phone/email/number inputs are `dir="ltr"`
- [ ] Scrollbar appears on the LEFT side
- [ ] Modals/drawers slide in from the correct side (start = right in RTL)
- [ ] Toasts/notifications appear at correct corner (`inset-inline-end`)
- [ ] Breadcrumbs read right-to-left with correct separator direction
- [ ] Tables: first column is on the RIGHT
- [ ] Dropdowns open toward the correct side
- [ ] Tooltips appear on the correct side

**Accessibility:**
- [ ] Tab/keyboard focus order matches visual reading order (right → left)
- [ ] Screen reader reads content in correct logical order
- [ ] No CSS `order` property reordering flex/grid items

**Third-party:**
- [ ] Chart libraries configured with `rtl: true`
- [ ] Slider/carousel configured with RTL option
- [ ] Date pickers show RTL calendar layout
- [ ] Number formatting consistent (Persian vs Western numerals)

---

## 16. QUICK REFERENCE — CSS RESET FOR RTL

Paste this as your RTL base reset:

```css
/* ============================================
   RTL Base Reset — Production Ready
   ============================================ */

*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* ---- Breakpoint tokens (use in media queries) ---- */
/* xs:320  sm:480  md:768  lg:1024  xl:1280  2xl:1536 */

/* ---- Fluid spacing scale ---- */
:root {
  --space-xs:  clamp(0.25rem, 1vw,  0.5rem);
  --space-sm:  clamp(0.5rem,  2vw,  0.75rem);
  --space-md:  clamp(0.75rem, 3vw,  1.25rem);
  --space-lg:  clamp(1rem,    4vw,  2rem);
  --space-xl:  clamp(1.5rem,  5vw,  3rem);
  --space-2xl: clamp(2rem,    7vw,  5rem);
}

/* ---- Fluid type scale ---- */
:root {
  --text-sm:   clamp(0.75rem,   2vw, 0.875rem);
  --text-base: clamp(0.9375rem, 2.5vw, 1.0625rem);
  --text-lg:   clamp(1rem,      3vw, 1.25rem);
  --text-xl:   clamp(1.125rem,  4vw, 1.5rem);
  --text-2xl:  clamp(1.375rem,  5vw, 2rem);
  --text-3xl:  clamp(1.75rem,   6vw, 3rem);
}

html {
  direction: rtl;
  lang: fa; /* or 'ar', 'he' */
  -webkit-text-size-adjust: 100%; /* Prevent iOS font scaling */
}

body {
  font-family: 'Vazirmatn', Tahoma, Arial, sans-serif;
  font-size: var(--text-base);
  line-height: 1.8;
  letter-spacing: 0;
  text-align: start;
}

/* ---- Images are responsive by default ---- */
img, video, svg {
  display: block;
  max-width: 100%;
  height: auto;
}

/* ---- Fix browser-default LTR elements ---- */
input,
textarea,
select {
  direction: rtl;
  text-align: start;
  font-family: inherit;
  font-size: 1rem; /* ≥16px prevents iOS zoom-on-focus */
}

/* ---- Numeric/code inputs stay LTR ---- */
input[type="number"],
input[type="tel"],
input[type="email"],
input[type="url"],
input[type="password"],
code,
pre,
.ltr {
  direction: ltr;
  text-align: left;
}

code, pre {
  font-family: 'JetBrains Mono', 'Fira Code', 'Courier New', monospace;
}

/* ---- Responsive container ---- */
.container {
  width: 100%;
  padding-inline: var(--space-md);
  margin-inline: auto;
}

@media (min-width: 1024px) {
  .container { max-width: 1200px; }
}

@media (min-width: 1280px) {
  .container { max-width: 1440px; }
}

/* ---- Touch targets ---- */
button, a, [role="button"] {
  min-block-size: 44px;
  min-inline-size: 44px;
}
```

---

## Reference Files

For framework-specific deep dives, see:
- `references/react-rtl.md` — React patterns, hooks, component library setup
- `references/css-advanced.md` — Advanced CSS logical properties, writing modes, unicode-bidi
- `references/fonts.md` — Persian/Arabic font comparison, loading strategies, performance
- `references/responsive-patterns.md` — Real-world responsive patterns: dashboard, forms, modals, cards, bottom nav, safe area insets

Read these reference files when the user is working on a specific framework or needs deep detail on a particular topic.
