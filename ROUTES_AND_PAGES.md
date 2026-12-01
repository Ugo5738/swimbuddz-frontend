# Frontend Routes & Pages

Complete reference for all routes in the SwimBuddz Next.js application.

**Total Pages:** 125

---

## Route Groups

| Group                               | Pages | Description                                     |
| ----------------------------------- | ----- | ----------------------------------------------- |
| [Public Routes](#public-routes)     | 26    | Accessible without authentication               |
| [Auth Routes](#auth-routes)         | 7     | Authentication flows (login, register, confirm) |
| [Member Routes](#member-routes)     | 29    | Authenticated member dashboards and features    |
| [Coach Routes](#coach-routes)       | 5     | Coach application, onboarding, and wallet       |
| [Sessions Routes](#sessions-routes) | 1     | Public sessions list                            |
| [Admin Routes](#admin-routes)       | 57    | Administrative tools and management             |

---

## Public Routes

**27 pages** - Accessible to all visitors

### Landing & Info Pages

| Route                   | File                                             | Purpose                                              |
| ----------------------- | ------------------------------------------------ | ---------------------------------------------------- |
| `/`                     | `src/app/page.tsx`                               | Landing page - Explain SwimBuddz and drive sign-ups  |
| `/about`                | `src/app/(public)/about/page.tsx`                | About page - SwimBuddz story and values              |
| `/academy`              | `src/app/(public)/academy/page.tsx`              | Academy landing - Program information and benefits   |
| `/club`                 | `src/app/(public)/club/page.tsx`                 | Club landing - Training information                  |
| `/club/standards`       | `src/app/(public)/club/standards/page.tsx`       | Official Club practice, safety and conduct standards |
| `/community`            | `src/app/(public)/community/page.tsx`            | Community landing - Social swimming information      |
| `/calendar`             | `src/app/(public)/calendar/page.tsx`             | Public Community activity calendar                   |
| `/explore`              | `src/app/(public)/explore/page.tsx`              | Post-signup modular discovery hub (programmes, store, pools, orders) |
| `/guidelines-and-rules` | `src/app/(public)/guidelines-and-rules/page.tsx` | Community rules and safety guidelines                |
| `/membership`           | `src/app/(public)/membership/page.tsx`           | Annual Membership and participation-product overview |
| `/privacy`              | `src/app/(public)/privacy/page.tsx`              | Privacy policy                                       |
| `/sessions-and-events`  | `src/app/(public)/sessions-and-events/page.tsx`  | Sessions and events information                      |

### Announcements

| Route                 | File                                           | Purpose                    |
| --------------------- | ---------------------------------------------- | -------------------------- |
| `/announcements`      | `src/app/(public)/announcements/page.tsx`      | List of announcements      |
| `/announcements/[id]` | `src/app/(public)/announcements/[id]/page.tsx` | Single announcement detail |

### Gallery

| Route           | File                                     | Purpose                    |
| --------------- | ---------------------------------------- | -------------------------- |
| `/gallery`      | `src/app/(public)/gallery/page.tsx`      | Photo/video galleries list |
| `/gallery/[id]` | `src/app/(public)/gallery/[id]/page.tsx` | Single gallery detail      |

### Store (Public)

| Route                   | File                                             | Purpose                      |
| ----------------------- | ------------------------------------------------ | ---------------------------- |
| `/store`                | `src/app/(public)/store/page.tsx`                | Store home - Browse products |
| `/store/cart`           | `src/app/(public)/store/cart/page.tsx`           | Shopping cart                |
| `/store/checkout`       | `src/app/(public)/store/checkout/page.tsx`       | Checkout flow                |
| `/store/product/[slug]` | `src/app/(public)/store/product/[slug]/page.tsx` | Product detail page          |

### Verification

| Route          | File                                    | Purpose                    |
| -------------- | --------------------------------------- | -------------------------- |
| `/verify/[id]` | `src/app/(public)/verify/[id]/page.tsx` | Email verification handler |

### Referral & Community

| Route                    | File                                              | Purpose                                             |
| ------------------------ | ------------------------------------------------- | --------------------------------------------------- |
| `/join`                  | `src/app/(public)/join/page.tsx`                  | Referral landing page — validate code, drive signup |
| `/community/leaderboard` | `src/app/(public)/community/leaderboard/page.tsx` | Public referral leaderboard (anonymized top-10)     |

### Guides

| Route            | File                                      | Purpose                                                               |
| ---------------- | ----------------------------------------- | --------------------------------------------------------------------- |
| `/guides`        | `src/app/(public)/guides/page.tsx`        | Shareable index of public guides, grouped by audience                 |
| `/guides/[slug]` | `src/app/(public)/guides/[slug]/page.tsx` | Individual guide detail page, rendered from `src/content/guides/*.md` |

---

## Auth Routes

**7 pages** - Authentication and registration flows

### Login & Registration

| Route               | File                                       | Purpose                                       |
| ------------------- | ------------------------------------------ | --------------------------------------------- |
| `/login`            | `src/app/(auth)/login/page.tsx`            | Login with Supabase Auth                      |
| `/register`         | `src/app/(auth)/register/page.tsx`         | Identity-first account registration (`?goal=`, `?next=`, `?upgrade=true`, `?coach=true`) |
| `/register/pending` | `src/app/(auth)/register/pending/page.tsx` | "Check your email" message after registration |
| `/register/success` | `src/app/(auth)/register/success/page.tsx` | Registration success confirmation             |

### Email & Confirmation

| Route                  | File                                          | Purpose                                        |
| ---------------------- | --------------------------------------------- | ---------------------------------------------- |
| `/resend-confirmation` | `src/app/(auth)/resend-confirmation/page.tsx` | Resend confirmation email                      |
| `/confirm`             | `src/app/(auth)/confirm/page.tsx`             | Email confirmation page                        |
| `/auth/callback`       | `src/app/auth/callback/route.ts`              | Supabase auth callback handler (Route Handler) |

---

## Member Routes

**29 pages** - Authenticated member features

### Dashboards

| Route              | File                                        | Purpose                                       |
| ------------------ | ------------------------------------------- | --------------------------------------------- |
| `/account`         | `src/app/(member)/account/page.tsx`         | Main member dashboard                         |
| `/account/profile` | `src/app/(member)/account/profile/page.tsx` | View/edit member profile                      |
| `/account/coach`   | `src/app/(member)/account/coach/page.tsx`   | Coach dashboard (for members who are coaches) |

### Onboarding

| Route                 | File                                           | Purpose                                   |
| --------------------- | ---------------------------------------------- | ----------------------------------------- |
| `/account/onboarding` | `src/app/(member)/account/onboarding/page.tsx` | Member onboarding flow after registration |

After confirmed Community activation, `/account` is the default checkout return (with welcome toast/banner unless an explicit `returnTo` was saved); pending bank transfers remain on `/account/billing` with a setup CTA. Incomplete swim setup surfaces via the Dashboard 3-step checklist, sidebar `N left` badge, and slim top nudge bar across non-onboarding member pages.

### Sessions & Attendance

| Route                         | File                                                   | Purpose                         |
| ----------------------------- | ------------------------------------------------------ | ------------------------------- |
| `/account/sessions`           | `src/app/(member)/account/sessions/page.tsx`           | Member's upcoming sessions      |
| `/account/calendar`           | `src/app/(member)/account/calendar/page.tsx`           | Access-aware member calendar    |
| `/sessions/[id]/sign-in`      | `src/app/(member)/sessions/[id]/sign-in/page.tsx`      | Three-step session sign-in flow |
| `/account/attendance/history` | `src/app/(member)/account/attendance/history/page.tsx` | Attendance history and stats    |

### Academy (Member)

| Route                                 | File                                                           | Purpose                                  |
| ------------------------------------- | -------------------------------------------------------------- | ---------------------------------------- |
| `/account/academy`                    | `src/app/(member)/account/academy/page.tsx`                    | Academy dashboard - Member's enrollments |
| `/account/academy/browse`             | `src/app/(member)/account/academy/browse/page.tsx`             | Browse available programs                |
| `/account/academy/programs/[id]`      | `src/app/(member)/account/academy/programs/[id]/page.tsx`      | Program detail page                      |
| `/account/academy/cohorts/[id]`       | `src/app/(member)/account/academy/cohorts/[id]/page.tsx`       | Cohort detail page                       |
| `/account/academy/enrollments/[id]`   | `src/app/(member)/account/academy/enrollments/[id]/page.tsx`   | Enrollment detail and progress           |
| `/account/academy/passport`           | `src/app/(member)/account/academy/passport/page.tsx`           | Evidence-backed Swimming Competency Passport |
| `/account/academy/enrollment-success` | `src/app/(member)/account/academy/enrollment-success/page.tsx` | Post-enrollment confirmation             |

### Billing & Orders

| Route                  | File                                            | Purpose                          |
| ---------------------- | ----------------------------------------------- | -------------------------------- |
| `/account/billing`     | `src/app/(member)/account/billing/page.tsx`     | Payment history and billing info |
| `/account/billing/sessions/[bookingId]` | `src/app/(member)/account/billing/sessions/[bookingId]/page.tsx` | Authenticated booking-owner settlement: Bubbles plus online payment, or cash-only bank transfer |
| `/account/club` | `src/app/(member)/account/club/page.tsx` | Upcoming prepaid quarter reservations, attendance cancellation, and rebooking links |
| `/account/orders`      | `src/app/(member)/account/orders/page.tsx`      | Store orders list                |
| `/account/orders/[id]` | `src/app/(member)/account/orders/[id]/page.tsx` | Order detail page                |
| `/checkout`            | `src/app/(member)/checkout/page.tsx`            | General checkout flow            |

### Wallet & Rewards (Member)

The member dashboard shows this week’s progress. My Swims at `/account/bookings#swim-rewards` shows the full activity and earnings summary.

| Route                             | File                                                       | Purpose                                         |
| --------------------------------- | ---------------------------------------------------------- | ----------------------------------------------- |
| `/account/wallet/referrals`       | `src/app/(member)/account/wallet/referrals/page.tsx`       | Referral hub — code, stats, ambassador, records |
| `/account/wallet/rewards`         | `src/app/(member)/account/wallet/rewards/page.tsx`         | Rewards dashboard — rules, recent rewards       |
| `/account/wallet/rewards/history` | `src/app/(member)/account/wallet/rewards/history/page.tsx` | Full reward history with filter and CSV export  |

### Chat (Member)

| Route                        | File                                                  | Purpose                                                |
| ---------------------------- | ----------------------------------------------------- | ------------------------------------------------------ |
| `/account/chat`              | `src/app/(member)/account/chat/page.tsx`              | Channel list — last-message previews, unread badges    |
| `/account/chat/[channel_id]` | `src/app/(member)/account/chat/[channel_id]/page.tsx` | Channel detail — message thread + composer + mark-read |

### Community Features

| Route                                      | File                                                                | Purpose                                                 |
| ------------------------------------------ | ------------------------------------------------------------------- | ------------------------------------------------------- |
| `/community/coaches`                       | `src/app/(member)/community/coaches/page.tsx`                       | Browse coaches directory                                |
| `/community/directory`                     | `src/app/(member)/community/directory/page.tsx`                     | Member directory                                        |
| `/community/events`                        | `src/app/(member)/community/events/page.tsx`                        | Community events list                                   |
| `/community/experiences`                   | `src/app/(member)/community/experiences/page.tsx`                   | Quote and buy the current optional Community Experience |
| `/community/events/[id]`                   | `src/app/(member)/community/events/[id]/page.tsx`                   | Event detail; RSVP or linked Session booking            |
| `/community/tips`                          | `src/app/(member)/community/tips/page.tsx`                          | Swimming tips library                                   |
| `/community/tips/[id]`                     | `src/app/(member)/community/tips/[id]/page.tsx`                     | Single tip detail                                       |
| `/community/volunteers`                    | `src/app/(member)/community/volunteers/page.tsx`                    | Volunteer hub — profile, opportunities, roles, rewards  |
| `/community/volunteers/opportunities`      | `src/app/(member)/community/volunteers/opportunities/page.tsx`      | Browse all open volunteer opportunities                 |
| `/community/volunteers/opportunities/[id]` | `src/app/(member)/community/volunteers/opportunities/[id]/page.tsx` | Opportunity detail — claim/cancel slot                  |
| `/community/volunteers/leaderboard`        | `src/app/(member)/community/volunteers/leaderboard/page.tsx`        | Volunteer leaderboard (all-time and monthly)            |

### Upgrade Flows

| Route                      | File                                                | Purpose                             |
| -------------------------- | --------------------------------------------------- | ----------------------------------- |
| `/upgrade/academy/cohort`  | `src/app/(member)/upgrade/academy/cohort/page.tsx`  | Upgrade to academy - Select cohort  |
| `/upgrade/academy/details` | `src/app/(member)/upgrade/academy/details/page.tsx` | Academy upgrade - Program details   |
| `/upgrade/club/plan`       | `src/app/(member)/upgrade/club/plan/page.tsx`       | Upgrade to club - Select plan       |
| `/upgrade/club/readiness`  | `src/app/(member)/upgrade/club/readiness/page.tsx`  | Club upgrade - Readiness assessment |

---

## Coach Routes

**5 pages** - Coach-specific features

### Application & Onboarding

| Route               | File                                        | Purpose                |
| ------------------- | ------------------------------------------- | ---------------------- |
| `/coach/apply`      | `src/app/(coach)/coach/apply/page.tsx`      | Coach application form |
| `/coach/onboarding` | `src/app/(coach)/coach/onboarding/page.tsx` | Coach onboarding flow  |

### Wallet & Rewards (Coach)

| Route                           | File                                            | Purpose                                         |
| ------------------------------- | ----------------------------------------------- | ----------------------------------------------- |
| `/coach/wallet/referrals`       | `src/app/coach/wallet/referrals/page.tsx`       | Coach referral hub — code, stats, records       |
| `/coach/wallet/rewards`         | `src/app/coach/wallet/rewards/page.tsx`         | Coach rewards dashboard — rules, recent rewards |
| `/coach/wallet/rewards/history` | `src/app/coach/wallet/rewards/history/page.tsx` | Coach reward history with filter and CSV export |

---

## Sessions Routes

**1 page** - Public sessions

| Route       | File                                   | Purpose                       |
| ----------- | -------------------------------------- | ----------------------------- |
| `/sessions` | `src/app/(sessions)/sessions/page.tsx` | List of all upcoming sessions |

---

## Admin Routes

**55 pages** - Administrative tools (requires admin role)

### Admin Dashboard

| Route              | File                                       | Purpose                              |
| ------------------ | ------------------------------------------ | ------------------------------------ |
| `/admin/dashboard` | `src/app/(admin)/admin/dashboard/page.tsx` | Main admin dashboard with statistics |

### Members Management

| Route                    | File                                             | Purpose                             |
| ------------------------ | ------------------------------------------------ | ----------------------------------- |
| `/admin/members`         | `src/app/(admin)/admin/members/page.tsx`         | List all members with filters       |
| `/admin/members/[id]`    | `src/app/(admin)/admin/members/[id]/page.tsx`    | Single member detail and management |
| `/admin/members/pending` | `src/app/(admin)/admin/members/pending/page.tsx` | Pending member registrations        |

### Sessions Management

| Route                             | File                                                      | Purpose                                      |
| --------------------------------- | --------------------------------------------------------- | -------------------------------------------- |
| `/admin/sessions`                 | `src/app/(admin)/admin/sessions/page.tsx`                 | List/manage all sessions                     |
| `/admin/sessions/new`             | `src/app/(admin)/admin/sessions/new/page.tsx`             | Full-page session creation                   |
| `/admin/sessions/[id]/edit`       | `src/app/(admin)/admin/sessions/[id]/edit/page.tsx`       | Edit session, volunteer roles, and rides     |
| `/admin/sessions/[id]/attendance` | `src/app/(admin)/admin/sessions/[id]/attendance/page.tsx` | Session attendance list and pool list export |

### Attendance Management

| Route               | File                                        | Purpose                      |
| ------------------- | ------------------------------------------- | ---------------------------- |
| `/admin/attendance` | `src/app/(admin)/admin/attendance/page.tsx` | Global attendance management |

### Announcements Management

| Route                  | File                                           | Purpose                   |
| ---------------------- | ---------------------------------------------- | ------------------------- |
| `/admin/announcements` | `src/app/(admin)/admin/announcements/page.tsx` | Create/edit announcements |

### Payments Management

| Route             | File                                      | Purpose                          |
| ----------------- | ----------------------------------------- | -------------------------------- |
| `/admin/payments` | `src/app/(admin)/admin/payments/page.tsx` | Payment records and verification |

### Discounts Management

| Route              | File                                       | Purpose               |
| ------------------ | ------------------------------------------ | --------------------- |
| `/admin/discounts` | `src/app/(admin)/admin/discounts/page.tsx` | Manage discount codes |

### Wallet Rewards Management (Admin)

| Route                                   | File                                                            | Purpose                                                |
| --------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------ |
| `/admin/wallet/rewards`                 | `src/app/(admin)/admin/wallet/rewards/page.tsx`                 | Reward rules list — filters, toggle active, stats      |
| `/admin/wallet/rewards/[ruleId]`        | `src/app/(admin)/admin/wallet/rewards/[ruleId]/page.tsx`        | Rule detail/edit — bubble amount, caps, toggle active  |
| `/admin/wallet/rewards/alerts`          | `src/app/(admin)/admin/wallet/rewards/alerts/page.tsx`          | Anti-abuse alerts dashboard — status tabs, actions     |
| `/admin/wallet/rewards/analytics`       | `src/app/(admin)/admin/wallet/rewards/analytics/page.tsx`       | Rewards analytics — period summary, category breakdown |
| `/admin/wallet/rewards/member/[authId]` | `src/app/(admin)/admin/wallet/rewards/member/[authId]/page.tsx` | Admin member reward history with CSV export            |
| `/admin/wallet/referrals`               | `src/app/(admin)/admin/wallet/referrals/page.tsx`               | Admin referrals — stats, leaderboard, all codes        |

### Coaches Management

| Route                 | File                                          | Purpose                     |
| --------------------- | --------------------------------------------- | --------------------------- |
| `/admin/coaches`      | `src/app/(admin)/admin/coaches/page.tsx`      | List all coaches            |
| `/admin/coaches/[id]` | `src/app/(admin)/admin/coaches/[id]/page.tsx` | Coach detail and management |

### Academy Management (Admin)

| Route                                     | File                                                              | Purpose                         |
| ----------------------------------------- | ----------------------------------------------------------------- | ------------------------------- |
| `/admin/academy`                          | `src/app/(admin)/admin/academy/page.tsx`                          | Academy overview dashboard      |
| `/admin/academy/page`                     | `src/app/(admin)/admin/academy/page/page.tsx`                     | Academy landing page editor     |
| `/admin/academy/programs/new`             | `src/app/(admin)/admin/academy/programs/new/page.tsx`             | Create new program              |
| `/admin/academy/programs/[id]`            | `src/app/(admin)/admin/academy/programs/[id]/page.tsx`            | Program management              |
| `/admin/academy/programs/[id]/edit`       | `src/app/(admin)/admin/academy/programs/[id]/edit/page.tsx`       | Edit program details            |
| `/admin/academy/programs/[id]/curriculum` | `src/app/(admin)/admin/academy/programs/[id]/curriculum/page.tsx` | Curriculum builder/editor       |
| `/admin/academy/cohorts/new`              | `src/app/(admin)/admin/academy/cohorts/new/page.tsx`              | Create new cohort               |
| `/admin/academy/cohorts/[id]`             | `src/app/(admin)/admin/academy/cohorts/[id]/page.tsx`             | Cohort management               |
| `/admin/academy/cohorts/[id]/edit`        | `src/app/(admin)/admin/academy/cohorts/[id]/edit/page.tsx`        | Full cohort settings editor     |
| `/admin/academy/enrollments`              | `src/app/(admin)/admin/academy/enrollments/page.tsx`              | All enrollments list            |
| `/admin/academy/enrollments/[id]`         | `src/app/(admin)/admin/academy/enrollments/[id]/page.tsx`         | Single enrollment management    |
| `/admin/academy/extension-requests`       | `src/app/(admin)/admin/academy/extension-requests/page.tsx`       | Cohort extension approval queue |
| `/admin/academy/curriculum-library`       | `src/app/(admin)/admin/academy/curriculum-library/page.tsx`       | Versioned V2 curriculum catalog studio (Milestones, Drills, Lessons, Quizzes, Modules) |
| `/admin/academy/requirements`             | `src/app/(admin)/admin/academy/requirements/page.tsx`             | Programme/cohort V2 milestone requirements & immutable snapshot freezing |
| `/admin/academy/competencies`             | `src/app/(admin)/admin/academy/competencies/page.tsx`             | Evidence-backed legacy promotion, diagnostic assessments, revocations & shadow graduation parity console |

### Gallery Management

| Route                        | File                                                 | Purpose                      |
| ---------------------------- | ---------------------------------------------------- | ---------------------------- |
| `/admin/gallery`             | `src/app/(admin)/admin/gallery/page.tsx`             | Manage photo/video galleries |
| `/admin/gallery/create`      | `src/app/(admin)/admin/gallery/create/page.tsx`      | Create new gallery           |
| `/admin/gallery/[id]/upload` | `src/app/(admin)/admin/gallery/[id]/upload/page.tsx` | Upload media to gallery      |

### Homepage Media Management

| Route                   | File                                            | Purpose                           |
| ----------------------- | ----------------------------------------------- | --------------------------------- |
| `/admin/homepage-media` | `src/app/(admin)/admin/homepage-media/page.tsx` | Manage homepage banners and media |

### Store Management (Admin)

| Route                             | File                                                      | Purpose                      |
| --------------------------------- | --------------------------------------------------------- | ---------------------------- |
| `/admin/store`                    | `src/app/(admin)/admin/store/page.tsx`                    | Store overview dashboard     |
| `/admin/store/products`           | `src/app/(admin)/admin/store/products/page.tsx`           | All products list            |
| `/admin/store/products/new`       | `src/app/(admin)/admin/store/products/new/page.tsx`       | Create new product           |
| `/admin/store/products/[id]/edit` | `src/app/(admin)/admin/store/products/[id]/edit/page.tsx` | Edit product                 |
| `/admin/store/inventory`          | `src/app/(admin)/admin/store/inventory/page.tsx`          | Inventory management         |
| `/admin/store/orders`             | `src/app/(admin)/admin/store/orders/page.tsx`             | All orders list              |
| `/admin/store/orders/[id]`        | `src/app/(admin)/admin/store/orders/[id]/page.tsx`        | Order detail and fulfillment |
| `/admin/store/guide`              | `src/app/(admin)/admin/store/guide/page.tsx`              | Day-1 Store Operations Guide |

### Transport Management

| Route                  | File                                           | Purpose                         |
| ---------------------- | ---------------------------------------------- | ------------------------------- |
| `/admin/transport`     | `src/app/(admin)/admin/transport/page.tsx`     | Transport/ride-share management |
| `/admin/transport/new` | `src/app/(admin)/admin/transport/new/page.tsx` | Create new ride route           |

### Community Content Management

| Route                                            | File                                                                     | Purpose                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `/admin/community/challenges`                    | `src/app/(admin)/admin/community/challenges/page.tsx`                    | Manage community challenges                                      |
| `/admin/community/content`                       | `src/app/(admin)/admin/community/content/page.tsx`                       | Manage community content (tips, articles)                        |
| `/admin/community/events`                        | `src/app/(admin)/admin/community/events/page.tsx`                        | Manage community events                                          |
| `/admin/community/volunteers`                    | `src/app/(admin)/admin/community/volunteers/page.tsx`                    | Volunteer management — dashboard, roles, profiles, opportunities |
| `/admin/community/volunteers/opportunities/[id]` | `src/app/(admin)/admin/community/volunteers/opportunities/[id]/page.tsx` | Admin slot management — approve, check-in/out, no-show           |

---

## Route Protection

### Public Routes

- No authentication required
- Accessible to all visitors

### Auth Routes

- Mixed protection:
  - Login/Register: Public (redirect if already logged in)
  - Callbacks: Public (handle Supabase auth flow)

### Member Routes

- Require authentication
- Use `@supabase/ssr` for session validation
- Redirect to `/login` if not authenticated

### Admin Routes

- Require authentication AND admin role
- Role check via Supabase JWT claims or member record
- Redirect to `/account` if not admin

---

## Layout Structure

```
src/app/
├── layout.tsx                    # Root layout
├── (public)/                     # Public pages group
│   └── layout.tsx               # Public layout (header/footer)
├── (auth)/                      # Auth pages group
│   └── layout.tsx              # Auth layout (centered forms)
├── (member)/                    # Member pages group
│   └── layout.tsx              # Member layout (sidebar nav)
├── (admin)/                     # Admin pages group
│   └── layout.tsx              # Admin layout (admin sidebar)
├── (coach)/                     # Coach pages group
│   └── layout.tsx              # Coach layout
└── (sessions)/                  # Sessions pages group
    └── layout.tsx              # Sessions layout
```

---

## API Integration

All pages interact with the backend via the gateway at `http://localhost:8000` (dev) or `https://api.swimbuddz.com` (prod).

**Type Safety:** TypeScript types are generated from backend OpenAPI spec using `npm run generate:types`.

**API Client:** Centralized in `src/lib/api-client.ts` with typed methods for each service.

---

## Adding New Routes

When adding a new route:

1. Create the page file in the appropriate route group directory
2. Add the route to this document under the correct section
3. Update `UI_FLOWS.md` if it affects user journeys
4. Ensure proper authentication/authorization is implemented
5. Add to the relevant layout's navigation if needed

---

_Last updated: February 2026_

### Session Media Vault

| Route                         | File                                                   | Protection and purpose                                                                   |
| ----------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `/media-vault/upload/[token]` | `src/app/(public)/media-vault/upload/[token]/page.tsx` | Public capability-link uploader; the backend validates expiry, revocation and byte quota |
| `/account/media-vault`        | `src/app/(member)/account/media-vault/page.tsx`        | Member media gallery + reactive Curator tabs (`?view=assignments` Assigned Vaults directory & `?view=volunteer` Curator Library) |
| `/account/media-vault/[id]`   | `src/app/(member)/account/media-vault/[id]/page.tsx`   | Curator Review / Upload Edits / Exports workspace (full editorial & clip-to-vault parity) or contributor uploader |
| `/admin/media-vault`          | `src/app/(admin)/admin/media-vault/page.tsx`           | Create/monitor private vaults, manage Standing Media Curators, and grant bulk per-vault access |
| `/admin/media-vault/[id]`     | `src/app/(admin)/admin/media-vault/[id]/page.tsx`      | Curate, approve/publish, manage access/links, exports and bandwidth                      |

The public capability route is intentionally outside the authenticated member
layout. Possession of the high-entropy, hashed, expiring token is the
authorization boundary; it grants upload only and never browse/download access.

_Last updated: July 2026_

### Club Onboarding and Guest Passes

| Route                                       | File                                                       | Protection and purpose                                                                                             |
| ------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `/upgrade/club/readiness`                   | `src/app/(member)/upgrade/club/readiness/page.tsx`         | Member safety pre-assessment before choosing a Club location                                                       |
| `/upgrade/club/plan`                        | `src/app/(member)/upgrade/club/plan/page.tsx`              | Area → pool/location → consecutive quarter selection, proration, pod preference, and optional Community Experience |
| `/checkout?purpose=club&application_id=...&payment_mode=...` | `src/app/(member)/checkout/page.tsx`                       | Approved server-priced quarterly or admin-enabled 2026 transition checkout with separate additional charges        |
| `/guest-pass/session/[sessionId]`           | `src/app/(public)/guest-pass/session/[sessionId]/page.tsx` | Public self-paying guest booking; accepts optional `ref` attribution                                               |
| `/guest-pass/[guestPassId]`                 | `src/app/(public)/guest-pass/[guestPassId]/page.tsx`       | Redacted public guest payment/status receipt                                                                       |
| `/admin/club-plans`                         | `src/app/(admin)/admin/club-plans/page.tsx`                | Publish effective-dated prices by Club location                                                                    |
| `/admin/club-applications`                  | `src/app/(admin)/admin/club-applications/page.tsx`         | Review readiness (with advisory V2 Academy competency summary), record baseline/outcome, approve payment modes, and send result email |
| `/admin/guest-passes`                       | `src/app/(admin)/admin/guest-passes/page.tsx`              | Track payment, attendance/swimmer-minutes, assessments, and automatic 10-Bubble referral status                    |
| `/admin/payment-charges`                    | `src/app/(admin)/admin/payment-charges/page.tsx`           | Configure purpose/method-specific additive or gross-up payment charges                                             |
| `/admin/store/cases`                        | `src/app/(admin)/admin/store/cases/page.tsx`               | Review Store post-purchase cancellations, 7-day returns/exchanges, and FCCPA defect claims with return inspection |
| `/admin/payments?tab=refunds`               | `src/app/(admin)/admin/payments/page.tsx`                  | Shared Refunds & Payouts console (Paystack API refunds, status sync, NUBAN verification, bank transfer references) |

The current-quarter Community Experience is optional but selected by default in
Club checkout. It is ₦50,000 for a standard member, ₦40,000 for an active Club
member buying later, and ₦30,000 when bought with the current Club quarter.
Future Community Experiences start unselected. Guest, Community drop-in, and
regular session prices are separate fields even when two values currently match.

Club entry is server-priced by location and quarter. The current quarter is
prorated by remaining sessions and cannot be entered as a new Club member once
four or fewer sessions remain; those swimmers use Community/drop-in booking
until the next quarter. When current-quarter entry is available it is required,
while future quarters are optional. Annual SwimBuddz membership is shown as a
separate line only when due. Checkout holds plan/pod capacity and each included
future swim for 30 minutes before payment exposure. Issued payment links and
bank instructions protect those seats until settlement or verified closure.

_Last updated: September 2026_

### Member Swim Scorecard (ADR-026)

| Route                         | File                                                              | Protection and purpose                                                                                              |
| ----------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `/account/scorecard`          | `src/app/(member)/account/scorecard/page.tsx`                     | Authenticated member's living Swim Scorecard across all 6 skill domains, pool-length benchmarks, Stroke Lab AI, and privacy settings |
| `/account/pod-lead/scorecards`| `src/app/(member)/account/pod-lead/scorecards/page.tsx`           | Pod Lead verification queue, Club Benchmark Day batch recorder, and swimmer inspector scoped to Pods they actively lead |
| `/coach/scorecards`           | `src/app/coach/scorecards/page.tsx`                               | Coach verification queue, Benchmark Day batch recorder, and full swimmer scorecard inspector                        |
| `/admin/scorecards`           | `src/app/(admin)/admin/scorecards/page.tsx`                       | Admin verification queue, Benchmark Day batch recorder, and community-wide swimmer scorecard inspector              |
| `/scorecard/[token]`          | `src/app/(public)/scorecard/[token]/page.tsx`                     | Strictly opt-in public shareable Swim Scorecard showing only verified positive milestones (zero private notes/weaknesses) |

### Sales Agent Harness & Copilot Inbox (ADR-027)

| Route                | File                                              | Protection and purpose                                                                                              |
| -------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `/admin/sales-agent` | `src/app/(admin)/admin/sales-agent/page.tsx`      | Admin Sales Copilot Inbox (Draft-and-Approve queue, Simulator, Autonomy Dial, versioned `SKILL.md` editor, Eval Suite, Instagram channel/n8n/alert settings) |

_Last updated: November 2026_
