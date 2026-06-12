# Responsive RTL Patterns — Deep Dive

## Real-world component patterns that adapt across all screen sizes

---

## Dashboard Layout (Admin Panel)

The most common RTL project: admin dashboard with sidebar.

```html
<html dir="rtl" lang="fa">
<body>
  <div class="app-shell">
    <aside class="sidebar">
      <nav>...</nav>
    </aside>
    <div class="main-area">
      <header class="topbar">...</header>
      <main class="content">...</main>
    </div>
  </div>
</body>
```

```css
/* Mobile: sidebar is off-canvas drawer */
.app-shell {
  display: grid;
  grid-template-columns: 1fr;
  min-block-size: 100dvh;  /* dvh accounts for mobile browser chrome */
}

.sidebar {
  position: fixed;
  inset-block: 0;
  inset-inline-end: -280px;  /* off-screen to left in RTL */
  width: 280px;
  background: var(--color-surface);
  z-index: 200;
  overflow-y: auto;
  transition: inset-inline-end 0.25s ease;
}

.sidebar.open {
  inset-inline-end: 0;
}

.main-area {
  grid-column: 1;
  display: flex;
  flex-direction: column;
}

/* Tablet: mini sidebar (icons only) */
@media (min-width: 768px) {
  .app-shell {
    grid-template-columns: 64px 1fr;
  }

  .sidebar {
    position: static;
    width: 64px;
    inset-inline-end: auto;
    overflow: hidden;
  }

  .sidebar .label { display: none; }  /* hide text, show icons only */
}

/* Desktop: full sidebar */
@media (min-width: 1024px) {
  .app-shell {
    grid-template-columns: 240px 1fr;
  }

  .sidebar {
    width: 240px;
  }

  .sidebar .label { display: block; }
}
```

---

## Card Grid — Auto-responsive

```css
/* Adapts from 1 → 2 → 3 → 4 columns with NO media queries */
.card-grid {
  display: grid;
  gap: var(--space-md);
  grid-template-columns: repeat(
    auto-fill,
    minmax(min(100%, 280px), 1fr)
  );
}
/* 
  320px screen:  1 column  (280px fits once)
  640px screen:  2 columns (280px fits twice)
  960px screen:  3 columns
  1280px screen: 4 columns
*/
```

---

## Form Layout — Responsive Fields

```html
<form dir="rtl">
  <div class="form-grid">
    <div class="field">
      <label>نام</label>
      <input type="text" placeholder="نام خود را وارد کنید">
    </div>
    <div class="field">
      <label>نام خانوادگی</label>
      <input type="text" placeholder="نام خانوادگی">
    </div>
    <div class="field field--full">
      <label>ایمیل</label>
      <input type="email" dir="ltr" placeholder="email@example.com">
    </div>
  </div>
</form>
```

```css
.form-grid {
  display: grid;
  gap: var(--space-md);
  grid-template-columns: 1fr;  /* mobile: single column */
}

@media (min-width: 640px) {
  .form-grid {
    grid-template-columns: repeat(2, 1fr);  /* tablet+: two columns */
  }
}

/* Full-width field spans both columns */
.field--full {
  grid-column: 1 / -1;
}

/* Labels align to start (right in RTL) */
label {
  display: block;
  text-align: start;
  margin-block-end: 0.25rem;
  font-size: var(--text-sm);
  font-weight: 500;
}

input, select, textarea {
  width: 100%;
  padding-block: 0.625rem;
  padding-inline: 0.875rem;
  font-size: 1rem;  /* ≥16px — prevents iOS zoom */
  border: 1px solid var(--color-border);
  border-radius: 0.375rem;
  direction: rtl;
}

input[type="email"],
input[type="tel"],
input[type="url"],
input[type="number"] {
  direction: ltr;
  text-align: left;
}
```

---

## Modal / Dialog — Responsive

```css
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: flex-end;   /* mobile: sheet from bottom */
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: var(--color-surface);
  width: 100%;
  max-block-size: 90dvh;
  overflow-y: auto;
  border-radius: 1rem 1rem 0 0;   /* top corners only on mobile */
  padding: var(--space-lg);
  direction: rtl;
}

/* Tablet+: centered dialog */
@media (min-width: 640px) {
  .modal-overlay {
    align-items: center;
  }

  .modal {
    width: min(560px, 95vw);
    max-block-size: 85vh;
    border-radius: 0.75rem;
  }
}
```

---

## Navigation Patterns

### Bottom nav (mobile) → Top nav (desktop)

```html
<nav class="nav-bottom" dir="rtl">
  <a href="/" class="nav-item">
    <span class="icon">🏠</span>
    <span class="label">خانه</span>
  </a>
  <a href="/search" class="nav-item">
    <span class="icon">🔍</span>
    <span class="label">جستجو</span>
  </a>
  <a href="/profile" class="nav-item">
    <span class="icon">👤</span>
    <span class="label">پروفایل</span>
  </a>
</nav>
```

```css
/* Mobile: fixed bottom navigation */
.nav-bottom {
  position: fixed;
  inset-block-end: 0;
  inset-inline: 0;
  display: flex;
  justify-content: space-around;
  background: var(--color-surface);
  border-block-start: 1px solid var(--color-border);
  padding-block: 0.5rem;
  padding-block-end: max(0.5rem, env(safe-area-inset-bottom)); /* iPhone notch */
  z-index: 100;
}

.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  min-inline-size: 44px;
  min-block-size: 44px;
  font-size: var(--text-sm);
}

/* Desktop: top horizontal nav (handled by header component) */
@media (min-width: 768px) {
  .nav-bottom {
    display: none;  /* ✅ OK — this is a navigation control, not content */
  }
}
```

---

## Image Handling — Responsive

```css
/* Hero image — full width on mobile, constrained on desktop */
.hero-img {
  width: 100%;
  aspect-ratio: 16/9;  /* maintains ratio without JS */
  object-fit: cover;
  object-position: center;
}

@media (min-width: 1024px) {
  .hero-img {
    aspect-ratio: 21/9;  /* wider crop on desktop */
  }
}

/* Avatar — fixed on all sizes */
.avatar {
  width: clamp(2rem, 8vw, 3.5rem);
  aspect-ratio: 1;
  border-radius: 50%;
  object-fit: cover;
}
```

---

## RTL Pagination

```html
<nav class="pagination" dir="rtl" aria-label="صفحه‌بندی">
  <!-- In RTL: next page = arrow pointing LEFT (toward start) -->
  <button class="prev" aria-label="صفحه قبلی">
    <svg class="icon-directional">→</svg>  <!-- flip in RTL → points right = "next in RTL" -->
  </button>

  <button class="page active">۱</button>
  <button class="page">۲</button>
  <button class="page">۳</button>

  <button class="next" aria-label="صفحه بعدی">
    <svg class="icon-directional">←</svg>
  </button>
</nav>
```

```css
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  flex-wrap: wrap;  /* wraps on small screens */
}

.page {
  min-inline-size: 44px;
  min-block-size: 44px;
}

/* Flip arrows in RTL — they point opposite direction visually */
[dir="rtl"] .icon-directional {
  transform: scaleX(-1);
}
```

---

## Safe Area Insets (iPhone notch, Android cutout)

```css
/* For fixed/sticky elements near edges */
.header {
  padding-block-start: max(var(--space-md), env(safe-area-inset-top));
}

.bottom-bar {
  padding-block-end: max(var(--space-sm), env(safe-area-inset-bottom));
}

.sidebar {
  padding-inline-start: max(var(--space-md), env(safe-area-inset-right));
  /* In RTL sidebar is on right, so use safe-area-inset-right */
}
```
