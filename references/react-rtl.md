# React RTL — Deep Dive

## i18n with react-i18next (RTL-aware)

```jsx
// i18n.js
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

i18n.use(initReactI18next).init({
  resources: {
    fa: { translation: require('./locales/fa.json') },
    ar: { translation: require('./locales/ar.json') },
    en: { translation: require('./locales/en.json') },
  },
  lng: 'fa',
  fallbackLng: 'en',
});

// RTL languages list
export const RTL_LANGUAGES = ['fa', 'ar', 'he', 'ur', 'ku'];
export const isRTL = (lang) => RTL_LANGUAGES.includes(lang);
```

## useDirection hook

```jsx
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { isRTL } from './i18n';

export const useDirection = () => {
  const { i18n } = useTranslation();
  const dir = isRTL(i18n.language) ? 'rtl' : 'ltr';
  
  useEffect(() => {
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', i18n.language);
  }, [dir, i18n.language]);
  
  return dir;
};
```

## RTL-safe Icon Button

```jsx
const IconButton = ({ icon: Icon, label, onClick, iconPosition = 'start' }) => {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        // NO margin-left or margin-right here!
        flexDirection: iconPosition === 'start' ? 'row' : 'row-reverse',
      }}
    >
      <Icon />
      <span>{label}</span>
    </button>
  );
};
// In RTL, 'row' means icon is on the RIGHT side — which is correct for "start"
```

## RTL-aware Drawer/Modal

```jsx
const Drawer = ({ isOpen, side = 'start', children }) => {
  // 'start' = right in RTL, left in LTR
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        bottom: 0,
        [side === 'start' ? 'inset-inline-start' : 'inset-inline-end']: 0,
        width: 280,
        transform: isOpen ? 'translateX(0)' : 
          `translateX(${side === 'start' ? '100%' : '-100%'})`,
        // ⚠️ translateX still uses physical direction
        // For true logical, use a CSS class approach instead:
      }}
    >
      {children}
    </div>
  );
};

// Better with CSS classes:
// .drawer-start { inset-inline-start: 0; transform: translateX(100%); }
// [dir="rtl"] .drawer-start { transform: translateX(-100%); }
// .drawer-start.open { transform: translateX(0); }
```

## Date Picker in RTL

```jsx
// Use date-fns-jalali for Persian calendar
import { format } from 'date-fns-jalali';
import faIR from 'date-fns-jalali/locale/fa-IR';

const formatPersianDate = (date) => 
  format(date, 'dd MMMM yyyy', { locale: faIR });
// Output: "۱۵ خرداد ۱۴۰۳"
```

## Table in RTL

```jsx
// Tables automatically flip columns in RTL
// First column appears on RIGHT
const DataTable = ({ columns, rows }) => (
  <table dir="rtl">
    <thead>
      <tr>
        {columns.map(col => (
          <th key={col.key} style={{ textAlign: 'start' }}>
            {col.label}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((row, i) => (
        <tr key={i}>
          {columns.map(col => (
            <td 
              key={col.key} 
              style={{ 
                textAlign: col.numeric ? 'center' : 'start',
                direction: col.ltr ? 'ltr' : 'inherit' 
              }}
            >
              {row[col.key]}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);
```

## Breadcrumb in RTL

```jsx
const Breadcrumb = ({ items }) => (
  <nav aria-label="breadcrumb" dir="rtl">
    <ol style={{ display: 'flex', flexDirection: 'row', gap: '0.5rem', listStyle: 'none' }}>
      {items.map((item, index) => (
        <li key={item.href} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <a href={item.href}>{item.label}</a>
          {index < items.length - 1 && (
            // Separator: / or › — NO need to flip these, they're symmetric or handled by font
            <span aria-hidden="true">›</span>
            // ⚠️ If using an arrow icon, flip it: transform: scaleX(-1) in RTL
          )}
        </li>
      ))}
    </ol>
  </nav>
);
```
