# Wastoo — Senior Engineering & UI/UX Audit Report

*Read-only audit performed on existing application. No files were modified, no dependencies installed, no database changes made.*

---

## 1. Current Architecture Assessment

### 1.1 Project Structure

| Layer | Technology | Notes |
|-------|-----------|-------|
| **Mobile** | React Native 0.81.5, Expo SDK 54, Expo Router, TypeScript, NativeWind 4, MapLibre React Native, Zustand-like custom state mgmt, Reanimated, Lucide React Native | Expo Router v3 with `(tabs)` group routes for both citizen and collector |
| **Backend** | NestJS, PostgreSQL, Prisma ORM | Prisma schema defines User, Post, Request, Pickup, CollectionCenter, WasteImage, KycDocument, Notification, DeviceToken, Badge, UserBadge models |
| **Web** | Next.js (app router) | Admin, auth, profile pages |

### 1.2 Navigation Structure

**Citizen flow** (via `src/app/citizen/(tabs)/`):
- `/citizen` → Home feed
- `/citizen/create-post` → Post creation
- `/citizen/${postId}` → Post detail
- `/citizen/my-posts` → User's posts with filtering/search
- `/citizen/requests` → Incoming/outgoing requests
- `/citizen/profile` → User profile

**Collector flow** (via `src/app/collector/(tabs)/`):
- `/collector/map` → Map-first home (redirects from `/collector`)
- `/collector/${postId}` → Post detail
- `/collector/request/${requestId}` → Request detail
- `/collector/pickup/${pickupId}` → Pickup detail
- `/collector/pickup/confirm` → Collection confirmation
- `/collector/requests` → User's requests
- `/collector/profile` → Collector profile

### 1.3 Auth & Session Management

- **AuthProvider** (`src/context/AuthProvider.tsx` — not directly accessible but imported widely) manages auth state: `INITIALIZING` → `UNAUTHENTICATED` → `AUTHENTICATED_COMPLETE`/`AUTHENTICATED_INCOMPLETE`
- **Session generation**: Custom session generation pattern with `wastooAuthSessionGeneration` to detect stale requests
- **Token refresh**: API response interceptor catches 401, uses refresh token from SecureStore, calls `/auth/refresh` endpoint
- **Google OAuth**: Flow through `/auth` → callback → session restoration
- **Role-based routing**: `getAuthRoute()` in `auth-profile.ts` maps role to route; collectors go to `/collector/map`, others to their namespace

### 1.4 API Services (mobile\services\)

| Service | Key Endpoints |
|---------|--------------|
| `post.service.ts` | `GET /post`, `GET /post/myPosts`, `GET /post/${id}`, `POST /post`, `PATCH /post/${id}`, `DELETE /post/${id}`, `POST /cloudinary/upload`, `DELETE /cloudinary/${id}` |
| `request.service.ts` | `POST /request`, `GET /request/my-requests`, `GET /request/post/${id}`, `PATCH /request/${id}/status`, `DELETE /request/${id}` |
| `map.service.ts` | `GET /map/posts?lat=&lng=&radius=&category=`, `GET /map/centers?lat=&lng=&radius=&category=`, `GET /map/pickups?lat=&lng=&radius=&category=` |
| `pickup.service.ts` | CRUD for pickups, `cancelPickup(id)`, `startTransit(id)`, `reportCollection(id, weight)` |
| `gamification.service.ts` | `GET /badges`, user badge tracking |
| `routing.service.ts` | `GET /route?origin=dest=` (route calculation) |

### 1.5 Database Schema (Prisma)

Key models and relations:
- **User** ↔️ N:M Posts, Requests, Pickups (as collector/owner), KycDocuments, Notifications, Badges
- **Post** ↔️ User (author), Images (WasteImage), Requests, Pickups
- **Request** ↔️ User (collector), Post, Pickup (optional)
- **Pickup** ↔️ User (collector, owner), Request (optional), Post
- **CollectionCenter** ↔️ User (owner), accepts WasteCategories
- **Badge** ↔️ UserBadges (join)

### 1.6 Key Observations

- **Session management is complex**: The `wastooAuthSessionGeneration` pattern is intricate and could introduce bugs if not handled carefully
- **Role routing is well-defined**: Collectors always land on map, citizens on home
- **Map service is the central data hub** for collector view (posts + centers)
- **Pickup service fetches all pickups then filters by owner** — could be optimized with user-scoped endpoints
- **Image upload goes through Cloudinary** with form-data
- **No pagination** on `getAllPickups` — fetches everything and filters client-side

---

## 2. Current Citizen UI Assessment

### 2.1 Home Feed (`src/app/citizen/(tabs)/index.tsx`)

**Current state:**
- Greeting + name + "Manage your waste listings"
- Summary cards: Open, In Progress, Completed + pending requests badge
- Primary action: "List Your Waste" button
- Recent posts grid (3 cards with image, title, status, availability)

**Strengths:**
- Clean layout with summary statistics
- Status badges with color coding
- Quick create CTA

**Weaknesses:**
- Recent posts only shows 3 items; no infinite scroll/load more
- Status logic duplicated between `index.tsx` and `my-posts.tsx`
- No pull-to-refresh indicator visual feedback beyond the spinner
- Empty state is generic; no "get started" guidance

**Post card design:**
- Image (60×60) + title + status chip + availability
- Status chips use custom background colors from tokens
- Availability shows `available / total unit`
- On tap: navigates to `/citizen/${postId}`

### 2.2 Create Post Flow (`src/app/citizen/create-post.tsx`)

**Current state:**
- 5-step flow: Visuals → Title/Description → Material Type → Weight/Listing Type → Location → Publish
- Camera/gallery image picker
- Category pills (PLASTIC, ORGANIC, GLASS, METAL, PAPER)
- Weight slider (0.5–10 kg)
- Giveaway vs Sell toggle
- Map-based location picker (`PickupLocationMap`)
- Publish button at bottom

**Strengths:**
- Clear step-by-step progression
- Image preview before publish
- Category selection with visual icons
- Weight selection with slider
- Location selection map integration

**Weaknesses:**
- Long form; no progress indicator
- Location picker is separate from form (backend location state + selected location state separated)
- No draft saving
- Price input only appears after "Sell for Cash" toggle
- Category pills are small (60×60) — hard to tap precisely
- No character counter for description

### 2.3 My Posts (`src/app/citizen/(tabs)/my-posts.tsx`)

**Current state:**
- Search bar + filter chips (Open, In Progress, Completed)
- FlatList of post cards with status badges
- Pending request badges on cards
- Empty state: "No posts yet" → CTA to list waste

**Strengths:**
- Search and filtering work well
- Pending request indicators
- Consistent card design

**Weaknesses:**
- Filter chips duplicate status logic from home feed
- No "open requests for review" quick access from card
- Skeleton loading shows 3 cards then switches to actual data — jarring
- No export/share functionality

### 2.4 Requests (`src/app/citizen/(tabs)/requests.tsx`)

**Current state:**
- Segmented control: "Incoming" (PENDING requests) vs "Pickups" (user's pickups)
- Incoming shows requests awaiting acceptance/rejection
- Pickups shows user's active/assigned/in-transit/completed/cancelled pickups
- Accept/Reject confirm sheets
- View pickup details navigation

**Strengths:**
- Dual segment view covers both request types
- Clear status differentiation
- Confirm sheets for critical actions

**Weaknesses:**
- "Incoming" only shows PENDING requests — should also show ACCEPTED with view detail
- Loads all posts then requests — N+1 problem
- No bulk actions
- Rejected/Withdrawn states not clearly distinguished in UI

### 2.5 Profile (`src/app/citizen/(tabs)/profile.tsx`)

**Current state:**
- Header with badge + notification bell
- User info card with name, email, role badge
- Stats: 12 posts, 8 pickups, 45 kg recycled
- Menu: Edit Profile, Notifications, Addresses, Help, About
- Logout button
- App version display

**Strengths:**
- Clean info hierarchy
- Stats provide quick overview
- Logout is prominent

**Weaknesses:**
- Menu items are stubs (`onPress: () => {}`)
- No logout confirmation
- Stats are hardcoded (12, 8, 45) — should come from API
- No connection stats or badge summary

---

## 3. Current Collector UI Assessment

### 3.1 Map-First Home (`src/app/collector/(tabs)/map.tsx`)

**Current state:**
- MapLibre map with user location
- Posts as `CircularPin` markers colored by category
- Recycling centers as circular pins with recycle icon
- Radius slider (default 10 km)
- Search bar with clear functionality
- Category filter chips
- Bottom sheet: `PostPreviewCard` / `CenterPreviewCard` on pin press
- Route calculation + `RouteSummary` bottom sheet
- Recenter button

**Strengths:**
- True map-first experience — core value proposition
- Category-colored pins for quick visual scanning
- Radius selection for area filtering
- Distance shown on preview cards
- Route overlay with emerald line + blue origin / white destination markers
- "Open in Maps" fallback for navigation

**Weaknesses:**
- Initial map center is hardcoded to ALGERIA (`ALGERIA_OVERVIEW`) — wrong default location
- No "near me" status when location loading
- Category filter only applies to posts, not centers
- No saved locations or favorites
- Map style loading error banner mentions MapTiler API key — single point of failure
- No saved route history
- Radius slider label only shows "10 km" — no current value indication

### 3.2 Post Detail (`src/app/collector/post/[id].tsx`)

**Current state:**
- Header with back + bell
- Post image (200×200 with border radius)
- Meta: category + quantity available/total
- Description text
- Request form: quantity input + optional message
- Existing request status display
- Withdraw request capability
- ConfirmSheet for withdrawal

**Strengths:**
- Clear visual hierarchy (image → info → form)
- Quantity availability derivation from post data
- Request status tracking (pending, accepted, rejected, withdrawn)
- Withdraw request with confirmation

**Weaknesses:**
- Form only appears for PENDING requests — no actions for other statuses
- Quantity input could exceed available — validation exists but UX could be better
- No preview of what requesting actually does
- "Send Request" button is primary action but is at bottom of long scroll
- No "collector already requested" indicator when user re-visits

### 3.3 Request Detail (`src/app/collector/request/[id].tsx`)

**Current state:**
- Status badge with color/icon + formatted status
- Submitted date
- Post image + details (title, category, quantity requested)
- Pickup info section (if accepted)
- Actions: withdraw request (for PENDING)

**Strengths:**
- Complete request lifecycle tracking
- Pickup details when accepted
- Clear status progression

**Weaknesses:**
- Image URL hardcoded to Unsplash fallback if none
- No delete/revoke action for user's own requests
- Status styles duplicated from request.service.ts

### 3.4 Pickup Detail (`src/app/collector/pickup/[id].tsx`)

**Current state:**
- Timeline progress bar with 5 steps: Requested → Assigned → In Transit → Awaiting Verification → Completed
- Post waste details (image, title, category, quantity, address)
- Agreed quantity from request
- Schedule (date + time window)
- Citizen contact (phone + access notes)
- Status-specific actions:
  - ASSIGNED: "Start Pickup"
  - IN_TRANSIT: "Report Quantity" → goes to confirm screen
  - COLLECTED_PENDING_VERIFICATION: waiting state
  - COMPLETED: "View Receipt"
  - PENDING/REQUESTED: disabled text
  - CANCELED: disabled text
- Cancel pickup confirmation

**Strengths:**
- Visual timeline gives clear progress picture
- All critical info in one screen (schedule, contact, quantity)
- Status-appropriate actions
- Cancel with confirmation

**Weaknesses:**
- `useEffect` fetches ALL pickups then filters — inefficient
- "Report Quantity" only available from IN_TRANSIT status
- Cancel action appears for multiple statuses — could be confusing
- No way to edit collected weight after reporting
- Access notes displayed but not actionable

### 3.5 Collector Requests (`src/app/collector/(tabs)/requests.tsx`)

**Current state:**
- Filter tabs: ALL, PENDING, ACCEPTED, REJECTED, WITHDRAWN
- FlatList of request cards with status headers
- Each card shows post title, collector name, quantity, category
- PENDING: Withdraw button
- ACCEPTED: "View Pickup" navigation
- Withdraw confirm sheet

**Strengths:**
- Status filtering works well
- Clear card design consistent with app
- View pickup integration

**Weaknesses:**
- No indication of how many have pickups attached
- Filter persistency could be improved (resets on refresh)
- No search within requests

### 3.6 Collector Profile (`src/app/collector/(tabs)/profile.tsx`)

**Current state:**
- Avatar + name + "Collector" role badge
- Contact: phone + email
- Account Settings: Change PIN/Password, Terms & Privacy, Help & Support
- Logout button
- Version display

**Strengths:**
- Role badge clearly indicates collector status
- Contact info displayed
- Logout is prominent

**Weaknesses:**
- KYC status not displayed (important for collectors)
- No statistics (pickups completed, earnings, etc.)
- Settings are stubs

---

## 4. Reference Repository Comparison

### 4.1 Bluesky Social App
- **License**: MIT
- **Key patterns**: Infinite scroll timeline, post composition with media preview, discoverable navigation, bottom sheet modals, advanced text editing
- **Useful for**: Post creation flow, timeline composition, notification design
- **Source**: `github.com/bluesky-social/social-app`

### 4.2 OwnFleet
- **License**: Not clearly specified in README
- **Key patterns**: Map-centric fleet management, driver tracking, job dispatch, status progression visualization
- **Useful for**: Pickup status timeline, route overlays, collector map experience
- **Source**: `github.com/Volodymyr4K/ownfleet`

### 4.3 Mapilio
- **License**: Not clearly specified
- **Key patterns**: Map-based discovery, location filtering, place cards, radius selection
- **Useful for**: Map radius selection, post discovery, category filtering
- **Source**: `github.com/mapilio/mobile-apps`

### 4.4 MapLibre React Native
- **License**: Apache-2.0
- **Key features**: Map tiles, user location, markers, GeoJSON sources/layers, routing, camera controls
- **Used for**: All map functionality in Wastoo
- **Source**: `github.com/maplibre/maplibre-react-native`

### 4.5 React Native Paper
- **License**: MIT
- **Key components**: <Box>, <View>, <Text>, <Button>, <Input>, <Card>, <Modal>, <Avatar>, <FAB>
- **Useful for**: UI component baseline, accessible touch targets, consistent theming
- **Source**: `github.com/callstack/react-native-paper`

**Cross-repo insights**:
- **Bluesky**: Post composition with media preview is closest to Wastoo's create-post flow
- **OwnFleet**: Timeline/status progression closest to Wastoo's pickup workflow
- **React Native Paper**: Could provide a more consistent base component set instead of mixing NativeWind primitives

---

## 5. Design System Evaluation

### 5.1 Color Palette

| Token | Value | Usage | Brand Match |
|-------|-------|-------|-------------|
| `emerald[500]` | `#087F5B` | Primary action, FAB, buttons | ✅ Exact match (primary green) |
| `emerald[600]` | `#077150` | Secondary text, disabled states | ✅ |
| `mint[500]` | `#42D6B0` | Accent, statistics | ✅ Exact match (mint) |
| `forest[500]` | `#172B2A` | Section titles, forest category | ✅ Exact match (dark green) |
| `gold[500]` | `#FFC107` | Rewards, earnings | ✅ |
| `error[500]` | `#E74C3C` | Error states | ✅ |
| `canvas.primary` | `#FFFFFF` | Backgrounds | ✅ |
| `canvas.secondary` | `#F6FAF7` | Screens | ✅ (very light mint) |

**Issues:**
- Typography fonts are `PlusJakartaSans` but brand specifies `Poppins` — inconsistency
- Some tokens use hardcoded hex instead of theme references (e.g., `#F5F3FF`, `#F4F4F4`)
- Status colors duplicated across files (REQUEST_STATUS_STYLES, PICKUP_STATUS_STYLES, STATUS_STYLES)

### 5.2 Typography

| Token | Size | Font Family |
|-------|------|-------------|
| `xs` | 10 | PlusJakartaSans_400Regular |
| `sm` | 12 | PlusJakartaSans_500Medium |
| `base` | 14 | PlusJakartaSans_400Regular |
| `md` | 15 | PlusJakartaSans_500Medium |
| `lg` | 16 | PlusJakartaSans_600SemiBold |
| `xl` | 18 | PlusJakartaSans_600SemiBold |
| `2xl` | 20 | PlusJakartaSans_700Bold |
| `3xl` | 24 | PlusJakartaSans_700Bold |

**Issues:**
- Font family is `PlusJakartaSans` but brand identity says `Poppins` — this is a significant discrepancy
- Line heights are hardcoded in some places rather than using typography token

### 5.3 Spacing

- 4px base unit system (`spacing.xs: 6`, `sm: 10`, `md: 14`, `lg: 16`, `xl: 24`)
- Consistent across most components
- Some components use non-token values (e.g., `paddingHorizontal: 8` directly)

### 5.4 Border Radii

| Token | Value | Usage |
|-------|-------|-------|
| `xs` | 6 | |
| `sm` | 10 | |
| `md` | 14 | Input borders |
| `lg` | 16 | Cards, sections |
| `xl` | 20 | Main card radius |
| `'2xl'` | 24 | Post preview cards |
| `full` | 9999 | Avatars, chips |

**Good**: Consistent use of theme.radius throughout

### 5.5 Shadows

- `sm`: subtle card shadow
- `md`: default card shadow
- `lg`: floating elements (FAB, modals)
- `xl`: bottom sheets, important CTAs

**Good**: Progressive shadow strengths match material design principles

### 5.6 Components

| Component | Status | Notes |
|-----------|--------|-------|
| **Buttons** | Partial | Primary (emerald), secondary, danger (error), gold reward — but variants inconsistent |
| **Cards** | Good | Elevated, default, with shadow, border — consistent |
| **Navigation** | Tab bar custom | Well-designed tab bar with FAB + pending badges |
| **Bottom sheets** | Good | ConfirmSheet, RouteSummary, PostPreviewCard patterns established |
| **Loading states** | Good | LoadingScreen, skeleton loaders, activity indicators |
| **Empty states** | Fair | Generic feather icons, could be more illustrative |
| **Error states** | Fair | Banners with retry, but messages vary |
| **Search bar** | Good | Consistent pattern across screens |
| **Chips/filters** | Good | Category chips, segment controls, filter tabs |

---

## 6. Specific Design Improvements per Screen

### 6.1 Citizen Home Feed
**Current**: Summary cards + 3 recent posts + CTA button
**Proposed**: 
- Add "Nearby pickups" quick link for collectors
- Show "Your active requests" count in summary
- Improve recent posts load more functionality
- Add progress bar for multi-step create post

### 6.2 Create Post Flow
**Current**: 5-step form with separate location state
**Proposed**:
- Merge backend location + selected location into single state
- Add progress indicator (step 1/5, 2/5, etc.)
- Increase category pill tap area to full touch target
- Add description character counter
- Add draft saving capability
- Make price input always visible with grayed-out when giveaway

### 3. Map-First Collector Home
**Current**: Hardcoded Algeria center, radius slider, category filters
**Proposed**:
- Fix map initial center to user's current location
- Add "location issue" clearer messaging
- Show distance/radius prominently
- Add saved locations/favorites
- Improve category filter to also filter centers
- Add "near me" quick preset buttons (5km, 10km, 25km, 50km)

### 4. Collector Map Markers
**Current**: CircularPin with image or icon
**Proposed**:
- Add badge/count overlay on pins when multiple posts nearby
- Selectable pin state with smoother camera transition
- Pin clustering for dense areas
- Distinguish "new" vs "existing" posts with badges

### 5. Post Preview Card (collector map tap)
**Current**: Grabber handle, title, availability, category, distance, actions
**Proposed**:
- Add "Save for later" button
- Show quantity breakdown (reserved/collected/available)
- Add swipe-down to dismiss with animation
- Add "Add to route" action

### 6. Request Formation
**Current**: Quantity input + message, with availability check
**Proposed**:
- Add visual quantity progress bar (requested vs available)
- Show "recommended quantity" based on post status
- Add "request all available" one-tap
- Better feedback when request exceeds availability

### 7. Pickup Management
**Current**: Timeline + status-specific actions
**Proposed**:
- Add "ETA to pickup" calculation
- Add collector rating of suppliers after completion
- Add "extend pickup" time window action
- Improve cancel confirmation with quantity release notice

### 8. Profile Screens (both roles)
**Current**: Hardcoded stats, stub menu items
**Proposed**:
- Fetch real stats from API
- Add KYC status badge for collectors
- Add notification preferences toggle
- Add address management with map integration
- Add badge overview with earned progress

---

## 7. Recommended Reusable Components

| Component | Current Location | Proposed Extraction | Justification |
|-----------|-----------------|---------------------|--------------|
| **CustomTabBar** | `src/app/citizen/(tabs)/CustomTabBar.tsx` | Extract to `src/components/navigation/CustomTabBar.tsx` | Used by citizen tabs; could be shared with collector if needed |
| **PostPreviewCard** | `src/components/map/PostPreviewCard.tsx` | Keep as-is or extract to `src/components/map/PostPreviewCard.tsx` | Map-specific but highly reusable |
| **CircularPin** | `src/components/map/CircularPin.tsx` | Keep as-is | MapLibre marker — core map component |
| **ConfirmSheet** | `src/components/ui/ConfirmSheet.tsx` | Extract to shared UI library | Used in multiple screens (request withdraw, pickup cancel) |
| **StatusBadge** | Multiple files (duplicated) | Extract to `src/components/ui/StatusBadge.tsx` | REQUEST_STATUS_STYLES, PICKUP_STATUS_STYLES, STATUS_STYLES all duplicate this |
| **ScreenHeader** | `src/components/collector/ScreenHeader.tsx` + citizen variants | Extract to shared | Consistent header with back button + bell |
| **Input component** | `src/components/ui/Input.tsx` | Keep as-is | Well-designed, used widely |
| **BadgesButton** | `src/components/BadgesButton.tsx` | Keep as-is | Cart/badge counter component |
| **NotificationBell** | `src/components/NotificationBell.tsx` | Keep as-is | Consistent notification indicator |
| **MapRadiusSlider** | `src/components/map/MapRadiusSlider.tsx` | Keep as-is | Map-specific but well-designed |
| **PostQuantitiesDisplay** | Could extract | New component | Derives available/total/resolved from post data — used in many places |

---

## 8. Technical Risks & Compatibility Issues

### 8.1 High Risk

1. **Map initial center hardcoded** (`ALGERIA_OVERVIEW` in map.tsx) — will show wrong location for non-Algeria users. Fix: use user location as initial center.

2. **`getAllPickups` fetches all records** — scalability concern as database grows. Fix: add user-scoped endpoint in backend.

3. **Session generation complexity** — `wastooAuthSessionGeneration` pattern is intricate; easy to introduce bugs during token refresh. Fix: careful code review of auth-session.ts changes.

4. **MapTiler API key dependency** — map load error banner indicates single point of failure. Fix: ensure API key is configured, add fallback.

5. **Duplicate status style definitions** — REQUEST_STATUS_STYLES, PICKUP_STATUS_STYLES, STATUS_STYLES all define same patterns in separate files. Fix: consolidate into single source of truth.

### 8.2 Medium Risk

6. **Prisma `deletedAt` soft deletes** — not filtered in some queries (e.g., `getMyPosts` may return deleted posts). Fix: add Prisma `where` clauses.

7. **Image URL handling** — Some screens replace `http://` with `https://`, others don't. Fix: standardize in post.service.ts or image loading utility.

8. **Category normalization** — `category-utils.ts` normalizes but some screens use raw values. Fix: ensure all screens use normalized values.

9. **Radius slider default of 10km** — may be too large or too small depending on user density. Fix: make configurable or detect based on location density.

### 8.3 Low Risk

10. **Font family mismatch** (PlusJakartaSans vs Poppins) — cosmetic, not functional. Fix: update typography tokens when redesigning.

11. **Some hardcoded hex colors** instead of theme tokens — consistency issue. Fix: replace with theme references.

12. **Skeleton loading states show different counts** across screens (3 vs 5 vs varying). Fix: standardize loading skeleton count.

---

## 9. Prioritized Implementation Roadmap

### Phase 1: Foundation & Critical Fixes (1-2 weeks)
| # | Task | Complexity | Risk |
|---|------|------------|------|
| 1 | Fix map initial center to user location instead of Algeria | Low | Medium (map behavior change) |
| 2 | Consolidate duplicate status style definitions into single source | Medium | Low |
| 3 | Standardize image URL handling (http→https) in post.service.ts | Low | Low |
| 4 | Add `deletedAt` filter to Post queries in backend | Medium | Low (schema change) |
| 5 | Replace hardcoded hex colors with theme tokens where possible | Low | Low |

### Phase 2: Citizen UI Improvements (2-3 weeks)
| # | Task | Complexity | Impact |
|---|------|------------|--------|
| 6 | Add progress indicator to create-post flow | Medium | High (UX) |
| 7 | Increase category pill tap area + add character counter | Low | Medium |
| 8 | Add draft saving to create post | Medium | High |
| 9 | Improve recent posts load more + infinite scroll | Medium | Medium |
| 10 | Fix skeleton loading count consistency | Low | Low |

### Phase 3: Collector UI Improvements (2-3 weeks)
| # | Task | Complexity | Impact |
|---|------|------------|--------|
| 11 | Fix map initial center + add location fallback | Low | Critical |
| 12 | Add pin clustering for dense marker areas | Medium | High |
| 13 | Add "Save for later" + "Add to route" on post preview | Low | Medium |
| 14 | Improve request quantity UX with progress bar | Medium | Medium |
| 15 | Optimize getAllPickups with backend filtering | Medium | High (scalability) |

### Phase 4: Design System & Polish (2-3 weeks)
| # | Task | Complexity | Impact |
|---|------|------------|--------|
| 16 | Update typography from PlusJakartaSans to Poppins | High | High (brand) |
| 17 | Add missing category: TEXTILE handling in all components | Medium | Medium |
| 18 | Standardize empty states across all screens | Low | Medium |
| 19 | Add badge earning progress visualization | Medium | Medium |
| 20 | Unify theme spacing scale usage | Low | Low |

### Phase 5: Features & Enhancements (3-4 weeks)
| # | Task | Complexity | Impact |
|---|------|------------|--------|
| 21 | Add draft saving + editing for posts | High | High |
| 22 | Add notification preferences in profile | Medium | Medium |
| 23 | Add address management with map integration | Medium | Medium |
| 24 | Add KYC status display for collectors | Low | High (trust) |
| 25 | Add route saving/history for collectors | Medium | Medium |

---

## 10. Protection Zones (Must Not Disrupt)

✅ **Google authentication** — OAuth flow, session management, token refresh  
✅ **Existing API integrations** — Cloudinary upload, NestJS endpoints, MapLibre maps  
✅ **MapLibre functionality** — All map features must continue working  
✅ **Request and Pickup workflows** — Accept, reject, withdraw, start transit, report collection, complete  
✅ **Notifications** — NotificationBell, token registration, push notification flow  
✅ **Existing database schema** — Prisma models, migration safety  
✅ **Role-based routing** — Citizen vs Collector navigation paths  
✅ **Onboarding flow** — First-time user setup  

---

## Summary

The Wastoo application has a solid foundation with a clear Citizen/Collector dual-experience, proper auth flow, and map-centric collector workflow. The main areas for improvement are:

1. **Map initial location** is incorrectly hardcoded to Algeria
2. **Duplicate status style definitions** across 3+ files
3. **Typography font mismatch** (PlusJakartaSans vs Poppins brand specification)
4. **Create post flow** is long and could benefit from progress indication and draft saving
5. **Collector map** needs pin clustering and better UX for pin interactions
6. **Pickup data fetching** fetches all records instead of user-scoped queries
7. **Status chips and badges** are duplicated in multiple files

The design system is well-structured with consistent tokens, spacing, and shadows, but the font family needs to match the Poppins brand identity. The color palette perfectly matches the brand identity (emerald #087F5B primary, mint #42D6B0 accent, dark green #172B2A).

All recommendations are designed to be implemented incrementally without disrupting existing functionality. The highest-impact, lowest-risk changes should be prioritized first (Phase 1).