# 07. Component Inventory & Design Library

## 1. Component Architecture Overview

Components in **NGTA LMS** are organized into a strict hierarchical taxonomy:
- **Layer 1: Foundations & Primitives (Atoms)** - Core design tokens, raw HTML wrappers, accessible UI primitives.
- **Layer 2: Compound UI Components (Molecules)** - Form fields, search bars, stat badges, modal shells, toast units.
- **Layer 3: Complex Widgets & Layout Shells (Organisms)** - Course cards, video player, curriculum tree, data tables, analytics charts.
- **Layer 4: Domain & Workflow Features (Templates)** - Checkout stepper, quiz taker, automation workflow canvas, certificate verifier.

```mermaid
graph TD
    Primitives[Layer 1: Primitives & Tokens] --> Compound[Layer 2: Compound Controls]
    Compound --> Organisms[Layer 3: Complex Widgets & Shells]
    Organisms --> DomainFeatures[Layer 4: Domain & Page Workflows]
```

---

## 2. Comprehensive Component Catalog

### 2.1 Layer 1 & 2: Primitives & Compound UI Controls

| Component Name | Description & Variants | Key Props / Interfaces | Accessibility & States |
|---|---|---|---|
| `Button` | Standard interactive button (`primary`, `secondary`, `outline`, `ghost`, `danger`) | `variant`, `size (sm, md, lg)`, `isLoading`, `leftIcon`, `rightIcon`, `disabled` | Full focus-visible ring, aria-busy during loading, disabled contrast compliance |
| `Input` | Text input field with label, helper, and validation error | `label`, `error`, `helperText`, `leftElement`, `rightElement`, `type`, `placeholder` | `aria-invalid`, `aria-describedby`, accessible error summary |
| `Select` / `Combobox` | Single/multi select with search, filtering, and pill tags | `options: Array<{label, value}>`, `value`, `onChange`, `isMulti`, `isSearchable` | Full keyboard navigation (`ArrowUp/Down`, `Enter`, `Escape`), `aria-expanded` |
| `Checkbox` / `RadioGroup`| Form selection inputs with custom branded styling | `checked`, `onChange`, `label`, `description`, `disabled`, `orientation` | Native input hidden with accessible label linking, focus-within |
| `Switch` | Accessible binary toggle switch | `checked`, `onChange`, `label`, `disabled` | `role="switch"`, `aria-checked` |
| `Badge` | Status, category, and metadata pill tag (`success`, `warning`, `danger`, `indigo`, `cyan`, `neutral`) | `variant`, `size`, `dotIndicator: boolean`, `label` | High contrast ratio text, screen-reader status text |
| `Modal` / `Dialog` | Accessible backdrop modal window | `isOpen`, `onClose`, `title`, `description`, `size (sm, md, lg, xl, full)`, `children` | Focus trap via `focus-trap`, `aria-modal="true"`, Escape key dismiss |
| `Drawer` / `SlideOver` | Side/bottom sliding drawer panel | `isOpen`, `onClose`, `position (left, right, bottom)`, `title`, `children` | Swipe gesture support on mobile, backdrop blur, focus management |
| `Toast` / `Toaster` | Floating notification toast notifications | `type (success, error, warning, info)`, `title`, `message`, `duration`, `action` | `role="status"` / `role="alert"`, auto-dismiss with pause on hover |
| `Progress` | Linear and circular progress indicators | `value (0-100)`, `max`, `showLabel`, `size`, `variant (indigo, emerald, amber)` | `role="progressbar"`, `aria-valuenow`, `aria-valuemax` |
| `Tabs` | Accessible tabbed navigation bar | `tabs: Array<{id, label, count, icon}>`, `activeTab`, `onChange` | `role="tablist"`, `role="tab"`, arrow key navigation |
| `DropdownMenu` | Context and action popover menus | `trigger`, `items: Array<{label, icon, onClick, danger, separator}>` | `role="menu"`, `role="menuitem"`, keyboard navigation |
| `DataTable` | High-density sortable, filterable, paginated data grid | `columns: ColumnDef[]`, `data: any[]`, `isSelectable`, `onRowClick`, `isLoading`, `pagination` | Sticky headers, keyboard row selection, responsive horizontal scroll |
| `Skeleton` | Content loading placeholder with shimmer animation | `variant (text, rectangular, circular)`, `width`, `height`, `count` | `aria-hidden="true"`, fluid SVG shimmer |
| `EmptyState` | Empty state placeholder with graphic and action CTA | `icon`, `title`, `description`, `actionLabel`, `onAction` | High legibility graphic and clear single CTA |

---

### 2.2 Layer 3 & 4: Domain-Specific Organisms & Workflows

#### 2.2.1 Commerce & Storefront Components
- `CourseCard`: Storefront card featuring thumbnail, badge, rating, instructor info, duration, price comparison, and "Enroll Now" CTA.
- `PricingTierCard`: Membership card showing tier name (`FREE`, `BASIC`, `PRO`, `PREMIUM`), pricing interval, bulleted perks, and subscription action.
- `CheckoutSummary`: Order summary container with subtotal, tax calculation, coupon code input with real-time redemption feedback, and payment security badges.
- `CouponInput`: Interactive coupon box with instant validation state and animated discount pill.

#### 2.2.2 Learning & Classroom Components
- `VideoPlayer`: Custom video playback container supporting HLS streaming, timestamp resumption, playback speed (0.75x - 2x), theater mode, picture-in-picture, and auto-completion event emission.
- `CurriculumSidebar`: Multi-level collapsible tree view of Modules $\rightarrow$ Chapters $\rightarrow$ Lessons with progress indicators, drip lock badges, and active lesson tracking.
- `LessonNotesEditor`: Rich markdown notes scratchpad saving notes tied directly to the current lesson timestamp.
- `ResourceDownloadList`: Attachment list displaying file types (PDF, ZIP, Java, TS), file size, and download triggers.

#### 2.2.3 Assessment & Grading Components
- `QuizTaker`: Interactive assessment engine with question countdown timer, question palette grid, single/multiple choice selectors, review flagging, and instant score overview.
- `AssignmentSubmitter`: File drop-zone with file size validation, submission notes, submission history log, and status badge.
- `InstructorGradingDrawer`: Grading workbench with side-by-side submitted file previewer, score slider (0-100), feedback rich text editor, and Approve/Reject/Request Revision buttons.

#### 2.2.4 Live Events & Consultations
- `LiveSessionCard`: Upcoming class card showing start time countdown, speaker avatar, seat availability, and "Join Live" button.
- `ConsultationBookingCalendar`: Date-picker with interactive time slot chips, timezone selector, and booking confirmation flow.
- `LiveAttendanceRoster`: Real-time participant counter and attendance verification logger.

#### 2.2.5 Community & Messaging Components
- `CommunityPostCard`: Discussion card with author avatar, badge, timestamp, post content, code blocks, attached images, upvote button, and comment thread counter.
- `CommentThread`: Nested comment component with reply indentation, instructor badge highlight, and moderation flag action.
- `ChatWindow`: Direct messaging interface with real-time message stream, typing indicators, timestamp grouping, and file upload button.

#### 2.2.6 Gamification & Credentials
- `StreakFlameHUD`: Top-bar streak indicator with animated flame and weekly streak days dot checklist.
- `PointsBadge`: Gem/Trophy point counter displaying current XP and tier rank.
- `LeaderboardPodium`: Top 3 rank showcase with gold/silver/bronze avatars, point totals, and animated rank cards.
- `ChallengeTracker`: Daily task checklist with completion checkboxes, milestone progress bar, and badge reward card.
- `CertificateCard`: Interactive certificate card with gold seal border, download PDF button, LinkedIn share button, and public verification QR code modal.
- `PublicCertificateView`: High-resolution verified credential renderer with issuer signature, recipient details, and verification badge.

#### 2.2.7 Administration & Automation Components
- `MetricCard`: KPI stat widget with current value, trend indicator (`+14.2% vs last month`), and mini sparkline area chart.
- `WorkflowCanvas`: Visual trigger-condition-action pipeline builder for event automations.
- `AuditLogTable`: Security audit stream displaying actor, event type, entity ID, IP address, user agent, and metadata payload inspector.
