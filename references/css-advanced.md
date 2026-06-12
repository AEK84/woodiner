# Advanced CSS for RTL — unicode-bidi, writing-mode, edge cases

## unicode-bidi Property

The most powerful (and dangerous) RTL CSS property.

```css
/* isolate: creates a new bidi context — good for inline elements */
.badge { unicode-bidi: isolate; }

/* isolate-override: forces direction, ignoring Unicode bidi algorithm */
.force-rtl { 
  direction: rtl; 
  unicode-bidi: bidi-override; /* Use with care — can break mixed text */
}

/* plaintext: use the paragraph's base direction — good for user input */
input, textarea { unicode-bidi: plaintext; }
```

## Mixed-Direction Text (Bidi)

```html
<!-- Phone numbers in RTL text -->
<p dir="rtl">
  شماره تماس: 
  <bdi dir="ltr">+98 21 1234 5678</bdi>
</p>

<!-- English brand name in Persian sentence -->
<p dir="rtl">
  این محصول توسط 
  <span dir="ltr">Apple</span>
  ساخته شده است.
</p>

<!-- URLs always LTR -->
<p dir="rtl">
  سایت: 
  <a href="..." dir="ltr">https://example.com</a>
</p>
```

## CSS Logical Properties — Full Reference

```css
/* Sizing */
inline-size: 100%;        /* width */
block-size: 100%;         /* height */
min-inline-size: 200px;   /* min-width */
max-block-size: 500px;    /* max-height */

/* Margin */
margin-inline: 1rem;           /* margin-left + margin-right */
margin-inline-start: 1rem;     /* margin-left in LTR, margin-right in RTL */
margin-inline-end: 1rem;       /* margin-right in LTR, margin-left in RTL */
margin-block: 1rem;            /* margin-top + margin-bottom */
margin-block-start: 1rem;      /* margin-top */
margin-block-end: 1rem;        /* margin-bottom */

/* Padding */
padding-inline: 1rem;
padding-inline-start: 1rem;
padding-inline-end: 1rem;
padding-block: 1rem;
padding-block-start: 1rem;
padding-block-end: 1rem;

/* Border */
border-inline: 1px solid;
border-inline-start: 2px solid blue;  /* left border in LTR, right in RTL */
border-inline-end: 2px solid red;
border-block-start: 1px solid;        /* top border */
border-block-end: 1px solid;          /* bottom border */

/* Border Radius */
border-start-start-radius: 8px;   /* top-left in LTR, top-right in RTL */
border-start-end-radius: 8px;     /* top-right in LTR, top-left in RTL */
border-end-start-radius: 8px;     /* bottom-left in LTR, bottom-right in RTL */
border-end-end-radius: 8px;       /* bottom-right in LTR, bottom-left in RTL */

/* Position */
inset-inline-start: 0;    /* left: 0 in LTR, right: 0 in RTL */
inset-inline-end: 0;      /* right: 0 in LTR, left: 0 in RTL */
inset-block-start: 0;     /* top: 0 */
inset-block-end: 0;       /* bottom: 0 */
inset-inline: 0;          /* left: 0; right: 0 */
inset-block: 0;           /* top: 0; bottom: 0 */

/* Overflow */
overflow-inline: auto;    /* overflow-x */
overflow-block: auto;     /* overflow-y */
```

## RTL Sticky Sidebar

```css
/* Sticky sidebar that works in both RTL and LTR */
.sidebar {
  position: sticky;
  block-start: 1rem;       /* top: 1rem */
  align-self: flex-start;  /* Don't stretch in flex parent */
  max-block-size: calc(100vh - 2rem); /* max-height */
  overflow-y: auto;
}
```

## RTL Gradient Backgrounds

Gradients need explicit direction keywords:

```css
/* ❌ Physical direction — won't flip */
.hero {
  background: linear-gradient(to right, #6366f1, #8b5cf6);
}

/* ✅ Logical direction — flips in RTL */
.hero {
  background: linear-gradient(to inline-end, #6366f1, #8b5cf6);
}

/* Or use degrees which are absolute and don't flip: */
.hero {
  background: linear-gradient(90deg, #6366f1, #8b5cf6);
  /* In RTL, manually change: */
}
[dir="rtl"] .hero {
  background: linear-gradient(270deg, #6366f1, #8b5cf6);
}
```

## RTL Box Shadow

Box shadows with directional offsets:

```css
/* Card shadow — direction-aware */
.card {
  /* Default: shadow to the bottom-right */
  box-shadow: 4px 4px 12px rgba(0,0,0,0.1);
}

[dir="rtl"] .card {
  /* RTL: shadow to the bottom-LEFT */
  box-shadow: -4px 4px 12px rgba(0,0,0,0.1);
}

/* Or use symmetric shadow (no direction bias): */
.card {
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);  /* Top/bottom only — always works */
}
```

## Print Styles for RTL

```css
@media print {
  html[dir="rtl"] {
    direction: rtl;
  }
  
  /* Ensure page margins are correct */
  @page {
    margin-inline-start: 2cm;
    margin-inline-end: 1.5cm;
  }
}
```

## Accessibility in RTL

```html
<!-- Screen reader direction hints -->
<html lang="fa" dir="rtl">

<!-- Mixed content: help screen readers -->
<p dir="rtl">
  این کتاب
  <span lang="en" dir="ltr">Harry Potter</span>
  است.
</p>

<!-- aria-label should match the UI language -->
<button aria-label="بستن پنجره">✕</button>

<!-- For icon-only buttons, confirm aria-label is in RTL language -->
<button aria-label="برو به صفحه قبلی">
  <ChevronRight /> <!-- visually flipped in RTL, semantically "previous" -->
</button>
```

## CSS Custom Properties for RTL

```css
:root {
  --dir: rtl;
  --start: right;
  --end: left;
  --start-factor: 1;    /* 1 for RTL, -1 for LTR — for JS animations */
}

/* LTR override */
[dir="ltr"] {
  --dir: ltr;
  --start: left;
  --end: right;
  --start-factor: -1;
}

/* Usage */
.tooltip {
  left: var(--start, right);  /* Fallback for old browsers */
}

/* In JavaScript: */
/* const factor = getComputedStyle(el).getPropertyValue('--start-factor'); */
/* el.style.transform = `translateX(${factor * 100}%)`; */
```
