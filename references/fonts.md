# Persian & Arabic Fonts — Reference Guide

## Persian (Farsi) Font Comparison

| Font | Style | Weights | Notes |
|------|-------|---------|-------|
| **Vazirmatn** | Modern, clean | 100–900 | ✅ Best choice. Variable font. Google Fonts. |
| **IRANSans** | Corporate, readable | 100–900 | Popular in Iran, not on Google Fonts |
| **Sahel** | Modern | 300–900 | Good alternative, Google Fonts |
| **Lalezar** | Display/bold only | 400 | For headings, decorative |
| **Amiri** | Classical | 400, 700 | For formal/religious content |
| **Dana** | Clean | 300–900 | Good for UI |

## Arabic Font Comparison

| Font | Style | Notes |
|------|-------|-------|
| **Cairo** | Modern sans | ✅ Best for UI, Google Fonts |
| **Tajawal** | Clean, minimal | Google Fonts |
| **Noto Sans Arabic** | Neutral, universal | Good fallback |
| **Amiri** | Traditional | For formal content |
| **Scheherazade** | Classical | For Quranic/religious |

## Loading Strategy

### Variable Font (Best Performance)
```html
<!-- Single file, all weights -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@100..900&display=swap" rel="stylesheet">
```

### Self-hosted (Best Privacy + Performance)
```css
@font-face {
  font-family: 'Vazirmatn';
  src: url('/fonts/Vazirmatn-VariableFont.woff2') format('woff2');
  font-weight: 100 900;
  font-style: normal;
  font-display: swap; /* Prevents invisible text during load */
}
```

### Critical CSS (for above-the-fold RTL text)
```html
<style>
  /* Inline critical font CSS to prevent FOUT */
  @font-face {
    font-family: 'Vazirmatn';
    font-weight: 400;
    font-display: block; /* Block until font loads — prevents layout shift for RTL */
    src: url('/fonts/Vazirmatn-Regular.woff2') format('woff2');
  }
</style>
```

## Persian Numeral Fonts

Vazirmatn includes Persian (Eastern Arabic) numerals. To switch between numeral styles:

```css
/* Western numerals (0-9) — default in Vazirmatn */
.western-nums { font-feature-settings: normal; }

/* Persian numerals (۰-۹) */
.persian-nums { font-feature-settings: "ss01" 1; }
```

## Font Size Recommendations

Persian text at equivalent Latin sizes reads slightly smaller. Compensate:

```css
:root {
  --font-size-sm: 0.875rem;   /* 14px — Persian reads as ~12px Latin */
  --font-size-base: 1rem;     /* 16px — minimum for body text in Persian */
  --font-size-md: 1.0625rem;  /* 17px — recommended body size for Persian */
  --font-size-lg: 1.125rem;   /* 18px */
  --font-size-xl: 1.25rem;    /* 20px */
  --font-size-2xl: 1.5rem;    /* 24px */
  --font-size-3xl: 1.875rem;  /* 30px */
}

/* Persian body text — slightly larger than Latin default */
body {
  font-size: 1.0625rem; /* 17px */
  line-height: 1.8;
}
```

## Mixing RTL and LTR Fonts

When a page has both Persian and English content:

```css
/* Base Persian font with Latin fallback */
body {
  font-family: 'Vazirmatn', 'Inter', system-ui, sans-serif;
  /* Browser will use Vazirmatn for Persian chars, Inter for Latin */
}

/* For code blocks — always LTR mono */
code, pre, .code {
  font-family: 'JetBrains Mono', 'Fira Code', 'Courier New', monospace;
  direction: ltr;
  text-align: left;
}

/* For prices, numbers that should look Latin */
.price, .number-display {
  font-family: 'Inter', 'Roboto', sans-serif;
  direction: ltr;
  unicode-bidi: isolate;
}
```
