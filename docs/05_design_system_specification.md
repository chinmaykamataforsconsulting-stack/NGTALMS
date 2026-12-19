# 05. Design System Specification ("NextGen Horizon")

## 1. Visual Theme Philosophy & Brand Identity

The **NGTA "NextGen Horizon"** design system is engineered specifically for NextGen Testing Academy. It embodies a **modern, bright, premium, trustworthy, and high-clarity** aesthetic tailored for high-achieving software testing and automation engineers.

### 1.1 Core Principles
- **Clarity over Clutter:** High data legibility, structured whitespace, and crisp typography to eliminate cognitive friction.
- **Bright & Premium Accentuation:** Grounded in a crisp white/slate canvas with vibrant, high-energy Indigo and Cyan accents.
- **Restraint in Motion & Effects:** Subtle micro-interactions (150ms-250ms ease-out) that reinforce user confidence without gratuitous blur or excessive 3D transforms.
- **Accessible & Contrast-Compliant:** Minimum 4.5:1 contrast ratio across all text and interactive UI elements (WCAG 2.1 AA certified).

---

## 2. Design Tokens

### 2.1 Color Palette

```
/* Primary Brand Tokens */
--color-primary-50:    #EEF2FF;
--color-primary-100:   #E0E7FF;
--color-primary-200:   #C7D2FE;
--color-primary-500:   #6366F1;
--color-primary-600:   #4F46E5; /* Main Primary */
--color-primary-700:   #4338CA;
--color-primary-900:   #312E81;

/* Secondary & Energy Tokens */
--color-accent-400:    #22D3EE;
--color-accent-500:    #06B6D4; /* Vibrant Cyan */
--color-accent-600:    #0891B2;

/* Semantic State Tokens */
--color-success-50:    #ECFDF5;
--color-success-500:   #10B981; /* Emerald */
--color-success-700:   #047857;

--color-warning-50:    #FFFBEB;
--color-warning-500:   #F59E0B; /* Amber */
--color-warning-700:   #B45309;

--color-danger-50:     #FEF2F2;
--color-danger-500:    #EF4444; /* Crimson */
--color-danger-700:    #B91C1C;

/* Neutral Surface & Typography Tokens */
--color-surface-bg:    #F8FAFC; /* Slate 50 - Ultra Crisp Canvas */
--color-surface-card:  #FFFFFF; /* Pure White Card Container */
--color-border-subtle: #E2E8F0; /* Slate 200 */
--color-border-hover:  #CBD5E1; /* Slate 300 */
--color-text-primary:  #0F172A; /* Slate 900 */
--color-text-secondary:#475569; /* Slate 600 */
--color-text-muted:    #94A3B8; /* Slate 400 */
```

### 2.2 Typography Scale
- **Headings & Display:** `Plus Jakarta Sans` or `Inter` (Font weights: 600 SemiBold, 700 Bold, 800 ExtraBold).
- **Body & Controls:** `Inter` (Font weights: 400 Regular, 500 Medium, 600 SemiBold).
- **Code & Test Assertions:** `JetBrains Mono` or `Fira Code` (Font weights: 400 Regular, 600 SemiBold).

| Token | Size | Line Height | Tracking | Usage |
|---|---|---|---|---|
| `text-display-2xl` | `48px (3rem)` | `1.15` | `-0.025em` | Hero Headings |
| `text-display-xl` | `36px (2.25rem)` | `1.2` | `-0.02em` | Section Titles |
| `text-heading-lg` | `28px (1.75rem)` | `1.25` | `-0.015em` | Page Titles, Card Group Titles |
| `text-heading-md` | `22px (1.375rem)`| `1.3` | `-0.01em` | Module Headers, Modal Titles |
| `text-heading-sm` | `18px (1.125rem)`| `1.4` | `0` | Card Titles, Subheaders |
| `text-body-lg` | `16px (1rem)` | `1.5` | `0` | Lead Paragraphs, Main Body |
| `text-body-md` | `14px (0.875rem)`| `1.5` | `0` | Standard Body, Table Cells, Form Labels |
| `text-body-sm` | `12px (0.75rem)` | `1.4` | `+0.01em` | Captions, Metadata, Badges, Micro-HUD |

### 2.3 Spacing, Radius & Shadows
- **Base Rhythm:** 4px baseline unit (`space-1: 4px`, `space-2: 8px`, `space-3: 12px`, `space-4: 16px`, `space-6: 24px`, `space-8: 32px`, `space-12: 48px`, `space-16: 64px`).
- **Border Radii:**
  - `rounded-sm`: `4px` (Tags, checkboxes, tooltips).
  - `rounded-md`: `8px` (Inputs, buttons, dropdowns, table cells).
  - `rounded-lg`: `12px` (Cards, alert banners, popovers).
  - `rounded-xl`: `16px` (Modals, course cards, media wrappers).
  - `rounded-2xl`: `24px` (Hero containers, large featured modules).
  - `rounded-full`: `9999px` (Pills, avatar rings, point badges).
- **Elevation & Shadows:**
  - `shadow-subtle`: `0 1px 2px 0 rgba(15, 23, 42, 0.05)` (Default card resting state).
  - `shadow-card-hover`: `0 8px 16px -2px rgba(15, 23, 42, 0.08), 0 4px 6px -2px rgba(15, 23, 42, 0.04)` (Interactive hover).
  - `shadow-flyout`: `0 12px 24px -4px rgba(15, 23, 42, 0.12)` (Dropdowns, modals, drawers).

---

## 3. Comprehensive Component Specifications

### 3.1 Button Variants & States
- **Primary:** Background `#4F46E5`, Text `#FFFFFF`, Hover `#4338CA`, Active `#3730A3`, Focus ring `2px solid #818CF8`.
- **Secondary / Accent:** Background `#06B6D4`, Text `#FFFFFF`, Hover `#0891B2`.
- **Outline / Neutral:** Background `#FFFFFF`, Border `1px solid #E2E8F0`, Text `#0F172A`, Hover `#F8FAFC`.
- **Ghost:** Transparent, Text `#475569`, Hover Background `#F1F5F9`.
- **Danger:** Background `#EF4444`, Text `#FFFFFF`, Hover `#DC2626`.
- **Interactive States:** Fully supports `Hover`, `Active`, `Focus-Visible`, `Disabled (opacity-50, cursor-not-allowed)`, and `Loading (integrated spinner with fixed width)`.

### 3.2 Form Controls & Inputs
- **Text / Password / Number Inputs:**
  - Resting: Border `1px solid #CBD5E1`, Background `#FFFFFF`, Radius `8px`, Padding `10px 14px`.
  - Focus: Border `1.5px solid #4F46E5`, Box Shadow `0 0 0 3px rgba(99, 102, 241, 0.15)`.
  - Error: Border `1.5px solid #EF4444`, Helper text in `#EF4444` with alert icon.
- **Selects & Comboboxes:** Searchable dropdown with keyboard arrow navigation, clear buttons, and multi-select pill chips.
- **File Upload Drag-and-Drop Zone:** Dashed border `2px dashed #CBD5E1`, animated upload icon, progress bar showing percentage, file size limits, and instant preview.

### 3.3 Cards & Domain Widgets
1. **Course Storefront Card:**
   - Image Banner (16:9 aspect ratio, high-res thumbnail with category badge overlay).
   - Star Rating (`⭐ 4.9 (420 reviews)`).
   - Course Title (Bold 2-line clamp).
   - Instructor Avatar & Name.
   - Key Metrics Strip: Total Duration (`24 Hours`), Total Lessons (`86 Lessons`), Difficulty (`Intermediate`).
   - Price Block: Current Price (`₹4,999`), Strikethrough Regular Price (`₹9,999`), Discount Tag (`50% OFF`).
   - Instant Action: "Enroll Now" or "View Curriculum" button.
2. **Personalized Learner Progress Card:**
   - Dynamic radial progress gauge or multi-color linear progress bar (`72% Complete`).
   - "Next Up: Lesson 14 - Page Factory & Stale Element Mitigation".
   - Direct "Resume Learning" button jump-linking to exact saved playback second.
3. **Instructor Card:**
   - High-res portrait with verification checkmark.
   - Title / Specialization (e.g., *Principal QA Architect & SDET Lead*).
   - Total Students (`15,400+`), Courses (`6`), Average Rating (`4.9/5`).
   - Social & LinkedIn links.
4. **Certificate Showcase Card:**
   - Certificate miniature preview with gold foil border accent.
   - Student Name, Course Title, Issue Date, Unique ID (`NGTA-CERT-2026-8841`).
   - Public QR verification code badge.
   - Actions: "Download PDF", "Add to LinkedIn Profile", "Copy Verification Link".
5. **Achievement & Badge Card:**
   - Hexagonal or shield icon badge (Bronze, Silver, Gold, Platinum tier).
   - Badge Name (e.g., *Selenium Framework Master*, *Bug Hunter 500*).
   - Earned timestamp and point bounty (`+250 XP`).

### 3.4 Feedback & Overlay Components
- **Toasts:** Floating toast container (Top-right), with auto-dismiss timers, swipe-to-dismiss, and color-coded statuses (Success, Error, Info, Warning).
- **Modals / Dialogs:** Backdrop overlay with subtle dark tint (`bg-slate-900/60 backdrop-blur-sm`), focus trap, Escape key dismiss, and confirmation action buttons.
- **Slide-Over Drawers:** Right-side or bottom-side sliding panels for mobile curriculum, filter bars, and quick assignment reviews.
- **Skeleton Loaders:** Shimmer animated skeleton placeholders matching exact layout geometries to eliminate cumulative layout shift (CLS).
- **Empty States:** Clean vector illustration, friendly title, descriptive guidance, and primary action button (e.g., *No courses enrolled yet - Browse Catalog*).
