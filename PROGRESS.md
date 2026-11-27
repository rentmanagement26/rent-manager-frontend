# Progress Log

This file is the shared record of what's happening on this project, since it's
tracked in git and syncs across every machine (Windows desktop + MacBook) and
every AI coding agent (Claude Code, Codex CLI, etc.) we work with. Any agent
reads this at the start of a session to catch up on decisions made elsewhere —
see the handoff protocol below. Add a short entry whenever something
meaningful changes, and note which tool/machine made it.

Format: newest entries at the top.

## 2026-11-27 (test fixes FE-08 to FE-14) — Claude (Windows)

- **FE-08**: every checkbox and radio now has an explicit `aria-label` (they sat inside `<label>`, but a screen reader and the audit tool still said "on"); the contractor form's two radios are a `radiogroup` named "How will they get jobs?". Seen: radios read "Email link" and "Phone only". Checked the landlord pages for any other input without a name: none.
- **FE-09**: the tenant Report a problem page scrolls inside the portal's content area on a laptop, so Cancel / Send request now sit in a sticky bar at the bottom of that area (`components/maintenance-report-form.tsx`). The landlord New request form was not changed. **Not seen** (needs a tenant session).
- **FE-10 and FE-11 (properties and units)**: Add property and Add unit use `useActionState`: a refusal comes back as a message on the same form and what was typed stays (the old `?error=` redirect is gone; `describeApiRefusal` replaced `friendlyApiError` and uses the backend's own `message` for `limit_reached`, with an Upgrade link to Billing). New `lib/plan-limits.ts` reads `properties.max` / `units.max` from the plan; the Properties page and both forms show "1 of 1 properties used" and, when full, an Upgrade link, a disabled Add button and a disabled form button. If the plan cannot be read nothing is shown (the API still enforces). Test `tests/plan-limits.test.ts`. **Seen live** as the Pro landlord (limit 5): after adding 3 ZZTEST properties (archived afterwards) the Properties page said "5 of 5 properties used. You cannot add more...", Add property was disabled and Upgrade links pointed to Billing; a forced submit got the backend's message with an Upgrade link, no blank page, and every typed value stayed (no sixth property was created). The Basic plan itself (1 of 1) and the unit limit were not seen. Other plan limits (tenants) are not done.
- **FE-12, FE-13**: after a comment is sent the choice goes back to Everyone; the line under the box now says "Your tenants are told about this comment." / "Shared with the contractor on the job. Your tenants do not see it." / "Not shared. Only you will see this." Seen: the Only me line. Sending was not tried (it would write test data).
- **FE-14**: opening a request (tenant `/tenant/requests/[id]`, landlord `/landlord/maintenance/[id]`) marks that request's unread notifications read (`markRequestNotificationsRead`, matched on `requestId` in the notification data); the bell re-reads its count on every page change. Seen as the landlord: 2 unread, opened request 1, count 0. Contractor job and quote pages are not covered (their notifications carry a jobId or quoteId).

## 2026-11-27 (test fixes FE-05, FE-06, FE-07) — Claude (Windows)

- **FE-05**: `next.config.ts` adds `Cache-Control: private, no-store` to every `/api/:path*` answer (the notifications and documents routes; the answers depend on the cookie).
- **FE-06**: new catch-all `app/api/[...path]/route.ts` answers `{"error":"Not found"}` with 404 (any method) for an `/api/...` address with no route of its own.
- **FE-07**: new `lib/type-labels.ts` (`typeLabel`) turns code names into labels ("ApartmentBuilding" becomes "Apartment building", "LanewaySuite" "Laneway suite"), splitting at capitals, so any future backend value is readable too. Used on Add/Edit property and Add/Edit unit type lists, the property grid, the property and unit pages. The edit forms still compare the raw code to pick the current type. The tenant side and emails show no type names today; if one is added, use `typeLabel`.
- **Verified** as the landlord on the dev server: `/api/nonexistent-xyz` 404 JSON (also for POST); notifications routes 200 with `private, no-store`; no raw code names in the property list. `tsc` and `eslint` clean.

## 2026-11-27 (test fixes FE-02, FE-03, FE-04) — Claude (Windows)

- **FE-02**: `/landlord/properties/[id]/units/new` now looks the property up first and shows the not-found page for one that is not the landlord's (same as the property page), so no form is drawn.
- **FE-03**: the cause is `app/tenant/loading.tsx` (and the landlord one): a page under a loading screen streams, and a streamed page is always status 200 even when it says "not found". The check now runs in `proxy.ts` before anything streams: `/tenant/requests/<id>` with an id that is not a number, or that the backend answers 404 for, gets a real 404 (rewrite to a page that does not exist, so it loses the portal frame). Costs one extra backend call per view of a tenant request page. The same check (`isMissingRecord` in `proxy.ts`) now also covers the landlord's property pages (`/landlord/properties/<id>`, `/edit`, `/units/new`) and unit pages (`/units/<unitId>`, `/edit`). Seen as the landlord: own property and unit pages 200; a property that is not theirs, a made-up number, `abc` and a bad unit number all 404. **Not done**: other pages with an id in the address (leases `/landlord/tenancies/<id>`, landlord maintenance requests, contractor pages) still answer 200 when they say not found; add their patterns to `recordsInPath` if wanted.
- **FE-04**: `next.config.ts` sets `poweredByHeader: false` and a `Content-Security-Policy-Report-Only` header (`'unsafe-inline'` scripts and styles, `https:` for images, media and connections). Nothing is blocked yet. **Next**: browse every page signed in, read the console for violations, then rename the header to `Content-Security-Policy` (a nonce-based policy in `proxy.ts` is the stricter later step).
- **Verified**: `tsc` and `eslint` clean; with the dev server, `/tenant/requests/abc` and `/-1` answer 404, a valid-looking id signed out still redirects to login, no `x-powered-by`, CSP header present. **Not seen signed in**: the ownership 404 for a real number that is not theirs, the FE-02 page, or CSP violations in the console.

## 2026-11-27 (test fixes T-01, T-02, FE-01) — Claude (Windows) Add property / Add unit refusals shown on the form, request photo limits match the API

- **Cause (T-01, T-02, FE-10)**: `createPropertyAction` and `createUnitAction` threw an Error when the API refused (403 `limit_reached`, 404 `not_found`), which Next.js shows as a blank 500 page. The API was correct; nothing to change there.
- **Fix**: both actions now redirect back to `/landlord/properties/new` or `.../[id]/units/new` with `?error=`; the pages pass it to the forms, which show a red banner. New helper `friendlyApiError` in `lib/api-error.ts` reads the JSON body's `code`, `error` or `message` field (field name guessed from the test sheet: **check against the real API body**).
- **FE-01 (no change needed)**: the test sheet said the API allows 5 photos and no video. The backend's `MaintenanceOptions.cs` says otherwise: a request takes 8 photos and videos together, one video (50 MB), photos 10 MB each; a contractor job 10 files, a quote 3 files. The front end already matched; the "5 photos" figure is the backend's property-photo limit. An earlier commit (`2061411`) wrongly changed the picker to 5 photos and no video; it was reverted. The "about 20 seconds" in the help text is advice only (the backend limits size, not length).
- **Verified**: `eslint` clean on changed files, 45 tests pass, no `tsc` errors in source. **Not seen in the browser or against the API.**

## 2026-11-06 (maintenance, handoff summary) — Claude (Windows) where the Maintenance feature stands, for the next agent or machine

- **Done and pushed (commits `1e9c02d`, `89dd56a`, `d4953df`, `c04cc39`)**: all four parts of the backend's Maintenance and contractors module have screens. (1) Tenant: Requests list, Report a problem, one request. (2) Landlord: Maintenance list, request page, New request, Settings. (3) Landlord: Contractors, jobs and quotes on the request page. (4) Contractor: portal (Jobs, Quotes), invitation page, no-account email-link page. Each part has its own entry below; the design was approved as mock-ups first each time.
- **Seen working live** (real backend, as the tenant and as the landlord): tenant report, comment; landlord list, request page, private comment, New request form (not submitted), Settings, Contractors list and add, assign a phone-only contractor, take the job back, request a quote, enter a quote, cancel it. **Never seen signed in as a contractor**: Jobs, Quotes, job and quote pages, Accept invitation, a valid email link, any work-file upload, and the tenant pages since the portal frame refactor. Do these first.
- **Before it can be used for real (backend side, from the backend's PROGRESS.md)**: the seven Maintenance migrations on Neon (run on 6 Nov), CORS on the Azure storage account for the browser PUT (photos, video, PDFs), and `Frontend:BaseUrl` on the backend (the invitation and link emails need it).
- **Test data left in the real database**: request WO-0001 (with a tenant comment, a private landlord note, a taken-back job and a cancelled quote) and a phone-only contractor "TEST Contractor". Clean up from the app (Cancel request, Make inactive).
- **Not built**: the landlord's edits to a request (details, title, access) and photos on the request page, the tenant's edit and photo upload after sending, "Ask for another time" (backend not built), a contractor column on the Maintenance list (backend has none), a landlord dashboard Maintenance card, contractor profile details, backend open items (24-month file clean-up, the `events` call for the AI assistant).
- **Next likely work**: test the contractor side with a real contractor account and invitation; then the backend's AI automation plan (Automation module is the backend's next step; frontend waits for its calls and admin settings); Finance module screens still wait for the backend.
- **Notes for whoever continues**: the dev server (Turbopack) can serve a stale copy of a file after a function is added to it: restart it if you see "x is not a function" or "undefined". `package.json` / `package-lock.json` still hold the local-only `heic2any` line and `.claude/launch.json` the `convert4me` entry: leave them out of commits. Shared helpers: `lib/maintenance-call.ts` (requests and action wrapper), `lib/maintenance-upload.ts` (uploads), `components/portal-shell.tsx` (tenant and contractor frame), `components/maintenance-request-actions.tsx` (`useRunner`, `ReasonAction`).

## 2026-11-06 (maintenance, step 4) — Claude (Windows) the contractor's side: portal, invitation page and email-link page (web mock-ups approved first)

- **Portal for a contractor with an account** (`app/contractor/(portal)/**`): same frame as the tenant portal (`components/portal-shell.tsx`, now also used by `app/tenant/layout.tsx`) with a **Jobs / Quotes / Notifications / Profile / Security** sidebar (`contractor-sidebar.tsx`); `/contractor` goes to Jobs. **Jobs** (`/contractor/jobs`, Open / Finished, "Needs your answer" first, emergencies flagged), **one job** (`/contractor/jobs/[id]`: the problem and photos, access, where and who to ask, instructions, **Accept the job / Can't do this job**, Set the visit, Waiting for parts, Parts arrived, Add a note, Mark done, photos and a video of the work, timeline; a finished job shows only a summary, as the backend sends), **Quotes** (`/contractor/quotes`, Open / Closed) and **one quote** (`/contractor/quotes/[id]`: amount in dollars sent as cents, taxes included or extra, note, valid-until day, written quote files, send or change the quote, Can't quote this / Withdraw, Open the job on an accepted quote). Notifications, profile and security reuse the tenant components (the account menu takes a `portal` prop).
- **Invitation page** `/contractor/invite?token=` (public, login-style split layout): "<landlord> invited you", the name on their list and the address it went to; signed out: sign in (comes back here with the token) or create an account; signed in as a contractor: **Accept the invitation** (links the account, opens Jobs); expired and not valid states; signed in as another role: a message, no sign-out. **Email-link page** `/contractor/link?token=` (public, bare frame): one job or quote with the same body as the portal, banner "You opened this from the link in your email. No account needed", 410 shows the backend's message naming the landlord, 404 says "This link is not valid" without a reason or retry. Both pages are `noindex` and send no Referer; the token stays in the address only.
- **Shared code**: `components/contractor-job-view.tsx` and `contractor-quote-view.tsx` take the calls as props (bound server actions: tied to a job id, a quote id or the link token); `contractor-request-parts.tsx`, `work-files.tsx` (upload, list, remove), `quote-fields.tsx` (also now used by the landlord's enter-quote popup), `job-update-dialog.tsx` now takes `onSave`. Data: `lib/contractor-portal-types.ts`, `contractor-portal-api.ts`, `contractor-portal-actions.ts`; `maintenance-call.ts` gained `publicMaintenanceCall` and `runPublicMaintenance`; `maintenance-upload.ts` gained `uploadFiles` and job/quote file limits (job 10 files with one video, quote 3 files with a PDF); `notification-target.ts` opens `/contractor/jobs/<jobId>` or `/contractor/quotes/<quoteId>`; breadcrumbs for the contractor pages.
- **Law and privacy**: the Getting in card says the access times are the tenant's preference and the landlord gives the written notice the law requires (24 hours in Ontario and Manitoba). A contractor never sees a tenant's phone, other contractors' quotes or who else was asked; tenant name and phone only when the landlord ticked the box. The email link is a secret: not stored, not logged by us.
- **Verified**: `tsc` and `eslint` clean, 45 tests pass; as the landlord, `/contractor/link` and `/contractor/invite` with a made-up token show the "not valid" pages, and `/contractor/jobs` sends a landlord to their own portal. **Not seen**: the signed-in contractor portal, the Accept button, the valid link page, work-file upload (needs a contractor account, a real invitation or link, and storage CORS). **Not changed on purpose**: registration (the register page already offers the Contractor role; after confirming the email the contractor opens the invitation email again).
- **Left**: contractor-side profile details (trade, company), landlord's contractor column on the list, the backend's "Ask for another time" flow.

## 2026-11-06 (maintenance, step 3) — Claude (Windows) landlord contractors, jobs and quotes (mock-ups approved first)

- **Contractors** (`/landlord/maintenance/contractors`, a **Contractors** button on the Maintenance list): list with Active / Inactive / All tabs (counts), trade filter and search, a pill for how each works (In the app / Email link / Phone only), trades with a star for the preferred one, job counts; **Add contractor** and **Edit** (`.../new`, `.../[id]`: name, company, several trades with a "Preferred for <trade>" tick, phone, email, Email link or Phone only, private notes; Delete only when the backend says `canDelete`); row buttons **Invite to DomusPRO / Resend invitation** (when `canInvite`) and **Make inactive / Reactivate**. A contractor already in the app keeps that (never a choice in the form).
- **Request page** (`components/contractor-section.tsx`, replaces the placeholder): **Contractor job** card by state (Offered, Accepted with visit or parts line, Declined, Done, Cancelled, "Agreed: $480.00 (taxes extra)" from an accepted quote), **Take the job back**, **Change instructions**, the link line and **Send the link again / Cancel the link** for an email-link contractor, and, for a contractor not in the app, "Enter an update for them": They accepted, Set the visit, Waiting for parts, Parts arrived, Add a note, Mark job done, They can't do it (each only when `job.onBehalf` allows). **Assign contractor** popup (contractors of the request's trade first with the preferred one starred, "Show contractors of other trades", instructions, share tenant name and phone off by default, Already agreed forced on for Phone only), **Request quotes** popup (1 to 5, note), **Quotes** card (amounts and files, **Accept** with the amount shown sent back so a revised quote is refused with `changed` and the page reloads, **Enter / Change their quote**, **They declined**, **Cancel request**, link controls). Money is whole cents shown as Canadian dollars (`formatCents`, `taxWords`, `dollarsToCents` in `lib/maintenance-format.ts`).
- **Files**: `lib/contractor-types.ts`, `contractor-api.ts`, `contractor-actions.ts`; `components/contractor-form.tsx`, `contractor-parts.tsx`, `contractor-row-actions.tsx`, `contractor-picker.tsx`, `contractor-section.tsx`, `assign-contractor-dialog.tsx`, `request-quotes-dialog.tsx`, `quote-dialogs.tsx`, `job-update-dialog.tsx`, `link-controls.tsx`; pages under `app/landlord/maintenance/contractors/**`. `ReasonAction` gained an `optional` flag; `useRunner` reloads the page after a `changed` or `wrong_state` error. Popups reuse `BillingDialog`.
- **Not built (step 3 leftovers)**: contractors' **work files** (photos and video on a job, files on a quote, upload for a contractor not in the app), the contractor column on the maintenance list, an "Ask for another time" flow. The contractor's own side (sign in, jobs, quotes, the email-link pages and the invitation page) is **step 4**: until it exists the emails the backend sends to contractors (`/contractor/invite`, `/contractor/link`) open a 404.
- **Law and privacy**: the tenant's name and phone are shared with a contractor only when the landlord ticks the box (PIPEDA minimisation); quote amounts are never shown to tenants. Emails to contractors are transactional (CASL).
- **Verified live (signed in as the landlord, real backend)**: created a phone-only **TEST Contractor** (Plumbing), assigned it to WO-0001 (job card, timeline "You assigned the job ..., already agreed", status In progress), took the job back (request back to New, the card shows Cancelled), requested a quote, entered a $1.00 quote (Quotes card showed Accept / Change their quote / They declined / Cancel request), then cancelled it. **Not pressed**: Accept, the update buttons (visit, parts, done), Invite, link send (no email contractor was created, to avoid real emails). `tsc` and `eslint` clean, 43 tests pass. **Leftover test data**: TEST Contractor, and the WO-0001 job and quote history.

## 2026-11-06 (maintenance, follow-ups) — Claude (Windows) landlord New request, tenant access fields always visible

- **Owner feedback**: the tenant form's "Add details" button was not good. The "Getting into your unit" fields are now always shown (optional, pre-filled from the last request, with a line saying where they came from); nothing is sent if nothing was remembered or typed.
- **Landlord New request** (`/landlord/maintenance/new`, a **+ New request** button on the list, `?unitId=` pre-selects a unit): property, then a unit or **Common area**; a line says who rents the unit (from `GET requests/form`) or that a common-area request is never seen by tenants; category, place (common-area part when needed), description, urgency (Low to Emergency), optional title (100), photos, and a **Share with the tenants** tick (only when the unit has a lease; the tenants are told). Photos upload through the landlord's own calls. Files: `components/landlord-new-request-form.tsx`, `app/landlord/maintenance/new/page.tsx`, `components/maintenance-place-fields.tsx` (shared with the tenant form), `createRequest` / `getRequestForm` in `lib/landlord-maintenance-api.ts`, actions, types; `lib/maintenance-upload.ts` takes an `Uploader` (tenant or landlord).
- **Backend answers recorded**: a landlord has one contractor list (up to 200); each contractor has several trades with a preferred flag per trade; a request has one open job at a time, or 1 to 5 quote requests; different requests can go to different contractors.
- **Not built**: the landlord's New request has no access-details section (tenants add theirs).
- **Verified**: `tsc` and `eslint` clean, 43 tests pass; the new page loaded signed in as the landlord: unit choice shows "Rented by ...", Common area switches to the "which part of the building" row. **Not pressed**: Create request. **Not seen**: the tenant form change (the browser was signed in as the landlord).

## 2026-11-06 (maintenance, landlord side) — Claude (Windows) landlord Maintenance list, request page and settings (step 2 of 4)

- **Built**: sidebar item **Maintenance**; `/landlord/maintenance` (four tiles from `GET summary`, status chips with counts, property / urgency / category filters, search by WO number or words, sort, paging 20 a page, orange dot for a request not opened yet, filters kept in the page address); `/landlord/maintenance/[id]` (problem and photos, details, access details, tenants, the whole timeline with a tag on lines only some can read, comment box with "Everyone / Contractor and me / Only me", urgency menu, **Mark as done / Cancel / Reopen** each asking for a note the tenants read, all shown only when `permissions` allows; opening an open request marks it Seen and tells the tenants, as the backend does); `/landlord/maintenance/settings` (emergency phone shown to tenants, contact shown to contractors, with live "what they see" previews). `/maintenance/[id]` (the link in the backend's emails) now lands landlords on this page.
- **Files**: `lib/landlord-maintenance-types.ts`, `landlord-maintenance-api.ts`, `landlord-maintenance-actions.ts`, `maintenance-call.ts` (the request helper and action wrapper now shared by the tenant and landlord calls; the tenant `maintenance-api.ts` and `maintenance-actions.ts` use it), additions to `maintenance-format.ts`; `components/maintenance-filters.tsx`, `landlord-request-actions.tsx`, `maintenance-settings-form.tsx`; `ReasonAction` and `useRunner` in `maintenance-request-actions.tsx` are now exported and reused; pages under `app/landlord/maintenance/**`; breadcrumb and tests extended.
- **Design note**: the list uses rows like the tenant list and the Leases page, not the backend mock-up's table.
- **Not built (step 2 leftovers)**: **New request** (the landlord creating one for a unit or common area; needs a unit picker), editing the details, title and access details, adding or removing photos on the request, the contractor column on the list (the backend has none), and the dashboard "Maintenance" card. The Contractor card on the request page is a placeholder until step 3; a request that has a job only shows "A contractor has this job" and its progress line.
- **Verified**: `tsc` and `eslint` clean (only the old `session.ts` warning), 43 tests pass; signed-out requests to the three new pages redirect to login and the dev server logs no errors. **Not seen signed in or against the backend** (the local backend was not running; needs the Maintenance migrations).
- **Next**: step 3, contractors and quotes (the contractor list and invite, Assign contractor, Request quotes, enter and accept a quote, job updates, work files), then step 4, the contractor portal and the email-link pages (`/contractor/invite`, `/contractor/link`).

## 2026-11-06 (maintenance, tenant side) — Claude (Windows) tenant "Requests": list, report a problem, one request (mock-ups approved first)

- **Synced**: frontend and backend (`4d7d4fc`) up to date. New backend since the 11-03 audit: the whole **Maintenance and contractors** module (tenant 13 calls, landlord 45, contractor in the app 13, no-account link 7; handoff and design documents `DomusPRO_Maintenance_*.docx`). The owner lifted guided-coding mode for this task ("write code yourself").
- **Built (tenant, step 1 of 4)**: sidebar item **Requests**; `/tenant/requests` (Open / Done / Cancelled tabs from one list call, "Still not fixed?" on a Done request inside its 30 days); `/tenant/requests/new` (category, place, common-area part, description, emergency box with 911 line and the landlord's emergency phone, up to 8 photos and one video, "already open" warning from `GET similar`, access details remembered from the last request and collapsed behind Change); `/tenant/requests/[id]` (problem, photos, access, the contractor's visit line, timeline written by the server, comment box, Withdraw while New, Still not fixed). `/maintenance/[id]` is the link the backend's emails and notifications use: it sends a tenant to `/tenant/requests/[id]` and a landlord to `/landlord/maintenance/[id]` (**not built yet**, step 2); `notificationHref` opens it for `MaintenanceRequestCreated` and `MaintenanceUpdated`.
- **Files**: `lib/maintenance-types.ts`, `maintenance-api.ts`, `maintenance-actions.ts`, `maintenance-format.ts`, `maintenance-upload.ts`; `components/choice-chips.tsx`, `local-moment.tsx`, `maintenance-photo-picker.tsx`, `maintenance-access-fields.tsx`, `maintenance-report-form.tsx`, `maintenance-request-actions.tsx`; `app/tenant/requests/**`, `app/maintenance/[id]/page.tsx`; edits to `tenant-sidebar.tsx`, `breadcrumb-trail.ts`, `notification-target.ts`; tests `tests/maintenance-format.test.ts` and a breadcrumb case.
- **Rules followed from the handoff**: show a button only when its `permissions` flag is true; show timeline `text` as written; calendar days shown as written (no time-zone shift), moments in the viewer's time zone; a tenant never sees quotes, amounts or contractor contact (only `visit`); description and comment up to 2,000 characters, access notes 300, reason 300.
- **Law**: the Permission to enter choice says it is only a preference and does not replace the written notice a landlord must give before entering (24 hours in Ontario and Manitoba, except in an emergency); the request page repeats that under a planned visit. Photo help text warns that the landlord and contractors can see them (PIPEDA). **Please confirm the wording.**
- **Verified**: `tsc` clean, `eslint` clean (only the old `session.ts` warning), 41 tests pass; signed-out requests to `/tenant/requests` and `/maintenance/12` redirect to login and the dev server logs no errors. **Not seen signed in, not exercised against the backend**: the local backend was not running, and photo upload needs the Maintenance migrations on the database and CORS on the storage account (backend note).
- **Not built**: tenant editing of a New request and of the access details after sending (`PUT {id}`, `PUT {id}/access`), adding photos from the request page, removing a photo, "Ask for another time" (backend not built). **Next**: step 2, the landlord's Maintenance list and request page (mock-ups approved), then contractors and quotes, then the contractor portal and email-link pages.

## 2026-10-30 — review, no code changes — local diagnosis

- **Reviewed current state**: the app builds successfully (`npm run build` passes), and `eslint` is effectively clean aside from one warning in [lib/session.ts](C:\Users\dina\OneDrive\Documents\Hardeep Projects\Rent Management Front-End\lib\session.ts) for an unused variable. There is no compile-time crash in the repo right now.
- **Actual issue**: the project is not functionally complete; the shared handoff notes in [PROGRESS.md](C:\Users\dina\OneDrive\Documents\Hardeep%20Projects\Rent%20Management%20Front-End/PROGRESS.md) explicitly call out that several backend features and finance screens were designed but not actually built or wired. The app also still contains placeholder/coming-soon areas like [app/contractor/page.tsx](C:\Users\dina\OneDrive\Documents\Hardeep%20Projects\Rent%20Management%20Front-End/app/contractor/page.tsx).
- **Environment risk**: auth and API calls depend on `BACKEND_API_URL` and `SESSION_SECRET`, and the app throws immediately if the session secret is missing in [lib/session.ts](C:\Users\dina\OneDrive\Documents\Hardeep%20Projects\Rent%20Management%20Front-End/lib/session.ts). On a fresh machine or deployment without the proper env values, the app fails at runtime even though it compiles.
- **Current decision**: no code patching for this pass; the main problem is incomplete backend integration and environment configuration rather than a broken Next.js build.

## Shared agent handoff protocol

Codex and Claude use this file as the project handoff, across both computers.

- At the start of every session: run `git pull`, then read this file before making changes.
- Before ending meaningful work: add a dated entry describing what changed, what was verified,
  the current decision/state, and the exact next step.
- Keep entries factual and concise; record blockers or questions explicitly rather than guessing.
- Commit and push the entry with its related work so the other agent and machine can see it.
- This file is the shared source of truth; conversation memory and local uncommitted changes are
  not assumed to be available to the other agent.
- **Canadian & Provincial Tenancy Law Compliance (Federal, Ontario, Manitoba)**: Whenever proposing
  or adding any feature (leases, deposits, rent increases, late fees, notices, tenant screening,
  privacy), check and advise on compliance with Canadian Federal law (PIPEDA, CASL), Ontario RTA /
  LTB regulations, and Manitoba Residential Tenancies Act / RTB regulations.

## 2026-11-03 (navigation) — Claude (Windows) Back button and breadcrumbs on nested pages

- **Owner request**: navigation was not easy. Nested pages in the landlord and tenant portals now have a **Back** button (to the parent page) at the top of the page content (it was first built as breadcrumbs in the top bar; the owner asked for the Back button only, in the content). Pages reached from menus (Billing, Settings, Profile, Notifications) go back to the Dashboard. The trail is worked out from the page address (`lib/breadcrumb-trail.ts` + `tests/breadcrumb-trail.test.ts`): units sit under their property, leases (`/landlord/tenancies/<id>`) and lease documents under **Leases**, reminder settings under Renewals, tenant documents under Documents. Top-level pages (Dashboard, Billing, Settings, lists) show nothing. `components/back-button.tsx` sits above the page content in the landlord and tenant layouts and reads "Back" (to the Dashboard) or "Back to Properties" / "Back to Property" / "Back to Unit" / "Back to Leases"; the parent label is generic because the parent's name is not known on the child page.
- **Verified**: `tsc` and `eslint` clean, tests pass. **Not seen live yet.**

## 2026-11-03 (settings and header) — Claude (Windows) plan badge in the top bar, plan details and Manage subscription moved to Settings

- **Owner request**: Manage subscription and plan details belong under Settings, not the Billing page or the sidebar, and the top-right "Landlord" label should show the plan.
- **Top bar** (`components/account-menu.tsx`, `lib/header-plan.ts`, `app/landlord/layout.tsx`): the "Landlord" badge stays alone (the raised plan tag looked wrong); the plan is a chip under the logo in the sidebar (orange "Pro plan" / "Max plan" with a crown; grey "Free plan" with an Upgrade link), linking to Settings. The property page's Edit button moved from the top bar into the property card ("Edit property", replacing the old Back button). The Upgrade button shows only on the free plan; the menu shows "<role> · <plan> plan".
- **Sidebar**: the plan card at the bottom is removed (both the Upgrade and Your plan cards).
- **Settings** (`app/landlord/settings/page.tsx`): new **Plan and billing** section (`#subscription`): the status banner (trial, ends, booked change, payment failed), the plan summary card (`components/plan-summary-card.tsx`, shared with Billing; `lib/plan-summary.ts`), laid out the way other products do it (checked with the owner's request "check how other companies do": plan summary first, payment and invoices next, cancellation last and easy to find, never hidden in a menu): (1) the plan card with a **Change plan** button inside its footer (**See plans** on the free plan); (2) **Payment method and invoices** card with a Manage card and invoices button (opens Stripe's page; the backend sends no card brand or last four digits, so none are shown); (3) **Cancel subscription** card last: "You keep <plan> until <date>, then move to the free plan", the refund-window sentence, and a red-outlined Cancel plan or refund button (the cancel popup and the receipt card are unchanged). Files: `components/settings/manage-subscription.tsx`, `components/plan-summary-card.tsx` (new `footer` slot), `app/landlord/settings/page.tsx`. Security settings stay below.
- **Billing page**: the Manage subscription box and the cancel popup are gone from it; the free-plan card shows "Cancel in Settings" to a paying landlord; the payment-failed banner links to Settings.
- **Verified**: `tsc` and `eslint` clean, 26 tests pass. **Not seen live yet**: the badge, the Settings section and the cancel flow from Settings.

## 2026-11-03 (receipt and sidebar) — Claude (Windows) receipt card after a plan change, Manage subscription box, sidebar plan card (mock-up approved first)

- **Receipt card** (`components/billing-receipt.tsx`, content built by `lib/billing-receipt.ts` + `tests/billing-receipt.test.ts`): after a switch or a cancellation the Billing page shows a card at the top (stays until Done or X, survives the page reload): upgrade now (Before, Now, New price, credit for unused days, remaining days, **Charged today**, next payment, refund-policy line), downgrade booked (Keep <plan> button), cancelled at period end (Undo cancel button), cancelled with refund. `POST /billing/change` now returns its figures to the frontend (`changeBillingPlan` / `changeAction` return `BillingChangeResult`). The receipt has **no Cancel and refund button**: that lives under **Manage subscription** (new box in `components/billing-plans.tsx`: Update card, Cancel plan or refund, with the refund-window sentence).
- **Sidebar** (`components/landlord-sidebar.tsx`, `lib/sidebar-plan.ts`, `app/landlord/layout.tsx`): a landlord on a paid plan no longer sees "Upgrade to Pro"; the card now shows "Your plan", the plan name, the first usage bar (for example Properties 2 of 5) and a **Manage subscription** link. The free plan keeps the Upgrade card. Any failure reading the plan shows the Upgrade card.
- **Backend items for later**: the billing email's logo does not load (broken image); the email writes dates as "3 December 2026" while the app writes "Dec 3, 2026"; the cancel result has no card or arrival-time details, so the receipt does not show them.
- **Verified**: `tsc` and `eslint` clean, 26 tests pass. **Not seen live yet**: the paid-plan sidebar card and the receipt (need a paying landlord signed in).

## 2026-11-03 (pricing and landing) — Claude (Windows) public pricing page, the same plan cards in the Billing page, footers pinned, new landing page built but NOT live (mock-ups approved first)

- **Pricing** (`/pricing`, `app/(marketing)/pricing/page.tsx`, `components/pricing/*`): Monthly/Yearly switch, three plan cards (Pro dark and "Most popular"), monthly view shows "Save $X with yearly" (a button that switches to yearly), yearly view shows the monthly equivalent ($18.33) with "Billed yearly at $220", an **AI assistant tasks** panel (allowance rings 10 / 200 / 1,000 a month; **the landlord approves every action, the AI only prepares drafts**, so there is no autopilot) and a **Compare all features** bar that opens the full table. Buttons go to `/register?plan=pro&interval=year`; the register page shows the chosen plan (`components/pricing/chosen-plan-note.tsx`, information only: the trial is started from Billing after sign-in). Header has a Pricing link; sitemap lists `/pricing`.
- **Same design inside the landlord portal**: `components/billing-plans.tsx` now uses the same `PlanCard`, toggle, AI panel and comparison, keeping the real buttons (Stripe checkout with the trial, Switch popup with the cost preview, Cancel popup, Update card). Shared code: `components/pricing/plan-card.tsx`, `interval-toggle.tsx`, `ai-section.tsx`, `plan-comparison.tsx`, `icons.tsx`; `lib/pricing-math.ts` (+ test).
- **PLACEHOLDERS**: every plan difference except properties and units, the AI allowances and the AI mode names live in ONE file, `lib/pricing-content.ts` (tagline, highlights, feature table, AI tiers); replace them with the real differences when decided. The public page's names and prices are in `lib/pricing-public.ts` because the backend has no public plans call yet (keep them in step with the admin Plans screen). Law: an approved AI draft that goes out as email or text still needs CASL consent and an unsubscribe link; tenant data sent to an AI provider needs a PIPEDA mention; AI must not send Ontario or Manitoba notices without the landlord using the mandatory form and notice period.
- **Footers**: pinned to the bottom of the window whatever the page height: landlord, tenant and contractor layouts (phone layout is now a column), the marketing layout, and the admin console (which got a small footer).
- **New landing page, hidden**: built at `/landing-preview` (`app/(marketing)/landing-preview/page.tsx`, `components/landing/*`, motion in `app/globals.css`); not linked, `noindex`. The live home page `/` is unchanged. **To go live**: move the preview page's content into `app/(marketing)/page.tsx` (and delete the preview folder). Only real features are shown, "Rent and expenses" is marked Coming soon; the line "Ontario and Manitoba lease rules built in" should be confirmed before it goes live.
- **Verified**: `tsc` and `eslint` clean, 20 tests pass; the pricing and preview pages viewed locally (phone width).

## 2026-11-03 (trial) — Claude (Windows) free trial is now one calendar month

- **Backend** (`c4abc72`): `Stripe:TrialDays` replaced by `Stripe:TrialMonths` (default 1); a new landlord's trial ends the same day of the next month (3 Nov to 3 Dec). `GET /billing` returns `trialMonths` and still `trialDays` (28 to 31, for older screens).
- **Frontend**: the Billing page reads `trialMonths` and says "Start 1-month free trial" and "1 month free, then $20.00/mo" (`lib/billing-offer.ts` `trialLength`, `components/billing-plans.tsx`, `lib/types.ts`, tests updated). **Live check (before this change)**: a new landlord's Stripe checkout showed 30 days free, then CA$20.00 a month from Dec 2, with the email prefilled; monthly and yearly both worked.

## 2026-11-03 (part 3 and 4) — Claude (Windows) Billing page rebuilt for switching, cancelling and yearly; admin yearly price and Refund card (mock-ups approved first)

- **Backend** (`135f4af`, `dbd096b`): checkout takes `interval` (month or year) and answers 409 `has_subscription` for a landlord who already pays; `POST /billing/change-preview` and `/change` switch plan in place (upgrade now with proration and the difference charged to the saved card, 402 `payment_failed` if it fails; a lower plan waits for the end of the period unless timing is now; a booked change is dropped with `/pending-change/cancel`); `GET /billing/cancel-options`, `POST /cancel { refund }` (refund only within 7 days of the last payment, cancels now), `/cancel/undo`; `POST /billing/payment-method` (Stripe card page); `GET /billing` also returns `interval`, `cancelAtPeriodEnd`, `pendingPackageId`, `pendingChangeAt`, `refundWindowDays`. Admin: `PUT .../stripe-price` takes a yearly price too (empty string removes it), `GET .../billing/last-payment`, `POST .../billing/refund` (permission `billing.refund`, audited, emails the landlord). A limited custom price keeps only its remaining months on a plan change. **Migration `YearlyPricesAndBillingState` must be applied to Neon.**
- **Landlord Billing page** (`app/landlord/billing/page.tsx`): `components/billing-banner.tsx` (trial running, plan ends with Undo cancel, lower plan booked with Keep my plan, payment failed); `components/billing-plans.tsx` rewritten (monthly/yearly toggle, one card per plan; no paid plan -> Stripe checkout with the trial; paying -> Switch popup; a free plan while paying -> Cancel popup; Update card and Cancel plan links); `billing-switch-dialog.tsx` (cost preview from the backend: credit, charge, due today, next payment, now or end of period) and `billing-cancel-dialog.tsx` (end of period, or refund now inside the window; a trial just ends); shared frame and rows in `billing-dialog.tsx`; money and dates in `lib/billing-format.ts`; calls in `lib/billing-api.ts` / `billing-actions.ts`; types in `lib/types.ts`. The old preview-and-confirm flow for free plans was removed (the backend now treats a move to a free plan as a cancellation).
- **Admin**: the Stripe price popup now has monthly and yearly fields (an empty box leaves a price as it is; a tick removes yearly); new **Refund** card on the landlord page (`components/console/refund-card.tsx`: last payment, Issue refund with amount, "also cancel their plan" and a required note, only with `billing.refund`). Files: `admin/lib/price-api.ts`, `price-actions.ts`, `permissions.ts`, `types.ts`, `stripe-price-button.tsx`.
- **Yearly price on the plan list** (backend `9df1d73`, migration `YearlyPriceAmount` must be applied to Neon): `GET /subscription/packages` now returns `yearlyPrice` and `yearlySavings` per plan (null when not sold yearly), so the Billing page shows the Monthly/Yearly toggle and a "Save $X a year" line on yearly cards. The same fields can serve the pricing page.
- **Verified**: `tsc` and `eslint` clean in both apps, 17 tests pass. **Not exercised live**: switching, cancelling, refund, yearly checkout (needs the backend deployed with the migration and a paying test landlord).

## 2026-11-03 — Claude (Windows) Stripe part 2 on the frontend: Stripe price per plan, custom price per landlord, trial and offer on Billing (mock-ups approved first)

- **Backend** (`61d568e`, `2f4841e`): checkout is now a Stripe Checkout Session; trial only once per landlord (a plan change during a trial keeps the end date); a plan holds a Stripe **Price id**; admins can give one landlord a custom price (fixed monthly amount or percent off, for N months or as long as they stay; permission `billing.price_override`, in no default role). **The Payments migration `CheckoutSessionsAndPriceOverrides` must be applied to Neon before that backend is deployed.**
- **Admin** (`admin/`): the plan card's **Billing link** popup is replaced by **Stripe price** (`components/console/stripe-price-button.tsx`; shows the saved price read from `GET .../billing-link`, saves with `PUT .../stripe-price`; an older payment link is mentioned if the plan still uses one). New **Custom price** card on the landlord page (`price-overrides-manager.tsx`: list with status In use / Offered / Removed, Give custom price and Remove popups; buttons only with `billing.price_override`, hidden while one is live). Files: `lib/price-api.ts`, `lib/price-actions.ts`, `lib/permissions.ts`, `lib/types.ts`; `useSubmit` and `Footer` in `overrides-manager.tsx` are now exported and reused.
- **Landlord** Billing page: each paid plan shows the offer line ("30 days free, then $20.00/mo", or the custom price), only while the landlord is `trialEligible`; `?checkout=cancelled` shows "You didn't complete the payment". Files: `lib/billing-offer.ts` (+ `tests/billing-offer.test.ts`), `components/billing-plans.tsx`, `app/landlord/billing/page.tsx`, `lib/types.ts` (`MyBilling` gains `trialEligible`, `trialDays`, `priceOverride`).
- **Open**: the backend applies a fixed custom amount to whichever paid plan is chosen (Pro and Max cost the same); confirm that is intended. Admin staff need `billing.price_override` added in the Roles screen (SuperAdmin has every permission). The public pricing page still waits on a public plans endpoint or hard-coded plans.
- **Verified**: `tsc` and `eslint` clean in both apps, 15 tests pass. **Not exercised live**: needs the backend deployed with the migration, a Stripe Price id saved on each plan, and a landlord to pay.

## 2026-11-02 (live test) — Claude (Windows) Stripe billing tested live; trial and per-customer price decisions

- **Live result**: pay-with-Stripe worked end to end on the live site (Azure backend, Stripe test mode): Stripe webhook destination added (`checkout.session.completed` and the three `customer.subscription.*` events), both delivered 200, the plan changed to Pro and the admin console shows the landlord on Pro ("Upgraded Basic v1 to Pro v1 by system"). The admin Plans page shows the Billing link button on Pro and Max only.
- **Stripe settings changed (test mode, by the agent)**: both payment links now have a 30-day free trial and redirect to `/landlord/billing?checkout=done` (the link ids and URLs did not change). Max's live checkout reads "30 days free, then CA$49.00 per month".
- **Backend gap found and fixed by the backend team**: `customer.subscription.created` arriving before the checkout event was marked applied and its renewal date lost; the backend now answers 409 for a fresh `created` event with no billing row so Stripe retries. Landlord 18's own event is still marked applied (needs its `AppliedAt` cleared and a resend after deploy), so that landlord has no renewal date yet.
- **Open decisions** (owner asked for both): (1) trial only once per landlord, on the first paid plan, none when switching between paid plans; (2) an admin giving one customer a different price. Recommended answer to both: the backend creates the Stripe Checkout Session itself (instead of fixed payment links), choosing trial or no trial and the price per landlord; see the backend note. The admin Billing link popup would then change to a Stripe price id per plan.
- **Not tested**: switching plans while on a paid plan, cancelling, a failed payment, the old test subscription `sub_1UXNm...` still active in Stripe (cancel by hand).

## 2026-11-02 — Claude (Windows) Stripe billing wired: checkout on the landlord Billing page, billing link in admin (mock-up approved first)

- **Synced**: frontend and backend (`e18ba35`) both up to date. New backend since the last audit: Stripe Payment Links billing (`0499930`), refresh-token 30 s grace (`e18ba35`, no frontend change), SMTP sender (config only).
- **Landlord** (`lib/billing-api.ts`, `billing-actions.ts`, `components/billing-plans.tsx`, `checkout-watcher.tsx`, `app/landlord/billing/page.tsx`): `GET /billing` shows the trial end / renewal / past-due line under the plan; a paid plan's button is now **Pay with Stripe** (`POST /billing/checkout`, then the browser goes to the returned https address); the backend's checkout errors (409, 404 no_checkout, 422 over_limits with the violations) show as messages; `changeMyPlan` maps 402 `payment_required`. Free plans keep the preview-and-confirm flow. After Stripe returns with `?checkout=done` the page refreshes every 3 s (up to 10 times) until the Stripe subscription appears.
- **Admin** (`admin/lib/package-api.ts`, `package-actions.ts`, `components/console/billing-link-button.tsx`, plans page): a **Billing link** button on each paid plan card opens a popup with the two required fields (Stripe link address, `plink_` id); `PUT /admin/packages/{id}/billing-link`. The backend cannot return the saved link, so the form starts empty.
- **To do outside the code**: in the Stripe dashboard set each payment link's "after payment" redirect to `<site>/landlord/billing?checkout=done`; apply the Payments migration on Neon and `Payments/stripe_sandbox_setup.sql`; save both links in admin.
- **Verified**: `tsc` and `eslint` clean in the root app and `admin/`. **Not exercised**: checkout, the webhook and the admin save (need Stripe test mode and the migrated database).
- **Law**: card details stay on Stripe's hosted page (PIPEDA: name Stripe as a processor in the privacy policy). Trials end in an automatic paid renewal, so the page states the trial end and the price after it; confirm consumer-protection wording if individuals can sign up.

## 2026-11-01 (config) — Claude (Windows) environment checks, one request helper setting, first tests (from a Copilot suggestion, reviewed)
- `lib/env.ts`: `backendUrl()` and `sessionSecret()` check `BACKEND_API_URL` / `SESSION_SECRET` when first used and fail with a clear
  message that never prints the value. Production needs https and a 32+ character, non-placeholder secret. Every direct
  `process.env.BACKEND_API_URL` read (13 files) now goes through `backendUrl()`; `lib/session.ts` uses `sessionSecret()`.
- `backendFetch` (lib/api-client.ts) now times out after 30 seconds. Other files still call `fetch` themselves for pre-login routes
  (login, register, invite, 2FA, password reset); they use the checked URL but not yet the shared timeout/error handling.
- Added `.env.example` (and un-ignored it), a README Setup section, Vitest 3 (v5 needs a newer @types/node), `npm test`, and 9 tests
  in `tests/` for the env checks and the request helper. Screen-level loading/error tests and a backend health check are not done.
- Note for commits: `package.json` / `package-lock.json` still contain the held `heic2any` line next to the new `vitest` entries.

## 2026-11-01 (screenshots) — Claude (Windows) the backend team's screenshots: lease form and reminder settings brought in line (our own design kept)

- **Screenshots reviewed** (9 photos from the backend team): tenant Rent page, lease details popup, Add an expense and Review a contractor invoice, Money > Reports and Expenses, a handoff checklist for online signing, the Settings > Leases reminder settings page, and a "what remains" checklist (database check, deploy, add `leases.renewal_reminders` to the catalogue and paid plans, `Frontend:BaseUrl` and Firebase key, test with Run now on the Jobs screen, Winnipeg time zone). The Money screens (tenant rent and receipts, expenses, contractor invoices, reports with a CRA T776 year-end PDF/CSV, proposed `GET /expenses`, `POST /invoices/{id}/approve`, `GET /reports/summary`, `GET /reports/year-end`) are **designs for a Finance module the backend has not built**, so nothing is wired.
- **Lease form** (`components/lease-form.tsx`): extra charges can now have optional **start and end dates** (the backend always supported `StartsOn`/`EndsOn`; the form sent null), an end before the start blocks saving; **"Total each month with the rent"** (quarterly and yearly charges averaged; `monthlyTotal` in `lib/lease-format.ts`); the utility wording explainer. The read-only terms (`lease-terms.tsx`) show the charge dates and the total, and the tenant's My lease card shows "Total each month".
- **Reminder settings** (`components/reminder-settings-form.tsx`) rebuilt after the backend's design: on/off switch, Delivery methods and Notice period cards, **When to remind me** with a timeline and three groups (planning before the notice date, on the notice date, after it) of day chips, optional 180 and 14, **custom days 1 to 365** (the backend accepts up to 8 reminders of any day, the first version only offered five fixed ones), a count "N of 8", overdue-alert option, and a **Preview** (Email / Phone tabs, an example) with the "reminder only, check your province's rules" note.
- **Verified**: `tsc` and `eslint` clean, the changed pages compile with no server errors. **Not seen**: the landlord pages (the browser is signed in as the tenant) and saving the new reminder settings (needs a plan with the feature).

## 2026-11-01 (audit) — Claude (Windows) backend vs frontend: what is still missing

- **Audit** (backend at `c9ceb26`, no newer commits; 167 routes listed from the controllers, each checked against the landlord/tenant app and `admin/`): every route has a screen or call except `POST /notifications/device-token`, which is the mobile app's push registration (not needed on the web). Admin routes all used (including the landlord plan history and the document province switch).
- **Provided by the backend but not shown, now built**: (1) the Downloads list on the landlord and tenant document pages now comes from `GET /documents/{id}/downloads` (`lib/document-format.ts` `downloadLabel`, `downloadHref`), so it also lists the landlord's signed scan (which a tenant prints to sign), a tenant's own scans and accepted scans, not only the original, print copy and final copy; (2) the landlord document page has an **Online signing** card that says whether online signing is available for the lease and why not (`doc.onlineSigning`, `doc.province`).
- **Left alone on purpose**: the renewal decision's optional `effectiveFrom` (the backend applies month to month at once even for a later date, so a date field would mislead).
- **Verified**: `tsc` and `eslint` clean; the tenant document page now lists "The landlord's signed copy (scan)" on the real document. **Not seen**: the landlord page (the browser is signed in as the tenant).

## 2026-11-01 — Claude (Windows) tenant home rebuilt in the landlord dashboard style; first look at the tenant side live

- **Tenant home** (`app/tenant/page.tsx`, `components/tenant-dashboard-cards.tsx`): greeting "Hello <name>," with a Documents button, the amber "lease waiting for your signature" banner, four number tiles (**Homes**, **Monthly rent** from the leases' agreed rent, **Next rent due** from the due day, **To sign**; the same `StatTile` as the landlord dashboard), then **My home** and **My lease** cards on the left, and on the right a **Documents** card (newest four, "Needs your signature" / "You signed"), **Your landlord** (each landlord once, mailto link), **Rent and payments** (coming soon) and Quick links. The rent shown is the agreed lease rent, not the unit's asking price.
- **Seen live as the tenant** (the owner signed in as the tenant in the pane): banner, tiles ($1,450.00, Nov 1, 1 to sign), cards and the signing page with the 3-page viewer all render. The lease history on the landlord side showed "Opened · Hardeep Singh". **Not done by the agent**: signing, the paper upload, the landlord's accept or reject and the final PDF.
- **Tenant portal now has the landlord's shell** (owner: "same sidebar and organize everything"): the shared sidebar was split out as `components/app-sidebar.tsx` (items + optional footer); `landlord-sidebar.tsx` is now a thin wrapper (menu entries and the Upgrade card; it no longer takes an `email` prop) and the new `components/tenant-sidebar.tsx` gives the tenant **Dashboard, My home, Documents, Notifications, Profile, Security**. `app/tenant/layout.tsx` uses the same grid, top bar (bell and account menu), drawer on phones and footer as `app/landlord/layout.tsx`. The old top-header layout and the Quick links card (`tenant-quick-links.tsx`, deleted) are gone because the sidebar covers them.
- **Organised**: the dashboard is now a summary (tiles; **My home** list with rent and a Details link; **Documents**; **Your landlord**; **Rent and payments** coming soon). The full homes, lease terms and past homes moved to the new **`/tenant/home`** page.
- **Fixed**: the Read step said "before you can sign online" even when only paper is offered; it now says "Read the lease before you sign it on paper."
- **Data note**: the owner's tenant account has two active leases for the same unit (Maple Street Duplex, Full house), so that home shows twice; looks like leftover test data.
- **Verified**: `tsc` and `eslint` clean.

## 2026-10-31 (admin) — Claude (Windows) admin Catalog suggests the two features the backend already checks

- **Why**: online signing stayed off and the tenant could not tell why. The backend does not create the plan features `documents.online_signing` and `leases.renewal_reminders`; the admin had to know and type their keys.
- **Built**: on `/catalog` in `admin/`, a box "Features the system already checks for" lists each of the two that the catalog does not have yet, with an **Add** button that opens the Add feature popup pre-filled (key, name, description); the admin presses Save, then gives the feature to a plan (Plans, New version) or one landlord (override on the landlord page), and switches the province on under Documents. File: `admin/components/console/catalog-manager.tsx` (`SUGGESTED_FEATURES`; add new backend feature keys there).
- **Verified**: `tsc` and `eslint` clean in `admin/`; the box shows on the real catalog (it has no features yet). **Not pressed**: Add and Save (they change real catalog data).

## 2026-10-31 (link fix) — Claude (Windows) the link in lease emails opened a 404

- **Found by the owner**: the "lease sent" email links to `{site}/documents/1`, which did not exist (our pages are `/landlord/documents/[id]` and `/tenant/documents/[id]`). The backend builds the link in `Documents/Application/DocumentNotifier.cs` as `Frontend:BaseUrl` + `Documents:DocumentLinkPath` (default `/documents`) + `/{id}`, and puts `{ documentId }` in the notification data.
- **Fix (frontend only)**: new `app/documents/[id]/page.tsx` sends a signed-in tenant to `/tenant/documents/[id]`, a landlord to `/landlord/documents/[id]`, and a signed-out visitor to `/login?redirect=/documents/[id]` so they land on it after signing in; a non-numeric id goes to the person's home. `lib/notification-target.ts` now opens `/documents/[id]` for any notification whose data has a `documentId`.
- **Verified**: a signed-in landlord opening `/documents/1` lands on the landlord document page; `tsc` and `eslint` clean. The signed-out redirect also works (307 to `/login?redirect=%2Fdocuments%2F1`). **Not seen**: the tenant redirect. **Deploy note**: the live site (rentmanagement-liard.vercel.app) only gets this after the push is deployed, and it also needs `Frontend:BaseUrl` set on the backend (it is, since the link was produced).

## 2026-10-31 (parked) — Address autofill: decided to leave it for now

- **Request**: autofill addresses from an official Canadian source in every address form (street, city, province, postal code), with every field still editable. Only the New property and Edit property forms ask for an address today.
- **Options found** (none free for a commercial product): Canada Post AddressComplete (official; 14-day trial with 100 lookups a day, then paid from about $35 a month for 300 lookups, roughly 4 to 7.5 cents a lookup); Geoapify (OpenStreetMap data; free tier listed at 3,000 credits a day, commercial terms unclear, key from its dashboard, about $59 a month paid); geocoder.ca (free non-commercial only); Statistics Canada Open Database of Addresses (free open data, but a file we would have to host and search ourselves). The OpenStreetMap account does not give an API key, and the public OpenStreetMap server forbids autocomplete.
- **Owner decision**: leave it for now; the forms stay manual. **If resumed**: build a reusable address field with a swappable lookup, the key only on the server in `.env.local` (not committed), manual entry when no key is set, and mention the lookup in the privacy policy (PIPEDA).

## 2026-10-31 (later) — Claude (Windows) lease renewals, landlord side (mock-ups approved first)

- **Built**: sidebar item **Renewals** and `/landlord/renewals` (next 90 / 180 / 365 days; unit, tenant, end date and days left, "tell them by" date, status pill Upcoming / Due now / Overdue / the decision, **Decide** or **Change** and **Open**); **decision popup** (`components/renewal-dialog.tsx`: offer a renewal, continue month to month, not renewing, no decision; a warning that it only records a plan and sends no notice, with the Ontario note; notice period 14 to 365 days; snooze 7 / 14 / 30 days and Resume); a **Renewal card** on the lease page (term ends, notice period, tell-them-by date, plan; or "continues month to month since...") and a **Renewals card** on the dashboard (overdue first). Backend: `GET /tenancies/renewals`, `POST {id}/renewal-decision`, `POST {id}/reminder-snooze`, `PUT {id}/renewal-notice`, and the `renewal` block of `GET /tenancies/{id}`. Files: `lib/tenancy-api.ts`, `lib/renewal-actions.ts`, `lib/tenancy-types.ts`, `components/renewal-dialog.tsx`, `renewal-parts.tsx`, `app/landlord/renewals/page.tsx`, `components/dashboard-cards.tsx`.
- **Also fixed**: a lease the landlord has already signed (not yet sent) said "Waiting for your signature"; it now says **Ready to send** (`statusFor` in `lib/document-format.ts`), and the dashboard card says "Send to tenants".
- **Law**: "Not renewing" only records a plan. The owner was asked to confirm the Ontario wording (a fixed term normally continues as month to month unless a valid notice and grounds apply) and the Manitoba rules with the RTB; the option was kept with that warning.
- **Reminder settings page built (same day)**: `/landlord/renewals/settings` (a **Reminder settings** button on the Renewals page): remind on or off, by email and/or in the app, usual notice period (14 to 365 days), which days before the end to remind on (120 / 90 / 60 / 30 / 7), and an overdue alert. On a plan without the feature `leases.renewal_reminders` the form is shown locked with a link to Billing (`available: false`); saving needs the feature (the backend answers 403 `feature_not_included`). Files: `lib/reminder-api.ts`, `lib/reminder-actions.ts`, `components/reminder-settings-form.tsx`, `app/landlord/renewals/settings/page.tsx`. Verified on the owner's Free plan: shows locked with the defaults. **Saving is untested** (needs a plan with the feature).
- **To switch the paid features on** (no code needed; the backend does not seed them): in the admin console go to **Catalog**, **Add feature** `documents.online_signing` ("Online signing") and `leases.renewal_reminders` ("Renewal reminders"); then **Plans**, give them to the plan(s) through **New version**, or grant one landlord an override on the landlord page. Also switch the province on at **Documents**.
- **Not built**: the dialog does not send `effectiveFrom` (the backend uses the old end date).
- **Verified**: `tsc` and `eslint` clean; the Renewals page, dashboard and lease page load on the real backend. All three of the owner's leases are month to month, so the list is empty and the decision popup, snooze and notice period were **not exercised**. To try it, give a lease a fixed term with an end date on its Edit lease details page.
- **Dev note**: after adding a function to an existing file the Turbopack dev server kept a stale copy ("listRenewals is not a function"); restarting the dev server fixed it.

## 2026-10-31 (waiting) — Open question sent to the backend team, waiting for their reply

- **Sent by the owner to the backend team (reply pending)**: (1) `PUT /tenancies/{id}/lease-details` overwrites the lease terms with no history, so a signed lease can be edited and the earlier values are only in the document's `termsSnapshot`; request: a history table and a read call (for example `GET /tenancies/{id}/lease-details/history`), plus optionally an audit entry or blocking edits once a document is signed. (2) Changing a fixed-term end date silently resets the renewal decision to Pending (clears decided date, snooze, notice period); request: confirm it is intended and return a flag such as `renewalReset` so the screen can tell the landlord.
- **Until they answer**: the app only warns (see the warnings entry below); nothing is blocked and no history screen is built. **Next step when they reply**: build a "Terms history" view on the lease page if the history call is added, and show a notice when `renewalReset` is true.

## 2026-10-31 — Claude (Windows) lease terms now show on the lease document, with changes flagged and a Replace the PDF action (owner: "make sure edited terms reflect on the lease document")

- **How it works with the backend**: the terms are saved with the document (`termsSnapshot`) at the moment the lease is **sent**, so terms edited before sending go into the snapshot automatically. The PDF itself is an uploaded file and cannot be edited by the app.
- **Document page** (`/landlord/documents/[id]`): new **Lease terms** card (`components/document-terms-card.tsx`): before sending it shows the lease's current terms ("saved with the lease when you send it", with **Change terms**); after sending it shows the terms the lease was sent with and lists every difference from the lease's current terms ("Monthly rent: was $1,450.00, now $1,500.00"), advising to withdraw and resend if the agreement changed. Helpers: `lib/lease-snapshot.ts` (`parseSnapshot` reads the backend's JSON whatever its capitalisation, `diffTerms`, `snapshotAsDetails`).
- **Replace the PDF** (new card on the document page, shown while the lease is not finished): uploads a new version through `POST /documents/{id}/versions/upload-url` and `/versions`; the backend resets the lease to waiting for the landlord, earlier signatures stop counting and tenants it was sent to are told. `newVersionUploadUrl` and `replaceDocumentFile` in `lib/document-api.ts`, `versionUploadUrlAction` and `replaceFileAction` in `lib/document-actions.ts`.
- **Warning whenever terms are edited** (owner request, same day): `LeaseForm` takes a `warning` (amber box above the form, optional "I understand" tick that must be ticked before saving). On `/landlord/tenancies/[id]/edit` it depends on the lease document: **sent** (waiting for tenants, signed or expired): "keeps the terms it was sent with... withdraw and send a new one" and the tick is required; **unsent draft**: "update the lease PDF after changing the terms... use Replace the PDF"; **no document yet**: "the lease PDF must match these terms". The **Change terms** editor inside the Add lease stepper shows "Your lease PDF must match these terms" and asks to confirm again after saving.
- **After saving terms** on the lease page, if a lease document is still unsent, a note links to it to replace the PDF if needed.
- **Verified**: `tsc` and `eslint` clean; the terms card and the Replace the PDF card render on the real document. **Not exercised**: the changes list (nothing sent) and uploading a new version (it would reset the landlord's signature on the test lease).

## 2026-10-30 (late night) — Claude (Windows) guides on the signing steps and a warning for edited terms after sending

- **Signing flow** (`components/signing-flow.tsx`, used by landlord and tenant): each of Read lease, Agree, Sign and Confirm now uses `StepLayout` with a "What to do" guide beside it (icon, title, one-line intro; the Sign guide changes with the chosen way: draw, type or paper; paper skips the code step text).
- **Warning**: `/landlord/tenancies/[id]` and its `/edit` page show an amber note when a lease has been sent for signing (status waiting for tenants, fully signed or expired): the lease keeps the terms it was sent with, so changing the terms does not change what was signed; withdraw and send a new lease if the agreement changes. Warn only, no lock (owner wants freedom).
- **Verified**: `tsc` and `eslint` clean; the edit page still renders on real data. **Not seen live**: the new signing layout (the only open document is already signed by the landlord, so `/sign` redirects) and the warning (nothing has been sent). Tenant signing still needs a sent lease.

## 2026-10-30 (night) — Claude (Windows) first live test of the landlord lease flow on the real backend

- **Done live** (Riverside Townhome lease, tenancy 4): saved lease details (rent 1,450, due 1st, deposit 700, heat included, tenant pays electricity); Add lease stepper with a generated 3-page test PDF (created document id 1, code LD-S2Q5JA2M); the in-page viewer drew the real PDF through our file route; landlord signed **on paper** (uploaded scan accepted: "Signed on paper", history shows the fingerprint); the Send panel then appeared.
- **Not done**: **Send to tenants was not pressed** (the tool blocked it because it emails a real address; the only tenant is the owner's own, singhhardeep52@gmail.com). The document is signed by the landlord and ready to send. Tenant signing, online signing, accept/reject of a tenant scan and the final PDF are **untested**. Test data left behind: that lease's details and document 1 (Withdraw lease on its page removes it).
- **Findings**: (1) the backend says "Printing is not set up yet" for the print copy: it needs `Documents:StampKey` (32+ characters) configured on the deployed backend; (2) online signing showed "not available in this province" (the province switch on the admin Documents page and the plan feature `documents.online_signing` are needed), so only paper was offered; (3) one upload to storage hung for over a minute while a second took 0.7 s: `putToStorage` now stops after 90 s with a message; (4) with paper chosen, the reading, agree and confirm steps showed "Completed" before anything was done: they now say **Not needed** (`skipped` on `StepInfo`).
- **Step 3 is now editable in place** (owner: give the user some freedom): **Change terms** opens the full lease form inside the Add lease stepper (rent, due day, term, dates, deposits, utilities, add or remove extra charges), **Save terms** saves through `saveLeaseDetailsInlineAction` and returns to the summary, and the "terms match the PDF" tick is cleared so the landlord confirms the new terms. The Ontario/Manitoba deposit limits still block an over-limit save. `lease-form.tsx` moved to `components/` and takes an `embedded` prop. Free-text custom clauses are **not** built (owner: later; they would need a backend field).
- **Open**: editing lease details after a lease was sent does not change the snapshot saved with the document, so the live terms and the signed record can differ; a lock or warning is not built yet.
- **Verified**: `tsc` and `eslint` clean; the editor opens in Step 3 on the real data (not saved there).

## 2026-10-30 (later) — Claude (Windows) landlord **Leases** page, sidebar item, dashboard card (owner: "complete landlord side")

- **Why**: the lease screens were only reachable through a unit's "View lease" button, so the owner could not find "Add lease". A lease still **starts only when a tenant accepts an invite** (the backend has no "create tenancy" call); the Leases page says so and links to Invite a tenant.
- **Built**: `/landlord/leases` (Active / All leases tabs, 25 per page): unit, primary tenant (+N), rent, term, lease-document status, **Send lease** (when none yet) and **Open**; sidebar item **Leases**; a note on the Tenants page pointing to it; dashboard card **Lease documents** (unsigned/unsent, ran out, declined, count waiting for tenants). Files: `app/landlord/leases/page.tsx`, `listTenancies` in `lib/tenancy-api.ts`, `LeaseActionsCard` in `components/dashboard-cards.tsx`, `landlord-sidebar.tsx`, `app/landlord/page.tsx`, `tenants/page.tsx`.
- **"Add lease"** (owner could not find it, then asked for property and unit choice first): a **+ Add lease** button on the Leases page opens `/landlord/leases/new`, the **Add lease stepper** (owner: keep it in the stepper): **Property and unit**, **Lease file**, **Lease terms**, **Review**, free to jump between steps, final button locked until all four are complete (a unit with an unfinished lease document says Continue; a unit with no tenant says so and links to Invite a tenant for that unit, because the backend only makes a lease record when a tenant accepts an invite). The lease page button and the flow title also say Add lease; the table link says Upload lease. Every step has a **"What to do" guide** beside it (`components/step-layout.tsx`, reusable for other steppers; Ontario and Manitoba notes appear on the file step) and property and unit are choice cards, the file step a drag-and-drop box, the review a checklist with Change links. Files: `components/lease-wizard.tsx` (replaces the old `prepare-lease.tsx`), `lib/lease-wizard-data.ts`, `loadTenancyDetailsAction` in `lib/tenancy-actions.ts`, `app/landlord/leases/new/page.tsx`; a lease's own "Add lease" button opens the same stepper on the Lease file step.
- **Verified**: `tsc` and `eslint` clean. Signed in on the dev server, `/landlord/leases` lists the owner's 3 active leases (rent "Not set" on all: lease details were never filled in) with Send lease and Open.
- **Not built (backend ready)**: renewals (`GET /tenancies/renewals`, `POST {id}/renewal-decision`, snooze, notice period), the paid reminder settings page (`/lease-reminders/settings`, feature `leases.renewal_reminders`), and the `renewal` block on the lease page. No "ended only" filter exists in the backend, so the tab is "All leases".

## 2026-10-30 — Claude (Windows) lease documents and signing, landlord and tenant (mock-ups approved first)

- **Flow (owner's description)**: landlord prepares a lease PDF, signs it first, sends it; the tenant reads every page in an in-page viewer, then signs: **draw** (drawn signature + typed name), **type** (typed name) or **paper** (download the stamped print copy, sign, upload the scan, landlord accepts or rejects). Online signing also needs consent, an emailed 6-digit code (separate from login 2FA) and the typed name matching the account. The backend only stores an uploaded PDF; it has no lease generator.
- **Landlord**: lease page has a "Lease documents" card and **Send lease for signing** (`/landlord/tenancies/[id]/documents/new`: Lease file, Lease terms, Review; uploads the PDF and creates the draft). `/landlord/documents/[id]`: status, **Read and sign** (`/sign`), **Send to tenants** (valid 14 to 90 days or none), Remind, Give more time, Withdraw, who has signed, paper scans with Accept / Reject (reason 3 to 500 chars), downloads (original, print copy, final signed PDF), history.
- **Tenant**: `/tenant/documents` (list), `/tenant/documents/[id]` (status, who signed, downloads, rejected-scan note), `/tenant/documents/[id]/sign` (the stepper). Home shows a banner when a lease waits for their signature; Quick links gained Documents. Tenants can also decline with a note.
- **Shared code**: `components/stepper.tsx` (circles on a line; free to jump between steps, submit locked until every step is complete), `document-viewer.tsx` (pdf.js, thumbnails, zoom, pages-viewed reported to the backend), `signature-pad.tsx`, `signing-flow.tsx`; `lib/document-api.ts` / `document-actions.ts` / `document-types.ts` / `document-format.ts`; `app/api/documents/[id]/file/route.ts` streams the PDF through our server so the viewer never depends on the storage account's cross-origin settings.
- **Dependency changes in the root `package.json`**: `pdfjs-dist` 6.4.299 (new), `next` and `eslint-config-next` 16.4.3. That file also still holds the local-only `heic2any` line: **stage everything except the `heic2any` line** (filtered copy + `git update-index --cacheinfo`, as noted in the heic2any standing note). The MacBook needs `npm install` after pulling.
- **Verified**: `tsc` and `eslint` clean (0 errors). The new pages compile on the dev server (signed-out requests redirect, the file route answers 401). **Not exercised**: the viewer, upload, signing, send, paper review, tenant pages: they need real sign-ins (landlord and a tenant, with 2FA) and a test PDF. Test on a throwaway unit with a tenant you control; **sending emails real tenants**.
- **Security pass (same day)**: `npm audit` found a high pdf.js flaw (arbitrary JS from a crafted PDF, 5.6.83 to 6.2.107), critical Next.js advisories (16.0.0 to 16.4.0) and a `source-map-js` DoS. Fixed: `pdfjs-dist` 6.4.299, `next` and `eslint-config-next` pinned to 16.4.3 in the root app, `next` 16.4.3 in `admin/`, `npm audit fix`; both audits now report 0 vulnerabilities and both `next build`s pass.
  Also: the file route (`app/api/documents/[id]/file`) now chooses the content type from the file name, never from the stored one (an uploaded "text/html" would have run on our site), adds `nosniff`, a sandbox policy for non-PDFs, and only inlines PDFs and images; `/api/documents/*` added to the `proxy.ts` matcher so the access token refreshes for the viewer; security headers (`nosniff`, frame deny, referrer and permissions policy) added in `next.config.ts`; the print-copy link only opens https (or localhost) addresses. Roles are enforced in every server action and page, and the backend re-checks every call.
  **Not done**: a Content-Security-Policy for the pages (needs nonces with Next), rate limits on our own routes (the backend limits signing codes), a penetration test.
- **Open / known**: Province switches must be on (admin Documents page) and the landlord's plan needs `documents.online_signing` for online signing; otherwise only paper is offered. Ontario Standard Lease and e-signature validity for residential leases are not checked by the app; get them confirmed.

## 2026-10-29 (later) — Claude (Windows) admin Documents page: online signing by province (mock-up approved first)

- **What**: `/documents` in `admin/` (SuperAdmin only, sidebar under Security): all 13 provinces and territories with an on/off switch, note, and who changed it and when (`GET /admin/documents/provinces`); a switch opens a popup with an optional note (max 500) and saves with `PUT .../{code}` (`documents.manage`). Every province starts off; switching off applies at once, also to documents already sent; paper signing is never affected; the backend audits each change.
  Files: `admin/lib/document-api.ts`, `document-actions.ts`, `components/console/province-list.tsx`, `app/(console)/documents/page.tsx`, `documentsManage` in `lib/permissions.ts`, sidebar entry in `console-shell.tsx`.
- **Open**: online signing also needs the plan feature `documents.online_signing`; check that Catalog and Plans can add it and give it to a plan before turning a province on.
- **Verified**: `tsc` and `eslint` clean in `admin/`. **Not seen signed in**; no switch was flipped.

## 2026-10-29 — Claude (Windows) lease details, co-tenants and the tenant's "My lease" (mock-ups approved first)

- **Synced**: both repos up to date. Backend news since 10-21: lease details on tenancies, co-tenants (max 6), lease documents with paper and online signing, admin province switch for online signing. This entry covers only lease details and co-tenants; **documents and signing are not built here yet**.
- **Landlord**: `/landlord/tenancies/[id]` (terms, utilities, charges, tenants, Add co-tenant, End their stay for a co-tenant) and `/edit` (rent, due day 1-28, fixed/month-to-month, deposits, utilities, extra charges; saved in one PUT). "View lease" link on the unit page (`GET /tenancies?unitId=`). The Invite tenant form takes `?unitId=&tenancyId=` and sends `TenancyId` so the invitee joins that lease (unit locked).
  Files: `lib/tenancy-api.ts`, `tenancy-types.ts`, `tenancy-actions.ts`, `lease-format.ts`, `lease-rules.ts`, `landlord-property.ts`, `components/lease-terms.tsx`, `app/landlord/tenancies/**`, edits to `tenant-invite-api.ts`, `tenants/*`, the unit page.
- **Tenant**: "My lease" card under the home card (rent, due day, term, deposit, utilities they pay, included, extra charges, other tenants' names; no emails) from `GET /tenants/me/tenancies/{id}`. Rent is the agreed lease rent, so the old rent-increase-notice concern about showing asking rent no longer applies. `app/tenant/lease-card.tsx`.
- **Law checks (the backend records, it does not check)**: the form blocks saving deposits over the limit for Ontario (rent deposit up to one month, no pet or damage deposit) and Manitoba (security up to half a month, pet up to one month); other provinces get a note only. Province comes from the property's region text ("ON", "Ontario", "MB", "Manitoba"). Ontario Standard Lease form is not covered by this screen.
- **Not available from the backend**: ending a whole lease, changing the primary tenant. The page says so.
- **Verified**: `tsc` and `eslint` clean. **Not seen live** (the dev server was not running and sign-in needs 2FA): all new pages, saving, add and end co-tenant. First test on a throwaway unit.

## 2026-10-23 (later) — Claude (Windows) Plus Jakarta Sans, wider screens, new landlord dashboard (owner: keep our colors)

- **Font**: Plus Jakarta Sans replaces Sora + IBM Plex Sans (landlord/tenant/marketing) and Outfit (admin). One `next/font` variable, `--font-jakarta`, in both `layout.tsx` / `globals.css`.
- **Wider**: page content cap raised to `max-w-screen-2xl` in `app/landlord/layout.tsx`, `app/tenant/layout.tsx` (header and content) and `admin/components/console/console-shell.tsx`.
- **Landlord sidebar** (`components/landlord-sidebar.tsx`): our white/orange colors kept; active item has an accent bar, tint and bold text, items are spaced 6px apart, hover is a light grey. Items come from one `NAV_ITEMS` list. (A navy version was tried and reverted: the owner wants no color changes.)
- **Landlord dashboard** (`app/landlord/page.tsx`, `components/dashboard-cards.tsx`): greeting with Add property / Invite tenant, tiles (properties, units, occupancy, available), Occupancy by property, Plan usage, Tenant invites, Recent activity, and a "rent and payments coming soon" card.
  Real data only: `/properties/mine` (unit status counts), `/subscription`, `/auth/tenant-invites/stats`, `/activity`; each side card hides itself if its call fails. The old fake tiles ("Occupied n/n", "Maint. 0") and the empty rent overview are gone.
- **Verified**: `tsc` and `eslint` clean in both apps; sign-in pages render in the new font. **Not seen signed in** (needs a login with 2FA): the dashboard, sidebar and wider layouts.
- **Tenant home and admin Overview (same day, after the owner said yes)**: tenant home (`app/tenant/page.tsx`, new `tenant-quick-links.tsx`) is now a two-column page: homes on the left (two per row on wide screens), a Quick links card (notifications, profile, security) and a "payments coming soon" card on the right; the max-w-2xl caps are gone.
  Admin Overview: the four cards under the number tiles (Landlords by plan, New landlords per week, Customers by role, Admin team) are one grid, four across on 2xl screens and two across on laptops (`admin/components/console/dashboard-section.tsx`). Rent is still not shown to tenants (see the 2026-10-09 compliance note).
- **Verified**: `tsc` and `eslint` clean in both apps; not seen signed in.

## 2026-10-23 — Claude (Windows) tenant invite Decline (owner: "implement all" frontend-only items)

- **Sync check**: both repos up to date. Only unused backend endpoints were `POST /auth/tenant-invites/{token}/decline` (now wired) and `notifications/device-token` (mobile only); `weatherforecast` is a template leftover, skipped on purpose.
- **Built**: a "Decline this invite" link on `/register/tenant` (choice screen and the signed-in accept screen) calling the public decline endpoint, then an "Invite declined" page.
  Files: `decline-invite-button.tsx` (new), `actions.ts` (`declineTenantInviteAction`), `page.tsx`, `lib/tenant-invite-api.ts` (`declineTenantInvite`). No mock-up drawn first (small text link).
- **Verified**: `tsc` and `eslint` clean. **Not exercised** against a real invite (declining uses it up).
- **Not done (needs backend, a design, or an owner decision)**: payments, leases/maintenance, audit events, admin Tenants/Properties/Support, staff Edit/Delete, notification preferences, tenant rent display.

## 2026-10-22 (evening) — Claude (Windows) proposals to several landlords, landlord filters, Plans end date and publish preview, Activity page (designs approved first)

- **Admin Landlords page**: checkbox per row and a select-all for the page; a bar "N selected / Propose plan to N" opens a popup (`bulk-proposal-modal.tsx`, `bulk-select.tsx`): pick a plan, the backend's
  preview says how many can be offered, are over the limits or already there (and who is left out), add message, private note and how long they have to answer, then **Send to N**; each landlord is emailed and
  answers for themselves. New plan, terms (older/newest) and plan-change status (proposed, told, queued, chose to stay, none) filters: with a filter the list comes from `GET /admin/subscriptions`
  (`lib/subscription-list-api.ts`, page numbers, only landlords that are on a plan, and the page says so); without one it is the full list with landlords that have no plan. The page was rewritten around one `Row` shape for both sources.
- **Admin Plans**: the Versions popup shows "Ends <date>" and how many chose to stay on older terms, with **Set end date / Change date / Remove** (`PUT .../versions/{id}/end-date`, `POST .../end-date/cancel`; at least 60 days away, note required,
  result "N landlords, N notices queued"); the New version popup has **Preview who would be told** (`POST .../versions/preview`) and Publish stays off until it has been looked at (any edit clears it). The old warning that landlords keep their version
  was wrong since the rollout work and was replaced. Files: `plan-versions.tsx`, `plan-editor.tsx`, `lib/package-api.ts`, `lib/package-actions.ts`.
- **Landlord site**: new **Activity** page (`/landlord/activity`, sidebar item) from `GET /activity` with area filter (plan and billing, sign-in and security, properties, units, tenants, leases), time filter and "Older activity".
  Files: `app/landlord/activity/page.tsx`, `lib/activity-api.ts`, `components/landlord-sidebar.tsx`.
- **Verified**: `tsc` and `eslint` clean in both apps. Signed in: the Landlords page with selection and the bulk popup (preview "2 can be offered", nothing sent), the `status=proposed` filter (Amanjit's open proposal, "Until Nov 4"),
  and the landlord Activity page (empty: the backend records few audit events, so this account has none, even for all time). **Not exercised**: Send to N, Set end date, Preview publish, an Activity list with entries.
- **Left out on purpose**: tenant rent display (needs the agreed rent stored; Ontario/Manitoba rent-increase notice rules), the paused HEIC upload, the tenant portal redesign, notification preferences (no endpoint).

## 2026-10-22 (later) — Claude (Windows) built rollout controls, the Jobs page, the plan-update notice and the Billing page (designs approved first)

- **Admin, rollout controls** (`components/console/plan-changes-card.tsx`): a "Plan changes" card on the landlord detail page lists proposals and rollouts (Queued, Told, Chose to stay, Awaiting customer,
  Applied, Cancelled, Failed). A queued or told rollout can be **Cancelled** or **Postponed** (date picker, note required; POST `/admin/subscriptions/changes/{id}/cancel|postpone`; the landlord is told).
  The Landlords list shows Told / Queued / Chose to stay pills (`getRolloutStatuses`: one `GET /admin/subscriptions?status=` call per status). **Not built**: a list filter by status (the list pages by `beforeId`
  on a different endpoint), and the many-landlord proposal preview.
- **Admin, Jobs page** (`/jobs`, SuperAdmin only, sidebar under Security): each job with schedule, next due, last run result, **Run now** and a **History** popup of the last 20 runs
  (`GET /admin/jobs`, `/{name}/runs`, `POST /{name}/run`). Permissions `jobs.view` / `jobs.run` added to `lib/permissions.ts`. Files: `lib/jobs-api.ts`, `lib/jobs-actions.ts`, `components/console/jobs-list.tsx`, `app/(console)/jobs/page.tsx`.
- **Landlord site, plan-update notice**: `/landlord/plan-proposals/[id]` now also shows a notice ("Your Pro plan is being updated") with **Move now** (only when the backend says `canMoveNow`, never for a price rise) and
  **Keep my plan** (only when `mayStay`); `/landlord/plan-proposals` lists proposals and notices; the dashboard banner and the bell cover both (`PlanChangeNotice` type). Files: `components/plan-notice-card.tsx`, `lib/plan-proposal-api.ts` (`answerNotice`).
- **Landlord site, Billing page** (`/landlord/billing`, was "coming soon"): your plan with usage bars, and a plan list with Upgrade / Downgrade / Choose that **previews first** (does your usage fit?) then Confirm
  (`GET /subscription`, `/subscription/packages`, `POST /preview-change`, `/change`). **No payment is taken: payments are not built**, and the page says so. Files: `lib/billing-api.ts`, `lib/billing-actions.ts`, `components/billing-plans.tsx`, `app/landlord/billing/page.tsx`.
- **Verified**: `tsc` and `eslint` clean in both apps. Signed in as SuperAdmin: the Jobs page loads with both live jobs, and the landlord detail page shows the Plan changes card with Amanjit's open proposal.
  **Not seen**: Cancel, Postpone, Run now, History, and everything on the landlord site (that session had expired): the notice card, Keep/Move now, and the Billing page with a real plan change. Billing Confirm changes a real plan, so test it on a throwaway landlord.

## 2026-10-22 — Claude (Windows) proposal expiry choice and exact-proposal bell link

- **Admin**: the Propose plan popup has "How long they have to answer" (7, 14 (default), 30, 90 days or no end date) sent as `ExpiresInDays`; the Awaiting customer pill shows "Until <date>"
  (`expiresAt` from the list); the 10 s watcher now says "proposal is closed" because a proposal can end by answer, withdrawal or expiry. Files: `change-plan.tsx`, `proposal-status.tsx`, `proposal-watcher.tsx`,
  `lib/proposal-api.ts`, `lib/proposal-actions.ts`, landlords list and detail pages, types.
- **Landlord site**: a plan-proposal notification now opens `/landlord/plan-proposals/{proposalId}` (the backend puts `{ proposalId, expiresAt }` in the notification's `data`); older ones open the list (`lib/notification-target.ts`).
- **Verified**: `tsc` and `eslint` clean in both apps. Not exercised against a real proposal yet. Mock-ups for rollout controls, Jobs page, rollout notice and Billing were drawn and are waiting for the owner's approval.

## 2026-10-21 (late night) — Claude (Windows) built the /plan-proposal confirm page the backend's email buttons open (design approved first)

- **Backend change it follows** (`b6c0a01`, Amanjit Singh): proposal emails now have Accept and Decline buttons that open `{Frontend:BaseUrl}/plan-proposal?token=...&action=accept|decline`, no sign-in,
  secret stored hashed, single use, `ExpiresAt`, new status Expired; endpoints `GET /api/v1/proposal-links/{token}` (read only) and `POST .../accept|decline`. This differs from the earlier
  spec here (sign-in-required link, one shared endpoint): the backend reuses the same accept/decline rules inside, but there are now two entry paths. Owner chose to build the page.
- **Built (web app)**: `app/(auth)/plan-proposal/page.tsx` (same split layout as Log in, `noindex`, `referrer: no-referrer`) shows what would change with **Accept** and **Decline**; the `action` in the URL only
  highlights a button, nothing is sent until one is pressed. States: accepted (log in link), declined, expired, no longer active / answered, load error, and the backend's own message when the plan can't change.
  Files: `components/plan-proposal-link-card.tsx`, `components/plan-change-summary.tsx` (shared with the signed-in card), `lib/proposal-link-api.ts`, `lib/proposal-link-actions.ts`.
- **Verified**: `tsc` and `eslint` clean; an unknown token shows "This link is no longer active" and the live backend answers `not_found` for it (the route is deployed). **Not seen with a real token**: needs a proposal sent
  after this backend change (the test proposal to Amanjit was sent before it, so its email has no button link). The admin Landlords list still loads with the Awaiting customer pill on the live backend.
- **Still to do**: admin "Send for approval" should offer the expiry choice (`ExpiresInDays`, 1 to 90 or none) and show Expired; the bell can now open the exact proposal (the notification carries `proposalId`).

## 2026-10-21 (night) — Claude (Windows) Overview now shows landlord, plan, customer and team numbers (design approved first)

- **What**: new top section of `/overview` from `GET /admin/dashboard`: four number tiles (Landlords + active, New this week, Switched off, No plan yet), **Landlords by plan** bars with an
  "N on older terms" pill and the no-plan count, **New landlords per week** bars, **Customers by role** and **Admin team** (the backend leaves these out when the admin lacks the permission,
  so the card just doesn't draw). The audit cards stay below under "Audit activity (last 30 days)". "Landlords" removed from the "Coming next" card. If the dashboard fails, a notice shows in
  that spot and the audit cards still work.
  Files: `components/console/dashboard-section.tsx` (new), `lib/dashboard-api.ts` (new), `app/(console)/overview/page.tsx`, `CardTitle` and `hoverCardClass` moved into `components/console/ui.tsx`, types in `lib/types.ts`.
- **Verified**: `tsc` and `eslint` clean; signed in as SuperAdmin the page shows live numbers (5 landlords, 4 with no plan, Free 1, tenants 3, team 2 active).
- **Noticed, not checked**: customers by role says Contractors 2 while the Customers list shows 1 contractor row; likely one account holds two roles (the list shows only the first role). Worth a look.

## 2026-10-21 (evening) — Claude (Windows) Catalog: Add limit and the "landlords may stay when lowered" switch (design approved first)

- **Backend change it follows** (already pulled, `93dbc06` and `77818f5`): `POST /admin/catalog/limits` creates a limit for something the code can count; `GET /admin/catalog` returns
  `availableMetrics` (countable things with no limit yet) and `mayStayWhenLowered` per limit; `PUT /admin/catalog/limits/{id}` takes a display name and/or `MayStayWhenLowered`.
- **Built in `admin/`**: **+ Add limit** on the Limits card (popup: pick from `availableMetrics`, optional name, stay switch off by default; says so when nothing is left to add),
  each limit row shows a pill ("Landlords may stay when lowered" / "Moved to the new plan when lowered"), and the pencil now opens **Edit limit** (name + the switch, note that it only
  affects future plan changes). Files: `components/console/limit-modal.tsx` (new), `catalog-manager.tsx`, `lib/catalog-api.ts`, `lib/catalog-actions.ts` (`renameLimitAction` replaced by
  `editLimitAction`, new `createLimitAction`), types in `lib/types.ts`. Old text "limits can't be added" removed.
- **Verified**: `tsc` and `eslint` clean; signed in, the popups open with live data (Add limit offered "Tenants"; Edit shows Properties with the switch on). **Not saved/created anything**
  (would change real catalog data): create a limit, toggle the switch, and the error paths are untested.

## 2026-10-21 (later) — Claude (Windows) built the admin Customers page (owner: "build it yourself", design approved first)

- **What**: `/customers` in `admin/` on the backend's `GET /admin/customers`: search (name, business, email), role tabs (All, Landlords, Tenants, Contractors),
  status filter, sort links (Newest, Name, Email), 25 per page with Previous/Next, all state in the URL. Each row has an **Actions** menu: View details and
  Deactivate / Reactivate (`POST /admin/customers/{id}/deactivate|reactivate`, `customers.manage`, SuperAdmin only; Deactivate asks first). `/customers/[userId]` shows role and
  business, phone, email confirmed, two-factor, locked out, joined, and a link to the landlord's plan page. Sidebar: new Customers link under Landlords.
  Files: `app/(console)/customers/page.tsx`, `app/(console)/customers/[userId]/page.tsx`, `components/console/customer-actions.tsx`, `lib/customer-api.ts`,
  `lib/customer-actions.ts`, types in `lib/types.ts`, `customersManage` in `lib/permissions.ts`, `console-shell.tsx`.
- **Privacy**: the list shows only name, email, company; phone appears on the details page only (PIPEDA data minimization). Support and Billing can view; only a SuperAdmin sees the menu's deactivate.
- **Verified**: `tsc` and `eslint` clean. **Not seen signed in yet** (the admin session had expired when I went to look).

## 2026-10-21 — Claude (Windows) admin plan changes are now proposals the customer must approve (owner: "do it yourself")

- **Rule (owner)**: no plan change happens until the customer approves it through an emailed link; the admin must see the answer
  quickly. Staff can never approve for the customer.
- **Built in `admin/`**: the old "Change plan" popup (reason code + note + skip usage check, `PUT .../subscription`) is gone. The popup is now
  "Propose plan" (`components/console/change-plan.tsx`): pick a plan, usage preview (blocked if the landlord could not accept it), optional
  message for the landlord and private staff note, **Send for approval** (`POST /admin/subscriptions/proposals`). Landlords with an unanswered
  proposal show an "Awaiting customer" pill with **Withdraw** (`proposal-status.tsx`); `proposal-watcher.tsx` polls every 10 s (visible tab,
  only while something waits) and shows a message plus refreshes when an answer arrives. Files: `lib/proposal-api.ts`, `lib/proposal-actions.ts`,
  landlords list and detail pages, types. Removed the now-dead `changePlanAction` / `changeLandlordPlan`.
- **Backend facts found**: the backend's `PUT /admin/landlords/{id}/subscription` now needs a staff-typed `Agreement` (phone/email/ticket
  + reference) - unverifiable, so the console does not use it. Proposals are accepted by the signed-in landlord in-app (`POST /subscription/proposals/{id}/accept`).
  The proposal email has **no approve link** yet, and there is **no push channel** to the admin side.
- **Backend request**: `admin/PLAN-APPROVAL-BACKEND-SPEC.md` (approve link, close the staff-typed path, record the approver, admin
  notifications, optional SSE). The landlord web page that the email link opens (`/landlord/plan-proposals/{id}`) is **not built yet** in this repo.
- **Verified**: `tsc` and `eslint` clean in `admin/`. **Not run signed in** against the backend. Only the backend's own test database has proposals.
- **Landlord approval page built (same day, web app)**: `/landlord/plan-proposals/[id]` shows what would change (price, limits, features,
  staff message) with **Approve** and **Decline**; it uses `GET /subscription/changes` and `POST /subscription/proposals/{id}/accept|decline`.
  Files: `app/landlord/plan-proposals/[id]/page.tsx`, `components/plan-proposal-card.tsx`, `lib/plan-proposal-api.ts`, `lib/plan-proposal-actions.ts`,
  types in `lib/types.ts`. Landlord role only. Not linked from the app menu or the bell yet; the email link is the entry (backend must add it).
  The email link should be `/login?redirect=%2Flandlord%2Fplan-proposals%2F{id}` because the landlord layout sends signed-out visitors to
  `/login` without remembering the page (spec updated).
- **Verified**: `tsc` and `eslint` clean. **Not seen signed in** (needs a landlord login with 2FA and a real proposal).
- **Entry points built (later the same day, web app)**: dashboard banner "Support suggested a plan change" with **Review proposal** (`components/plan-proposal-banner.tsx`,
  shown only while a proposal is open, hidden if the lookup fails); `/landlord/plan-proposals` (index: one proposal redirects to it, none shows "No plan proposals are waiting",
  several list); clicking a `PlanProposal` notification in the bell or the notifications list opens that page (`lib/notification-target.ts`, the notification carries no id,
  so it goes to the index). Admin list Status column widened so the pill does not overlap the button.
- **Verified**: `tsc` and `eslint` clean; admin Propose plan sent a real proposal to Amanjit Singh (Free to Basic) and the pill showed; landlord `/landlord/plan-proposals`
  shows the empty state for a landlord with none. **Not seen**: banner and bell link with a real open proposal (needs Amanjit's login), approve and decline, the admin 10 s update.
- **Next step**: owner or backend owner adds the email link; then test with a throwaway landlord: propose in admin, approve on the link, watch admin update.

## 2026-10-19 (late) — Claude (Windows) Plans page now shows what the backend returns about versions

- **What**: plan cards show `landlords` and a "N on an older version" pill (`landlordsOnOlderVersions`); a "Versions" popup on every card
  loads `GET /admin/packages/{id}` (each version: price, limits, features, created date, landlords, current flag); the "New version" popup
  warns that landlords already on the plan keep their version. `ActiveOverride` type gained the optional `id`.
  Files: `components/console/plan-versions.tsx`, `plan-editor.tsx`, `app/(console)/plans/page.tsx`, `lib/package-actions.ts`,
  `lib/subscription-api.ts`, `lib/types.ts`.
- **Backend fact found while reading**: a landlord's subscription points to ONE package version (`PackageVersionId`), so publishing a new
  version does NOT move existing landlords, and there is no endpoint to move them. Backend gaps: move landlords to a new version, list
  landlords per version, show a landlord's plan version (`MySubscriptionDto` has no version), retire a feature.
- **Verified**: `tsc` and `eslint` clean. Not run against the live backend.

## 2026-10-19 (night) — Claude (Windows) admin buttons now follow real permissions (`GET /admin/me`)

- **What**: new `admin/lib/permissions.ts` (`getPermissions(session)` -> `can(permission)`, one `/admin/me` call per request). Replaced the
  guessed role checks (`role !== "Support"` etc.) with permissions on: Catalog (`catalog.manage`), Plans (`packages.manage`), landlords
  list and detail (`subscriptions.change`, `subscriptions.override`, `overrides.grant`, `overrides.revoke`), and the plan-change server
  action. SuperAdmin always passes. If `/admin/me` fails, non-SuperAdmins get "no" (buttons hidden); the backend still enforces everything.
- **Why**: the Roles page lets a SuperAdmin change what Support and Billing may do, so role names were wrong as soon as that was used.
- **Left on role checks on purpose**: SuperAdmin-only screens (Admin team, Roles, audit settings, landlord account controls, sidebar);
  those map to SuperAdmin-only permissions and can't be granted to other roles.
- **Verified**: `tsc` and `eslint` clean. Not run against the live backend.

## 2026-10-19 (evening) — Claude (Windows) added landlord overrides to the admin landlord page

- **What**: the "Overrides" card on `/landlords/[id]` now lists every override (Active, Scheduled, Expired, Revoked) with reason, note,
  who added/removed it; "Add override" (extra of a limit, switch a feature on or off, optional end date, reason code + note) and
  "Remove" (note required) on Active/Scheduled ones. Uses `GET/POST /admin/landlords/{id}/overrides[...]`.
  Files: `lib/override-api.ts`, `lib/override-actions.ts`, `components/console/overrides-manager.tsx`, the landlord page, types.
- **Rules mirrored**: extra amount whole number 1-1000; end date in the future and within five years (sent as end of that day, UTC);
  reason code from the same list as plan changes; note required up to 500; the backend refuses a duplicate active feature override.
- **Verified**: `tsc` and `eslint` clean. **Not run against the live backend.** Buttons hidden for Billing (the backend gives Billing no
  override permissions by default); the backend permission is the real check. Reason-code list assumed equal to the plan-change list.
- **Next**: `GET /admin/me` to drive button visibility from real permissions; plan version history view.

## 2026-10-19 (later) — Claude (Windows) added Plans editing to the admin console

- **What**: on `/plans`: "Add plan" (name, order, price, every limit, features), per-card "New version" (price/limits/features plus a
  required note; the old version stays in history) and "Edit details" (name, order, active, default). Uses the backend's
  `POST /admin/packages`, `POST /admin/packages/{id}/versions`, `PUT /admin/packages/{id}`.
  Files: `lib/package-api.ts`, `lib/package-actions.ts`, `components/console/plan-editor.tsx`, `app/(console)/plans/page.tsx`.
- **Rules mirrored**: name 2-60; price 0-100,000 and limits 0-1,000,000, max two decimals; every catalog limit gets a value; exactly one
  default plan (move it by making another plan default); an identical new version is refused by the backend.
- **Verified**: `tsc` and `eslint` clean. **Not run against the live backend.** Buttons hidden for Support only; the backend
  `Packages.Manage` permission is the real check (SuperAdmin and Billing).
- **Not built**: per-plan version history view (`GET /admin/packages/{id}` exists), landlord overrides. Unknown: whether existing
  landlords move to a new version automatically - check before publishing on a live plan.

## 2026-10-19 — Claude (Windows) built the admin Catalog page (features and limits)

- **What**: new `/catalog` page in `admin/` on the backend's `/api/v1/admin/catalog` endpoints (pulled in `41a25c4`). Lists features and
  limits with "used by N plans"; add feature (key, name, description), edit feature name/description, rename a limit.
  Files: `lib/catalog-api.ts`, `lib/catalog-actions.ts`, `components/console/catalog-manager.tsx`, `app/(console)/catalog/page.tsx`,
  types in `lib/types.ts`, sidebar entry in `console-shell.tsx`.
- **Rules mirrored from the backend**: key is lower-case dotted words, 3-60 chars, fixed once created; name 2-80; description max 300.
  Limits can't be added or removed (defined in backend code); a limit with `usageCounted: false` shows "Not enforced".
- **Verified**: `tsc` and `eslint` clean. **Not run in a browser against the live backend** (needs a staff login with 2FA).
- **Not built yet**: package editing (create plan, publish new version, edit plan) and per-landlord overrides - both endpoints exist.
  Edit buttons are hidden only for Support; the backend `Catalog.Manage` permission is the real check (Billing and SuperAdmin hold it).
- **Next step**: try it with a SuperAdmin or Billing login, then build package editing on this catalog.

## Standing note — `heic2any` is held back on purpose (owner decision, 2026-10-12)

- The root `package.json` / `package-lock.json` carry a **local, uncommitted** `"heic2any": "^0.0.4"` dependency from the paused
  HEIC photo-upload work (see the 2026-09-14 HEIC entry). Nothing imports it yet. The owner will add it **later**, when the HEIC
  work resumes.
- Until then: **do not commit or push those lines**. When committing the root package files for another reason (e.g. the Next.js
  upgrade `829f0a1`), stage only the intended lines - build filtered copies without `heic2any` and use
  `git update-index --cacheinfo`, as in `cd21066` and `829f0a1`. Another machine will not have it; run `npm install heic2any` there only when needed.

## 2026-10-16 (token fix) — Claude (Windows) fixed admin sessions ending around the 15-minute access-token mark

- **Cause (from reading the code, then reproduced with a fake backend)**: `admin/proxy.ts` refreshed the token on every request. Parallel requests
  (prefetch, page + action) all used the same refresh token; the second use made the backend revoke EVERY refresh token for the user
  (`RefreshTokenCommand` reuse rule), ending the session. Also the request that triggered a refresh still sent the old, expired token.
- **Frontend fix** (`admin/proxy.ts`): one refresh per refresh token, shared for 15 s in memory, and the new cookie is applied to the request
  being handled as well as the response. **Test**: 3 parallel requests with an expired token made 1 backend refresh call, and the backend
  saw the new access token in that same request.
- **Backend fix** (`Users/Application/Commands/RefreshTokenCommand.cs`, backend repo, **uncommitted, needs the backend owner's OK**): reuse of a token rotated
  within the last 30 s (`RotationGraceSeconds`) is refused but no longer revokes all the user's sessions. Reuse after that still revokes
  everything. `dotnet build` clean. Not run against a database.
- **Still true**: on several server instances the frontend sharing only works per instance; the backend grace window covers that case.
- **Noticed**: the backend build warns about a known high-severity vulnerability in `System.Security.Cryptography.Pkcs` 10.0.0 (NU1903). Not touched.

## 2026-10-16 (even later) — Claude (Windows) added the animated house loader (`components/house-loader.tsx`, `admin/components/house-loader.tsx`)

- **Built**: `HouseLoader` (SVG house in a ring, orange arc spins, windows pulse; `size` prop; respects reduced motion). One copy per app,
  since admin shares no code with the landlord app. Used as the route loading screen via `loading.tsx` in `admin/app/(console)/`,
  `app/landlord/` and `app/tenant/` (none existed before), and in the notification bell instead of the "Loading…" text.
- **Verified**: `tsc` clean in both apps, eslint no new warnings. Looked at in a standalone preview, **not yet in the running app**.
- **Added later the same day**: `PendingOverlay` (`components/pending-overlay.tsx`, copy in `admin/components/`) covers the page with the loader
  while a form is being sent. In every sign-in, register, forgot/reset password and two-factor form (admin and landlord). Checked on the admin
  sign-in page: the loader appears on submit. Not on the many `onSubmit` forms (profile, security cards), only `action={...}` forms.
- **Next**: marketing pages and the `onSubmit` forms, if wanted.
- **Uncommitted** at the time of writing.

## 2026-10-16 (later) — Claude (Windows) added the admin Roles (permissions) page (`admin/`)

- **Built**: `/roles` (SuperAdmin only, sidebar link under SECURITY): one card per role (SuperAdmin, Support, Billing) with member count and
  a permissions bar. Opening a card shows the permissions as switches grouped by area; SuperAdmin-only permissions are locked.
  Saving needs an authenticator code. Files: `app/(console)/roles/page.tsx`, `components/console/roles-editor.tsx`, `lib/roles-api.ts`,
  `setRolePermissionsAction` in `lib/staff-actions.ts`, role types in `lib/types.ts`. Uses the backend's `GET /admin/roles` and
  `PUT /admin/roles/{role}/permissions` (already built). `send` in `lib/staff-api.ts` is now exported for reuse.
- **Verified**: `tsc`, eslint and `next build` clean. **Not verified** in the browser (needs a SuperAdmin login with a code).
- **Note**: the Billing role lacks `subscriptions.change` by default; a SuperAdmin can now add it here instead of SQL.
- **Uncommitted** at the time of writing.

## 2026-10-16 — Claude (Windows) gave the Admin team page an Actions dropdown and a separate Edit roles page (`admin/`)

- **Built** (owner said "do it yourself", which lifts guided-coding for this task): `components/console/actions-menu.tsx` (borderless
  dropdown), staff rows now use it (Edit roles, Reset password, Reset two-factor, Deactivate; Reactivate for disabled accounts),
  and `/admin-team/[userId]/roles` (`staff-roles-form.tsx`) replaces the old Change roles popup. Your own row has no menu.
- **New rule** in `AGENTS.md`: keep code clean and commented (every new file and exported function gets a comment).
- **Verified**: `tsc --noEmit` and eslint clean. **Not verified in the browser** (needs a SuperAdmin login with an authenticator code).
- **Not built, needs backend first**: Edit details, Delete account, and a code on Deactivate. Spec for the backend owner:
  `admin/STAFF-EDIT-DELETE-BACKEND-SPEC.md`. Next step: once those endpoints exist, add them to `lib/staff-api.ts`,
  `lib/staff-actions.ts` and the dropdown (Edit details first, Delete last in red).
- Audit: every existing staff action already writes an audit entry (source read, not run).
- **Uncommitted** at the time of writing.

## 2026-10-14 (later) — Claude (Windows) tried an admin Properties page + backend endpoint; BOTH WITHDRAWN, nothing of it is in the repo

- **What happened**: Claude added `GET /api/v1/admin/properties` and a `properties.view` permission to the backend and built an admin
  `/properties` page on it. The owner then said someone else is working on the backend, so the backend commit (`277467c`) was
  undone with a revert commit (`478e854`, pushed) and the admin Properties page was **left out of the front-end commit**.
- **Current state**: the backend has no admin properties endpoint; the admin console's Properties sidebar item is still "Soon".
  The page code is not in git. The backend original is recoverable from `277467c` in the backend history.
- **If this is picked up again**: coordinate with whoever owns the backend first. Design that was used: read-only list over all
  landlords (name, type, address, non-archived unit count, owner, archived flag), search by name/address/ID, `landlordId` filter,
  `beforeId` paging, new `properties.view` permission for Support/Billing with a startup backfill for already-seeded roles
  (the existing seed skips any role that already has claims). Consider whether Billing needs it at all (PIPEDA data minimization).

## 2026-10-14 — Claude (Windows) built admin Landlords, Plans and the Change plan popup (`admin/`)

- **Owner override**: the owner approved the design (mockups, same session) and said "write code yourself", so Claude wrote
  these files directly (guided-coding mode waived for this task only).
- **Built**: `/landlords` (searchable list, "Older landlords" paging via `beforeId`, columns Landlord / Plan / Status / Action
  with a **Change plan** button on every row), `/plans` (read-only catalog cards: price, limits, features, version) and
  `components/console/change-plan.tsx` (the popup). Sidebar: Landlords is live and a new Plans item was added.
  Data layer: `lib/subscription-api.ts`, `lib/subscription-actions.ts`, `lib/plan-check.ts`, plan types in `lib/types.ts`;
  `getJson` moved from `audit-api.ts` into `lib/api-client.ts` so both share it.
- **Popup behaviour**: loads the landlord's usage on open (`GET /admin/landlords/{id}/subscription`), pick a plan, usage is
  previewed against it (green "fits" or amber "over the limit" lines), then reason + **note**, then `PUT .../subscription`.
  The backend requires **both** a reason code and a written note for admin changes (so the note is mandatory, unlike the mockup).
  Only SuperAdmin sees "Skip the usage check". Support sees the list but no button. The preview is advisory - the backend
  repeats the check and its error (with the broken limits) is shown if it disagrees.
- **Backend facts**: real seeded plans are Free $0 (1 property, 3 units), Basic $19, Pro $49. There is **no endpoint to create or
  edit a plan** (`packages.manage` is granted to Billing but no controller uses it), so prices/limits can't be changed from the
  admin yet. Plan changes take effect immediately and take **no payment** (no payment endpoints exist). Plan changes are not
  audited yet (see the audit-events decision above).
- **Verified**: `tsc` + ESLint clean in `admin/`; dev server starts with no errors; `/landlords` and `/plans` redirect to
  `/login` without a session; the three backend routes answer 401 without a token (a fake route 404s).
  **Not verified signed in** (needs the owner): the list and paging, search, the popup with real usage, a real plan change,
  the blocked-downgrade and SuperAdmin override paths, Support's read-only view, dark mode and phone width.
  Suggest testing a change on a throwaway landlord and switching back.
- **Not built**: plan editing (needs backend endpoints), per-landlord usage bars in the list (one call per landlord),
  subscription history view (`GET .../subscription/history` exists), plan-change audit events.
- **Uncommitted** at the time of writing.

## 2026-10-12 (fix) — Claude (Windows) fixed the landlord app's Vercel build failing on `admin/` files

- **Problem**: the landlord (root) Vercel build ran `tsc` over the whole repo, including `admin/**`, whose files import
  `@/lib/...` paths that resolve to the *root* app (and `lucide-react`, which only `admin/` installs), so `npm run build`
  failed with ~30 "Cannot find module / no exported member" errors. I had seen the same noise locally earlier and only
  filtered it out of my checks instead of fixing it - that was a miss. The root build has probably been failing since the
  admin project was first added (`875a524`); check the Vercel deployment history for the landlord project.
- **Fix**: root `tsconfig.json` now has `"exclude": ["node_modules", "admin"]` and `eslint.config.mjs` ignores `admin/**`.
  The admin project keeps its own `tsconfig` and lint run.
- **Verified**: root `tsc` 0 errors, root ESLint 0 errors (2 old warnings), root `npm run build` completes; `admin/` `tsc` and ESLint still clean.
  This goes away as a concern when the planned `web/` move separates the two projects.
- **Next step**: confirm the landlord Vercel project redeploys green.

## 2026-10-12 (end of day) — Claude (Windows) found the backend barely records audit events; admin deployed and favicon live

- **Admin is deployed** at https://rent-manager-frontend-sand.vercel.app/ (sign-in loads, `/overview` redirects to `/login`).
  The favicon (`/app-logo-symbol.png`, same symbol as the landlord app) is live there: the `<link rel="icon">` tag is in the
  HTML and the file returns 200. `/favicon.ico` returns 404 (harmless; modern browsers use the tag). Next step for the owner: sign in
  on the live site and click through Overview, Audit log, Settings (2FA/password) and Audit settings.
- **Finding (backend, source read, live DB not queried)**: the audit **infrastructure** is built (log table with partitions,
  write queue + batch writer, policy engine, `GET /admin/audit-logs`, `GET/PUT/DELETE /admin/audit-settings/{key}`) and ~27 actions
  are *declared* in `SharedKernel/AuditActions.cs`, but the **only code that writes an event is `AuditSettingsController`**
  (`audit.settings.changed`). Nothing records logins, failed logins, 2FA, password changes, property/unit edits, tenant invites or
  leases. So the admin Audit log will be empty apart from settings changes (including any made while testing the Audit settings page),
  Overview's failures card will be empty, and most actions show "0 events in 30 days".
- **Decision needed (owner)**: approve a backend change to call `IAuditLogger` from the auth handlers first (login ok/fail,
  lockout, 2FA, password change, authenticator replaced), then property/unit/tenant-invite/lease handlers. Do not write
  passwords, tokens or codes into audit entries; mind PIPEDA data minimization for emails/IPs and set a retention period.
  Nothing was changed in the backend repo.
- **Still not built in the admin console** (no admin endpoints exist): Landlords, Tenants, Properties, Billing/plans, Support,
  Admin team, system health, counts/trends, free-text audit search.

## 2026-10-12 (late) — Claude (Windows) upgraded the landlord app from `next@16.3.1` to `16.4.0`

- Fixes the critical Next.js advisory noted in the 2026-10-11 admin entry (affected 16.0.0-16.3.7). `next` and
  `eslint-config-next` are now pinned to `16.4.0` in the root `package.json` (React unchanged); the admin project was already on `^16.4.0`.
- **Verified**: landlord-app `tsc` and ESLint (run on `app components lib proxy.ts`, because the root configs also
  pick up `admin/`, which only type-checks from inside `admin/` - this goes away with the planned `web/` move) show 0 errors
  (2 old unused-variable warnings); dev server starts with no errors and `/login` renders with no console errors.
  **Not verified**: a signed-in click-through - worth one pass on the live site after deploy.
- `npm audit` still lists high findings in the **dev-only lint chain** (`braces` via `eslint-config-next`), not in `next`; the
  suggested "fix" would downgrade `eslint-config-next` to 14, so it was not applied.
- **Commit note**: the root `package.json`/`package-lock.json` also contain the held, uncommitted `heic2any` lines. Stage only the
  `next` / `eslint-config-next` changes (filtered copy + `git update-index --cacheinfo`, as in `cd21066`) unless the owner wants `heic2any` shipped.
- **Uncommitted** at the time of writing.

## 2026-10-12 (night) — Claude (Windows) built the admin Audit settings page (`/audit-settings`)

- **Built**: `app/(console)/audit-settings/page.tsx`, `components/console/audit-settings-list.tsx`, `lib/audit-actions.ts`, and
  `setAuditMode` / `removeAuditOverride` in `lib/audit-api.ts`. With this, **every admin audit endpoint the backend has is wired**
  (`GET audit-logs`, `GET/PUT/DELETE audit-settings/{key}`); the landlord-only `GET /activity` belongs to the landlord app.
- **Behaviour**: actions grouped by module; each module and each action has an Off / Summary / Full toggle (sliding thumb). A
  module-level setting applies to its actions unless an action has its own override ("Set by module" pill; "Reset" /
  "Reset module" calls DELETE). "Changed from default" pill, events-in-30-days count, protected actions can't be set Off
  (the backend also refuses: it falls back to Summary). The backend's keys are the lower-cased action or module name.
  Only **SuperAdmin** can change anything (backend `Audit.Manage` is SuperAdmin-only); Support sees a read-only page. The
  Overview's "Manage" link now goes here.
- **Verified**: `tsc` + ESLint clean; `/audit-settings` without a session redirects to sign-in. **Not verified signed in**:
  loading live data, changing a mode (it changes real audit policy and is itself audited), reset, the read-only view for
  Support, and dark/phone layouts. Suggest testing on a low-risk action and resetting it.
- **Uncommitted** at the time of writing.

## 2026-10-12 (evening) — Claude (Windows) built the admin Settings page: two-factor and change password (`/settings`)

- **Built** (ported from the landlord app's Security/Profile code, restyled to the console tokens): `app/(console)/settings/page.tsx`,
  `components/console/two-factor-card.tsx` (status On/Off, recovery codes left with a low warning, **Regenerate recovery codes**,
  **Replace authenticator** = password + code/recovery code -> QR -> new recovery codes), `components/console/password-card.tsx`
  (current / new / confirm, client-side match check, amber "signs you out of every other device" warning),
  `components/console/recovery-codes.tsx`, shared form styles in `components/console/ui.tsx`. Server side: `lib/security-actions.ts`,
  `lib/account-api.ts` (`POST /auth/change-password`), authed calls added to `lib/two-factor-api.ts`, `SessionExpiredError` in
  `lib/api-error.ts`, and `saveSession` split out of `startSession` in `lib/auth-session.ts` (still rejects a non-admin).
  Sidebar gained an ACCOUNT group with Settings. Same backend endpoints as web: `GET /auth/2fa/status`,
  `POST /auth/2fa/recovery-codes/regenerate`, `/replace/start`, `/replace/confirm`, `POST /auth/change-password`.
- **Differences from web**: no "Email me a reset link" (that email links to the landlord site, not the admin console); 429 is
  mapped to a friendly message everywhere.
- **Verified**: `tsc` + ESLint clean; `/settings` without a session redirects to sign-in. **Deliberately not exercised** (they
  change the real account): a successful regenerate, replace, or password change - the last two sign out other devices. Check
  signed in: the page loads with live status, a wrong code on Regenerate shows the backend's message inline, dark mode, phone width.
- **Uncommitted** at the time of writing.

## 2026-10-12 (later) — Claude (Windows) built the admin Audit log page (`/audit-log`)

- **Built** (owner-approved design, same session): `app/(console)/audit-log/page.tsx` + `components/console/audit-log-table.tsx`
  + shared `components/console/ui.tsx` (Overview now imports `Pill`/`Notice`/`cardClass` from it). The sidebar's Audit log item
  is now a link.
- **Behaviour**: All / Failed (outcome=Failure) / Admin (source=admin) tabs; a Filter panel (module, status, from/to dates, a
  plain GET form, no JS); 25 per page with "Older entries" / "Back to newest" via the backend's `beforeId`; all state lives in
  the URL. Click a row for the detail strip (summary, request ID, IP, source, module, entity). "Export page" downloads the
  rows on screen as CSV (formula-injection safe). Backend: `GET /admin/audit-logs` and `/admin/audit-settings` (module list).
- **Privacy choice**: the recorded `changes` JSON is shown to **SuperAdmin only** (data minimization - it can hold personal
  data); Support/Billing see a note instead. Export includes emails/IPs and is not itself audited - decide if it should be.
- **Verified**: `tsc` + ESLint clean; `/audit-log` without a session redirects to sign-in. **Not verified signed in**
  (needs the owner): tabs, filter panel, paging, row detail, CSV, dark mode, phone width, 403 note for a role without access.
- **Not built**: search by user/action text (backend only filters exact values), Audit settings page (next).

## 2026-10-12 — Claude (Windows) built the admin console shell and the Overview from the owner's orange design (`admin/`)

- **Owner override**: the owner said "implement it now" after approving mockups, so Claude wrote these files directly
  (guided-coding mode waived for this task only).
- **Design**: from the owner's `admin_dashboard_orange_v2_brighter.html` (Outfit, orange accent, sliding nav highlight, count-up
  numbers, growing bars, hover lift, light/dark). Tokens are scoped under `.console` in `admin/app/globals.css`, so the red
  sign-in is untouched. **Open question**: the logo is red but the console accent is orange - confirm or swap the `--c-ac` tokens.
  Dark mode uses `public/domouspro-white-logo.png` (all white); light uses `domuspro-logo.png`.
- **Built**: `components/console/console-shell.tsx` (sidebar with sliding pill, header with theme toggle, mobile drawer,
  initials avatar, sign out), `app/(console)/layout.tsx` (reads the `admin_theme` cookie so there is no flash),
  `app/(console)/overview/page.tsx`, `components/console/count-up.tsx`, `lib/audit-api.ts`, `lib/format.ts`, audit types in
  `lib/types.ts`, and `app/session-expired/route.ts` (clears a dead cookie; `/login` skips itself when a cookie exists).
  Added the `lucide-react` dependency for icons.
- **Overview shows only real data**, all from `GET /admin/audit-settings` and `/admin/audit-logs`: audited events (30 days),
  failures and warnings (capped at 100 per outcome, shown with "+"), policy overrides, actions audited, events by module,
  auditing health, failures list, latest activity. 401 redirects to `/session-expired`; 403 shows "Your role doesn't have
  access". Landlords, Tenants, Properties, Billing, Support, plans, revenue, system health and search have **no admin
  endpoints**, so they are in a "Coming next" card and greyed "Soon" nav items - nothing is faked.
- **Verified**: `tsc` and ESLint clean in `admin/`; dev server starts with no errors; `/overview` without a session redirects
  to `/login`. **Not verified**: the signed-in console (needs the owner's password and authenticator code) - check the layout,
  dark mode, mobile drawer, the numbers, and that Support/Billing roles get the "no access" notes where expected.
- **Next steps**: owner signs in and reviews; then the Audit log and Audit settings pages (endpoints exist), then a spec for
  the missing admin endpoints (counts, plans/revenue, support) for owner approval before any backend change.
- **Uncommitted**: everything above, plus the old held `heic2any` lines in the root `package.json`.

## 2026-10-11 (later) — Claude (Windows) agreed the repo layout: move the landlord/tenant/marketing app into `web/` (NOT done yet)

- **Decision (owner)**: the repo becomes two sibling projects, `web/` (today's root app: marketing site, landlord pages,
  tenant portal) and `admin/` (the admin console, already committed in `875a524`). The owner will change the existing
  Vercel project's Root Directory to `web`.
- **Status: planned only — no files have moved.** It waits on the owner discarding the stale landlord-app edits (see the
  "Uncommitted" bullet in the entry below) so they are not carried into the move.
- **Plan**: `git mv` (keeps history) `app`, `components`, `lib`, `public`, `proxy.ts`, `next.config.ts`, `tsconfig.json`,
  `postcss.config.mjs`, `eslint.config.mjs`, `package.json`, `package-lock.json` into `web/`; rename the untracked
  `node_modules` and `.env.local` into `web/` too; root keeps `PROGRESS.md`, `AGENTS.md`, `CLAUDE.md`, `README.md`, `.claude/`.
  Then: move the `.gitignore` patterns into `web/.gitignore` (the root ones are anchored, e.g. `/node_modules`), point the
  `rent-manager-web` entry in `.claude/launch.json` at `web/` (`npm --prefix web run dev`), fix the paths mentioned in
  `AGENTS.md` / `CLAUDE.md` / `README.md` (e.g. "scoped to `app/` and `lib/`", `node_modules/next/dist/docs`), and re-run
  `tsc` + ESLint + the dev server in `web/`.
- **Vercel order**: (1) set the existing project's Root Directory to `web` first (takes effect on the next build); (2) then
  push the move — a failed build never replaces production, so the live site stays up either way; (3) create a second
  project for `admin` (Root Directory `admin`, env vars `BACKEND_API_URL` + its own `SESSION_SECRET`, an admin subdomain);
  (4) in each project's Git settings skip builds when nothing in its folder changed.
- **Other machine (MacBook)**: after the move lands, `git pull`, then `npm install` inside `web/` and `admin/` (and recreate
  `web/.env.local` and `admin/.env.local`; neither is in git).
- **Next step**: owner runs the discard command and confirms the folder name `web/`; then do the move, verify, commit; push
  only after the owner confirms the Vercel Root Directory is set.

## 2026-10-11 — Claude (Windows) started the separate admin console project (`admin/`) with the admin sign-in

- **Decision (owner)**: the admin console is a **separate Next.js project in this repo** (`admin/`, own `package.json`,
  `node_modules`, port 3001), not routes inside the landlord app. Reasons: separate cookies/domain (a landlord session can
  never reach it), separate deploys, no admin code in the customer bundle. It shares no code with the landlord app; the few
  needed pieces (session, 2FA calls) were copied. Deploy later as its own Vercel project with root directory `admin` (not
  done yet). Dev: `cd admin && npm run dev` (or the `domuspro-admin` entry in `.claude/launch.json`).
- **Design (owner-approved mockups, see this session)**: centered card sign-in with the real DomusPRO logo, logo red
  (`#e82c2c`) as the single accent on warm neutrals, Outfit font, a "Sign in -> Verify" stepper, six-box code entry. Light
  mode only on the sign-in; the console will get light/dark. Tokens live in `admin/app/globals.css`.
- **Built**: `/login` (email + password), `/login/two-factor/verify` (6 boxes or a recovery code) and
  `/login/two-factor/setup` (QR + recovery codes for a first sign-in), `/overview` (placeholder behind a signed-in-admin
  guard), sign out. Backend: the existing `POST /auth/login` + `/auth/2fa/*` + `/auth/refresh` + `/auth/logout`, unchanged.
- **Industry practices applied**: generic "Email or password is incorrect." (never says which part); 429 shown as a wait
  message; no "keep me signed in"; **4-hour sliding admin session** (the landlord app uses 30 days) in a `SameSite=Strict`
  cookie named `admin_session` (different from the landlord app's, because localhost cookies are shared across ports);
  the role is only known after the second factor, so a **non-admin account is rejected after 2FA and its refresh token is
  revoked** (`startSession`); security headers (`X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`); `noindex`.
- **Roles**: the backend sends `SuperAdmin` / `Support` / `Billing` (the landlord app's `AppRole` still says `"Admin"`,
  which never matches). The admin app only accepts those three. Permissions are NOT in the token (the backend checks them
  per request from the role), so the sidebar will need either a small `GET /admin/me` or hard-coded role lists.
- **Security note**: `npm audit` showed a critical Next.js advisory for `next` 16.0.0-16.3.7. The admin project starts on
  `next@^16.4.0` (0 vulnerabilities). **The landlord app is still on `16.3.1` and is affected** — upgrade it when convenient.
- **Env**: `admin/.env.local` (git-ignored) holds `BACKEND_API_URL` and its own `SESSION_SECRET`; `admin/.env.example` lists them.
  Production needs both set on the admin Vercel project.
- **Verified**: `tsc` and ESLint clean in `admin/`; the sign-in renders as designed; a wrong login shows the generic error;
  `/overview` and both 2FA pages redirect to `/login` without a session/token. **Not verified**: a real admin sign-in
  end to end (needs the owner's admin password and authenticator code, which agents don't type), the non-admin rejection
  after 2FA, and the first-time 2FA setup screen with real data.
- **Next steps**: (1) owner signs in once at http://localhost:3001 with the existing admin account and confirms `/overview`;
  (2) build the real console shell (sidebar, header, light/dark) and the Audit log, Audit settings and Overview pages from
  the approved mockups (`GET /api/v1/admin/audit-logs`, `/admin/audit-settings`); (3) decide `GET /admin/me` vs hard-coded
  permissions; (4) create the Vercel project and subdomain.
- **Uncommitted, left alone on purpose**: earlier in this session I also edited the **landlord app** (role names, an
  `/admin/login` page, `components/auth-split-layout.tsx`, ...) before the decision to split. That work is superseded by
  `admin/` and is **not committed**; it should be discarded (`git checkout -- app lib components proxy.ts` and delete
  `app/admin`). The held `heic2any` dependency lines in the root `package.json`/`package-lock.json` are also still uncommitted.

## 2026-10-10 (later) — Claude (Windows) added "Mark all as read" to web notifications

- Wires the backend's `POST /api/v1/notifications/read-all` (mockup approved first). A "Mark all as read" link
  sits at the right end of the All / Unread tab row on `/landlord/notifications` and `/tenant/notifications`
  (`components/mark-all-read-button.tsx`, rendered by `NotificationsView` only when there are unread items), and
  a "Mark all read" link sits beside "View all" in the bell dropdown header while the unread count is > 0
  (`components/notification-bell.tsx`). Both call `markAllNotificationsReadAction`, clear the shared unread count
  (`clearUnreadCount` in `lib/notification-store.ts`), re-poll for the real count, and `router.refresh()`.
  No confirmation prompt on purpose (harmless, nothing is lost).
- **Verified**: `tsc` + ESLint clean. With all of the owner's real notifications already read, the page button is
  correctly absent. The bell flow was tested by faking the unread list/count in the page only: badge "3 unread" and
  the "Mark all read" link appeared, clicking it ran the **real** server action against the deployed backend
  (POST 200, a no-op since nothing was truly unread), then dots, badge, and link cleared. **Not verified**: a real
  unread-to-read change and the page-level button with real unread items — a new notification (e.g. an invite
  acceptance) is needed. Note: the poller skips checks while the tab is hidden (`document.visibilityState`), which
  is why headless/hidden-pane tests have to override it.

## 2026-10-10 — Claude (Windows) wired editable name and change password into the web Profile page

- **Done** (mockup approved first): `/landlord/profile` and a new `/tenant/profile` (linked from the tenant account
  menu) share `components/profile/*`. **Name**: Edit opens first / last / optional middle (prefilled from
  `GET /auth/profile`), saves via `PUT /auth/profile`, then rewrites the cached `fullName` in the session cookie
  (`updateSessionFullName`) and refreshes so the header/welcome update. **Password**: Change opens current / new /
  confirm (client-side match check, rules hint, amber "signs you out of every other device" warning); on success
  the returned fresh session is saved (`saveSession`) so this browser stays signed in. The old "Send reset link"
  survives as a small "Forgot your current password?" link inside the form. 429 is mapped to a friendly message.
  Code: `lib/profile-api.ts`, `lib/profile-actions.ts` (also holds the moved reset-link action), the shared
  `lib/session-expired-client.ts`; the old landlord-only `password-row.tsx`/`actions.ts` were deleted.
- **The web app talks to the deployed Azure backend** (`BACKEND_API_URL` in `.env.local`, not localhost). Its
  deploy of the new endpoints finished: they answer 401 without a token (a fake route 404s).
- **Verified**: `tsc` + ESLint clean (0 errors). In the owner's real logged-in session the page loads through the
  live `GET /auth/profile` (it split the single stored name into Hardeep / Singh), the name form prefills, the
  password form shows its fields/hint/warning/reset link, both panels cancel cleanly, and a landlord is bounced
  from `/tenant/profile`. **Deliberately not exercised** (they change the real account): saving a name,
  changing the password (signs out other devices, sends the security email), and the reset-link email. Those
  need the owner — ideally a throwaway account first.
- **Still not wired**: "Mark all as read" (backend endpoint exists), mobile equivalents, notification preferences
  (no endpoint).

## 2026-10-09 (end of day) — Claude (Windows) built the backend endpoints for profile, change password, and mark-all-read

- Work was done in the **backend repo** (`Rent Management Back-End/PropertyManagementRepo`, branch `master`,
  **uncommitted** there — see its `PROGRESS.md` for full detail). New: `GET`/`PUT /api/v1/auth/profile`,
  `POST /api/v1/auth/change-password` (current password required, revokes other sessions, returns a fresh session,
  sends an in-app notice + security email), `POST /api/v1/notifications/read-all`. No migration, so nothing to apply.
- **This repo is not wired to them yet.** Still to build here (needs a mockup first): an editable Profile
  (names), a Change password form on `/landlord/profile` (replacing the interim "Send reset link" row; the action
  must also write the returned session cookie, as `saveSession` already does for authenticator replacement),
  refresh the cached `fullName` in the session cookie after a profile edit, and a "Mark all as read" button on the
  notifications page/bell. Tenant portal can reuse the same pieces. Mobile has the same three gaps.
- **Verified**: backend builds clean; routes answer 401 unauthenticated (a fake route 404s). The success/error
  paths are untested — they need a logged-in session (2FA).
- **Not built (needs a migration + a design decision)**: notification preferences.

## 2026-10-09 (late) — Claude (Windows) paginated the landlord's sent-invites list

- `app/landlord/tenants/invite-list.tsx` now shows 5 invites per page (same as mobile), paging the *grouped*
  rows (repeat invites to the same email/unit still collapse to one "resent Nx" row). The backend list endpoint
  has no paging, so the page is sliced after fetching. The page lives in the URL (`?invitesPage=N`, page 1 has no
  param), so it stays a server component and Back works; invalid/out-of-range values clamp. A footer bar
  ("Showing 1–5 of 12", Previous / Page 1 of 3 / Next) renders only when there is more than one page. The stat
  cards still count every invite. Sending/resending redirects back to page 1.
- **Verified** (mockup approved first): `tsc` + ESLint clean; with the page size temporarily set to 2 against the
  real 4 grouped invites: page 1/2 rows and ranges, disabled Previous/Next, `abc`/`-3`/`99` clamping, a real
  click on Next, and the Back button all behaved. The size was set back to 5; with the current real data
  (4 rows) the pager is correctly hidden.
- This closes the last open "vs mobile" item for the landlord side.

## 2026-10-09 (night) — Claude (Windows) built the web tenant portal

- **What**: `/tenant` was a "coming soon" stub. It now has a tenant shell (`app/tenant/layout.tsx`: white header with
  logo, bell, account menu with "Security settings" + "Sign out"; content; pinned footer on desktop) and three pages:
  **Home** (`/tenant`: "My home" cards for Active tenancies — property, unit, address, bed/bath/size, start date,
  landlord name/business/email as a `mailto:` link — plus "Past homes" and "No homes yet" empty states),
  **Notifications** (`/tenant/notifications`), **Security settings** (`/tenant/settings`, the same 2FA card landlords
  have). Data: `GET /api/v1/tenants/me/tenancies` (`lib/tenant-api.ts`, `Tenant` role only). The design is a first
  pass — the owner plans to redesign it later.
- **Rent is deliberately NOT shown** (compliance, not an oversight): the endpoint's `Rent` is the unit's
  `AskingRent` (`GetTenantUnitDetailsQuery`), and a `Tenancy` stores no rent of its own. Showing it as "your rent"
  would change whenever the landlord edits the unit's asking price, looking like a rent increase without the
  statutory notice (Ontario RTA: 90 days / Form N1; Manitoba RTA: 3 months). Add rent only after tenancies store the
  agreed rent. **Mobile's tenant dashboard still shows `unit.rent`** (`rent-management-mobile`
  `tenant-dashboard.tsx`) — flagged to the owner, not changed from this repo.
- **Shared code refactor** so landlords and tenants use one implementation: `components/notification-list.tsx`,
  `components/notifications-view.tsx` (server view taking `basePath`), `lib/notification-actions.ts`,
  `components/security/*` (2FA card + flows + `SecuritySection`), `lib/security-actions.ts`; `NotificationBell`
  takes a `viewAllHref`. The notification/security server actions no longer restrict to Admin/Landlord (they only
  act on the caller's own account; page access is still role-guarded by each layout).
- **Verified**: `tsc` + ESLint clean (0 errors). Landlord regression in the logged-in browser: settings,
  notifications, profile all load and the bell still links to `/landlord/notifications`; a landlord session visiting
  `/tenant` or `/tenant/settings` is bounced to `/landlord`. **Not verified**: any tenant page — it needs a tenant
  login (+ that account's 2FA code), which agents don't enter. First thing to check: log in as a tenant (e.g. the
  account that accepted an invite) and click through Home, the bell/Notifications, and Security settings; also
  confirm the backend's tenancies endpoint is actually deployed (mobile has a 404 fallback because it once was not).
- **Next step**: owner tests as a tenant; then commit. Still open vs mobile: invite-list pagination.

## 2026-10-09 (evening) — Claude (Windows) added web notifications and a read-only Profile page

- **Notifications** (mockup approved first): the header bell now shows an unread badge ("9+" cap) and a
  dropdown of the 6 latest (click marks one read; "View all" links to the new `/landlord/notifications`
  page with All / Unread tabs, unread rows have an accent left border). Backend endpoints used:
  `GET /notifications[?unreadOnly=]`, `GET /notifications/unread-count`, `POST /notifications/{id}/read`.
  Reads go through new Route Handlers (`app/api/notifications/**`), the mark-read mutation is a server action;
  `/api/notifications/:path*` was added to the `proxy.ts` matcher so token refresh also runs for bell polling.
- **Unread count store** (`lib/notification-store.ts`): one module-level poller (60s + on window focus) read via
  `useSyncExternalStore`. Chosen because the landlord header renders `AccountMenu` twice (desktop + mobile
  layouts) and ESLint's `react-hooks/set-state-in-effect` rejects calling loaders from effects.
- **Profile** (`/landlord/profile`): read-only name, email, role (from the session), plus a "Send reset link"
  button (existing `forgot-password` endpoint, always uses the signed-in user's own email) and a 2FA status row
  linking to Settings. **Backend gaps** (no endpoints exist — mobile shows "coming soon" for the same reason):
  edit profile, change password with current password, "mark all notifications read", notification
  preferences. Build those in `Rent Management Back-End` first if wanted.
- **Settings** is no longer "coming soon" (Security card shipped earlier). Billing still is.
- **Refactor**: `SessionExpiredError` moved to `lib/api-error.ts`.
- **Verified**: `tsc` + ESLint clean (0 errors); logged-in browser: API routes return real data (3 read
  notifications), dropdown + page render, Unread tab shows the empty state, badge shows 4 / "9+" / hidden when
  the count response is faked in-page, mobile dropdown fits 375px. **Not verified**: an actually unread
  notification (none exist; click-to-mark-read untested end to end) and "Send reset link" (would send a real
  email).
- **Still open vs mobile**: tenant portal (`/tenant` is "coming soon"), invite-list pagination.

## 2026-10-09 (later) — Claude (Windows) built the web Security settings page for 2FA

- **Page**: `/landlord/settings` (already linked from the account menu) now shows a Two-factor
  authentication card: On/Off, "N recovery codes left" (amber at <= 1), and two inline flows (mockup
  approved first, via `visualize`):
  - **Regenerate recovery codes** — needs a current authenticator code; shows the new codes once with
    copy/download/"I've saved these" (old codes stop working).
  - **Replace authenticator** — step 1 password + authenticator or recovery code (backend requires both),
    step 2 QR + code (15-minute window), step 3 new recovery codes. Warns up front that finishing signs the
    user out of every other device: the backend's `ConfirmAuthenticatorReplacement` revokes all refresh
    tokens and returns a fresh session, which `saveSession` writes so this browser stays signed in.
- **Backend facts worth knowing**: it issues **3** recovery codes (`TwoFactorDefaults.RecoveryCodeCount`), not
  10; wrong codes feed `SecondFactorLockout` (5 failures -> 15-minute lockout); `/2fa/*` authed endpoints return
  400 with a message for wrong proof and an empty 401 for a dead token (mapped to `SessionExpiredError` ->
  `/session-expired`).
- **Code**: `app/landlord/settings/{page,actions,security-settings,regenerate-recovery-codes,
  replace-authenticator}.tsx`; authed calls added to `lib/two-factor-api.ts`; `startSession` split so
  `saveSession` can be reused (`lib/auth-session.ts`). The recovery-codes screen and QR/code form moved to
  `components/recovery-codes.tsx` / `components/totp-code-form.tsx` and are now shared with the login setup
  page (its private copy was deleted). Server actions return an explicit `ActionFailure` union (`lib/types.ts`)
  because TypeScript otherwise merges the literal result shapes and `"error" in result` stops narrowing.
- **Verified**: `tsc` and ESLint clean (0 errors); in the real logged-in browser the card renders with live
  data ("On", "3 left"), both panels open/cancel, the recovery-code toggle swaps the field, and submitting one
  deliberately wrong code to Regenerate shows the backend's "Invalid code." inline (proves the action ->
  backend path and DTO names). **Not verified**: a successful regenerate and the full replace flow — they
  need real codes/password, and replace signs out other devices.
- **Next step**: owner tries Regenerate with a real code (safe, only rotates recovery codes). Try Replace
  only when fine with mobile being signed out. Then commit.

## 2026-10-09 — Claude (Windows) added mandatory TOTP 2FA to the web login and made /login skip itself when signed in

- **Why**: the backend made 2FA mandatory (see mobile `PROGRESS.md`, 2026-10-05): `POST /auth/login` now
  returns only `{ setupRequired, twoFactorToken }`, never a session, so the old web login would have
  crashed on `data.roles[0]`. Mobile already handled it; web had no 2FA code at all.
- **Flow built** (user approved a `visualize` mockup first): `loginAction` stores the temporary token in an
  httpOnly, `SameSite=Strict`, `/login/two-factor`-scoped cookie (15 min setup / 5 min verify, matching
  `TwoFactorTokenService`) and redirects to `/login/two-factor/setup` (QR drawn locally with the new
  `qrcode.react` dependency, manual key fallback, 6-digit code, then one-time recovery codes with
  copy/download and an "I've saved these" check) or `/login/two-factor/verify` (code, or
  `?mode=recovery` for a recovery code). The real session cookie is only created after the second factor
  passes (`lib/auth-session.ts` `startSession`), and the `redirect` param + pending tenant-invite cookie
  still work. New files: `lib/two-factor-api.ts`, `lib/auth-session.ts`, `app/(auth)/login/two-factor/*`.
- **Security hardening bundled in**: session cookie now has `secure` in production (it was missing);
  options shared via `SESSION_COOKIE_OPTIONS` in `lib/session.ts`, also used by `proxy.ts`.
- **Auto-login fix**: `/login` redirected nobody, so a valid session still showed the form. It now sends
  signed-in users to their dashboard (or the safe `redirect` target). To avoid a loop with the 401
  redirects, those now go to a new `/session-expired` route handler that clears the dead cookie first.
- **Verified**: `tsc` and ESLint clean; the 2FA pages redirect to `/login` without a pending token;
  `/session-expired` redirects with the message. **Not verified**: the full login -> setup/verify ->
  dashboard flow and the logged-in `/login` redirect, because agents don't type passwords or TOTP codes —
  the owner needs to log in once in the browser pane.
- **Security settings page**: built in the entry above this one (web `settings` is no longer a stub).
- **Committed** as `cd21066` with only the `qrcode.react` lines of `package.json`/`package-lock.json`
  staged (via `git update-index --cacheinfo` from a filtered copy); `heic2any` is still uncommitted.
- **Still open vs mobile**: in-app notifications, tenant portal (`/tenant` is "coming soon"), invite-list
  pagination, edit profile / change password.

## 2026-09-22 — Claude (Windows) built the tenant invite list, route-aware sidebar, session-expiry redirect, and a footer

- **Invite list** on `/landlord/tenants`: stats cards + sent invites (duplicates for the same
  email/unit/property grouped as "resent Nx") with a Resend button, using the existing backend
  `GET /tenant-invites`, `/tenant-invites/stats`, `POST /tenant-invites/{id}/resend`
  (`app/landlord/tenants/invite-list.tsx`, `lib/tenant-invite-api.ts`). Fixed a bug found while testing:
  invites expiring later the same day showed "Expired" (rounding) — now compared by milliseconds.
- **Sidebar** nav items now highlight by route (`usePathname`); previously Dashboard was hardcoded active.
- **Session expiry**: pages that call `.json()` on a 401 crashed; they now redirect (originally to
  `/login`, now `/session-expired` — see the 2026-10-09 entry). Kept out of `backendFetch` itself because
  Next's `redirect()` throws and existing actions wrap calls in `try/catch`.
- **Footer** (no icon, shorter) added to the authenticated areas only (landlord/tenant/contractor), pinned
  to the bottom on desktop with only the content scrolling; public/auth pages are unchanged — the owner
  plans a separate public footer. Dashboard stat tiles got larger text on desktop.

## 2026-09-21 — Claude (Windows) added an "already have an account?" chooser to the tenant invite link

- Guided-coding mode: user typed the app code, Claude reviewed it (caught and had the user fix a
  misplaced block in `page.tsx` that broke `tsc`). Design mocked up with `visualize` first
  (desktop split layout + mobile stacked), approved before any code.
- **Behaviour**: a logged-out tenant opening `/register/tenant?token=…` now sees a chooser
  ("You're invited", invite summary, "Do you already have a DomusPRO account?") instead of landing
  straight on the create-account form. Uses a `step` query param: none → chooser,
  `step=login` → "Log in to accept" form (posts to the existing `loginAction` with
  `redirect=/register/tenant?token=…`), `step=register` → the existing create-account form. Both
  steps have a "← Back" link to the chooser. Logged-in users are unchanged (Accept screen, or the
  wrong-email "log out" screen).
- **Files**: new `components/auth-split-layout.tsx` (orange brand panel + content, same look as
  `/login`; login/register pages still inline their own copy — not refactored), new
  `app/(auth)/register/tenant/invite-choice.tsx`, edited `page.tsx`; `actions.ts` now adds
  `&step=register` to `registerTenantAction`'s error redirect so a failed sign-up stays on the form.
- **Known behaviour**: a wrong password on the login step bounces to the generic `/login?error=…`
  page (`loginAction` untouched, shared); the `redirect` param is preserved so a successful login
  still returns to the invite. Registering still goes create account → verify email → log in →
  Accept (pending-invite cookie flow unchanged).
- **Verified**: `npx tsc --noEmit` and ESLint clean. **Not verified**: the end-to-end browser flow
  with a real invite token — do the manual test list (chooser at desktop/phone width, login with
  invited/other email, register error stays on form, Back links).
- **Compliance**: routing-only change; the invited email was already shown on this page, so no new
  PIPEDA exposure; no messages sent (CASL n/a); no Ontario/Manitoba tenancy rules touched.
- **Next step**: run the manual test with a real invite. Uncommitted and unrelated, left out of this
  commit: favicon swap (`app/favicon.ico` deleted, `public/app-logo-symbol.png`, `app/layout.tsx`)
  and `package.json`/`package-lock.json` changes.

## 2026-09-16 — Claude (Windows) repositioned the "Add property" banner and surfaced role/Upgrade on mobile

- Continuation of the same day's session below — two small, user-directed placement follow-ups
  after the property/unit edit-archive work shipped.
- **"Add property" banner moved from below the property grid to right below the page header**
  (`app/landlord/properties/page.tsx`) — user wanted it visible without scrolling past the whole
  grid first. Same banner markup, just relocated above the stats cards instead of after the grid.
- **`Landlord` role badge and the `Upgrade` button were invisible below the `sm:` breakpoint**
  (both have had `hidden sm:inline-flex` in `account-menu.tsx` since the original mobile-header
  work, deliberately, since the mobile header row has no room to spare). User asked where else
  these could go on mobile without changing the existing design — mocked up 3 options with the
  `visualize` tool first (a permanent strip below the header, moving/adding to the top of the
  slide-out drawer, or surfacing inside the already-existing avatar dropdown) before writing any
  code. **User picked the dropdown.** The role badge already showed there for every screen size;
  added an "Upgrade to Pro" link right below it, wrapped in `sm:hidden` so it only appears in the
  dropdown on mobile — desktop is completely unchanged (still just the top-bar pill, confirmed via
  screenshot: no duplicate entry in the dropdown at desktop width).
- Verified both in-browser at real mobile (375px) and desktop widths, `npx tsc --noEmit` clean, no
  console/server errors.
- **Not committed this session, still local-only**: the `heic2any` dependency, held again.
- **Next step**: nothing open from this entry. Same still-open items as the entry below.

## 2026-09-16 — Claude (Windows) built property/unit edit + archive, fixed a real layout-clipping bug, and unified the "Add property" CTA

- User explicitly authorized writing these files directly this session ("do it yourself"),
  overriding the standing guided-coding-mode rule for this work only — not a permanent change to
  that rule.
- **Confirmed backend support before coding**: `PropertiesController.cs` already has
  `PUT /api/v1/properties/{id}` (update), `POST /api/v1/properties/{id}/archive`,
  `PUT /api/v1/properties/units/{id}` (update, including `Status`), and
  `POST /api/v1/properties/units/{id}/archive` — all fully built, all returning `204` on success.
  Archiving a property is blocked server-side while it still has any active unit ("Archive all
  units before archiving this property"); archived items disappear from every list/detail view
  automatically. This finally unblocks the old unit-edit stub, which had been waiting on exactly
  this endpoint since 2026-08-27.
- **New**: `app/landlord/properties/[id]/edit/` (property edit form, mirrors `new-property-form.tsx`
  pre-filled), `app/landlord/properties/[id]/units/[unitId]/edit/` (real unit edit form — replaces
  the "coming soon" stub — includes a `Status` dropdown backed by the real
  `GET /unit-statuses` enum, which `new-unit-form.tsx` never had), `archive-property-button.tsx` /
  `archive-unit-button.tsx` (inline confirm UI, see below), `updatePropertyAction` /
  `archivePropertyAction` / `updateUnitAction` / `archiveUnitAction` in `properties/actions.ts`,
  `UpdateUnitInput` type, `getUnitStatuses()` in `lib/unit-types.ts`.
- **Real bug caught and fixed, not just a testing inconvenience**: built the Archive buttons with
  a native `confirm()` dialog first. Browser-tool testing showed **this in-app browser suppresses
  all native JS dialogs and always returns `false`** — but the underlying problem is real beyond
  just this testing tool: `confirm()` is genuinely unreliable in production too (some mobile
  WebViews block it outright; desktop browsers let users permanently silence repeated dialogs on a
  site). Replaced with a small inline confirm UI built into each button component itself
  (click → reveals an inline message + Cancel/Confirm — no browser API involved) — more reliable
  everywhere and now actually testable end-to-end.
- **Real pre-existing layout bug found and fixed, not introduced by this work**: adding the new
  "Danger zone" section made a property/unit detail page tall enough to finally expose a bug that's
  been in `app/landlord/layout.tsx` all along. `<main>` had both `lg:h-screen` (forcing exactly
  100vh) *and* sat in a grid row already sized by `grid-rows-[auto_minmax(0,1fr)]` — the two
  conflict, so `<main>`'s own box rendered exactly as tall as the header above it (measured: 117px
  in one repro), with that excess hard-clipped by the outer grid's `overflow:hidden`. Not a scroll
  bug — no amount of scrolling `<main>`'s own content could ever reach the clipped region, since
  `<main>`'s box itself was drawn past the bottom of the screen. Fixed by swapping `lg:h-screen` for
  `lg:min-h-0`, letting the grid track size it correctly — same fix pattern as the 2026-08-28
  sidebar-clipping bug. Verified precisely (computed exact pixel overflow before/after: 117px → 0),
  confirmed on both the newly-tall property page and the dashboard (no regression).
- **User-directed placement decisions, not assumed**: Archive was first added to the `PageHeader`
  action slot (matching Edit) — user explicitly said no, moved both to a "Danger zone" card at the
  bottom of each detail page instead. Separately, user flagged the "Add property" button rendering
  differently on the dashboard vs. the Properties page (a `rounded-full` pill with an icon vs. a
  plain `rounded-xl` button) — fixed to match everywhere, then user asked to see placement
  alternatives to moving it out of the header entirely. **Mocked up 4 options with the `visualize`
  tool before writing any code** (per standing mockup-first preference): a grid "+" tile (matching
  the existing photo-upload pattern), a banner below the grid, a floating action button, and a
  sidebar quick-add. **User picked the banner.** Removed the header button from both the Dashboard
  and Properties pages; added a new banner CTA below the property grid on the Properties page;
  left the Dashboard as-is otherwise since it already has two other entry points (the "Quick
  actions" tile and the empty-state link) — no redundant banner added there.
- **Verified end-to-end against the real Azure backend** for every path: property edit (real save,
  reverted after), property archive success (throwaway test property) and the backend-blocked case
  (real property with active units — real error message shown, nothing touched), unit edit (real
  status change, reverted), unit archive (throwaway test unit). `npx tsc --noEmit` clean after every
  step. No console or server errors at any point.
- **Compliance note**: no new PIPEDA/CASL/RTA/RTB angle — editing/archiving a landlord's own
  property/unit records, no new personal data collected or exposed.
- **Not committed this session, still local-only**: the `heic2any` dependency
  (`package.json`/`package-lock.json`) from the paused HEIC photo-conversion work — held again per
  user's earlier instruction, kept out of this push too.
- **Next step**: nothing open for this session's work. Still open: the HEIC upload fix itself, the
  Option A tenant-invite backend change (route existing-account invitees straight to login instead
  of showing a registration form — needs a change in `Rent Management Back-End`, not this repo),
  and the two still-open PROGRESS.md items from 2026-09-14 below (the `/landlord/tenants`-vs-"Add
  rent"/"Reports" duplicate-link bug, and the broken HEIC seed photo needing manual cleanup).

## 2026-09-15 — Claude (Windows) built the tenant-invite feature (invite-send + public accept/register flow)

- Last open item from the mobile→web handoff doc — the dashboard's "Add tenant" / sidebar "Tenants"
  links have pointed at `/landlord/tenants` (a 404) for a while; this builds that page plus the
  matching public accept-invite flow.
- **Verified before coding, not guessed**: researched the real backend source directly
  (`PropertyManagementRepo/.../AuthController.cs`) and confirmed the entire backend for this feature
  already exists and works (4 endpoints under `/api/v1/auth`: `POST tenant-invites`,
  `GET tenant-invites/{token}`, `POST register/tenant`, `POST tenant-invites/{token}/accept`) — but
  neither this web app nor the mobile app had any UI for it (mobile's "Invite tenant" menu item is
  literally `Alert.alert("Coming soon")`). No "list my tenants" endpoint exists yet, so a tenant
  roster/list page is explicitly out of scope for this pass — invite-send + invite-accept only.
- Confirmed the invite email's link is hardcoded backend-side to
  `https://rentmanagement-liard.vercel.app/register/tenant?token={token}` (`Frontend:TenantSignupUrl`
  in the backend's `appsettings.json`) — so the route had to be exactly `/register/tenant` reading
  `token` from the query string, matching how `/reset-password` and `/confirm-email` already work.
- **New**: `lib/tenant-invite-api.ts` (mirrors `lib/media-api.ts`'s shape — public calls via plain
  `fetch`, authenticated calls via `backendFetch`), `app/landlord/tenants/` (invite-send page + form +
  action, landlord-only), `app/(auth)/register/tenant/` (public preview/accept/register page + actions
  — branches on missing/expired/used token, not-logged-in vs. logged-in-matching-email vs.
  logged-in-wrong-email). `lib/types.ts` gained the request/response shapes for all 4 endpoints.
- **`/login` gained an optional `redirect` param** (so "you already have an account" on the invite
  page can send someone to log in and land back on their invite) — added `isSafeRedirectTarget()` in
  `lib/auth-guard.ts` (same-origin relative paths only, `/^\/(?!\/|\\)/`) to close the open-redirect
  hole this would otherwise create, applied on both the login success *and* error-retry paths (a
  mistyped password shouldn't lose the link back).
- **Closed a real dead-end in the new-account path**: a brand-new tenant's journey is register →
  confirm email (external link, unrelated to the invite token) → log in → accept (still needs the
  *original* invite token, which is otherwise gone from the URL by then). Fixed with a short-lived
  (~2h) `httpOnly` `pending_tenant_invite` cookie set right before the post-registration redirect;
  `loginAction` checks for it after building the session and, if present (and no explicit `redirect`
  already won), sends them straight back to `/register/tenant?token=...` instead of their default
  dashboard.
- **Verified end-to-end against the real Azure backend and real SMTP**, all via the guided-coding
  process (user typed every file): `npx tsc --noEmit` clean throughout. Sent a real invite from
  `/landlord/tenants` — real email arrived from the backend's own mailer, confirming the SMTP path
  end-to-end, not just the frontend call. Loaded the real invite token locally (swapped the email's
  Vercel domain for `localhost:3000` — the token itself is backend-issued and works on either
  frontend) and confirmed two real branches live: **wrong-account mismatch** (logged in as a
  different real account than the invite's target — correct message + logout button, real
  landlord/unit/property/address data rendered in the intro card, no raw 403 leaked) and **matching-
  account accept** (logged in as the actual invited email, which turned out to already hold a
  Contractor role — a genuine multi-role test, not just a fresh signup — accept succeeded, redirected
  to the success screen, "Go to your portal" link worked). Zero console/server errors throughout.
- **Not yet verified**: the brand-new-account signup branch (`register/tenant` → confirm-email →
  login → auto-return via the `pending_tenant_invite` cookie), the expired/already-used-invite
  messaging (the token used above is now itself in the "already used" state and hasn't been reloaded
  to confirm that message), and the whole flow against the **live Vercel deployment** using the real,
  unmodified email link (this session tested locally by swapping the domain on a real token — about
  to push and test live next).
- **Not part of this push, still sitting local-only**: `heic2any@0.0.4` was added as a dependency in
  an earlier part of this session (HEIC→JPEG client-side conversion for the photo-upload feature),
  but that work was paused before any file was written to use it, and the user chose to hold off on
  committing it too — `package.json`/`package-lock.json` still show it modified locally but
  uncommitted. Pick that work back up (and commit it then) whenever HEIC photo handling comes up
  again; see the 2026-09-14 HEIC investigation entry below for full context.
- **Next step**: push and confirm on the live Vercel deployment with the real, unmodified invite
  email link (this is the one thing local testing can't prove — whether Vercel's own env vars/config
  match). After that: the new-account signup branch and the expired/used-invite messaging, both
  easy to test with a second throwaway invite. Separately, still open: the dashboard's "Add
  rent"/"Reports" quick actions both still incorrectly link to `/landlord/tenants` (pre-existing
  copy-paste bug, not touched this session) — they need their own real destinations once those
  features exist. Also still open (unrelated, deferred by user mid-session): the HEIC upload fix
  itself (`lib/heic-convert.ts` + wiring into the photo-carousel/photo-strip upload flow) and its
  optional display-side fallback for already-broken HEIC blobs in storage — see the 2026-09-14 HEIC
  investigation entry below for full context.

## 2026-09-14 — Claude (MacBook) verified the property/unit photo feature end-to-end; found and scoped an iPhone/HEIC upload bug (not fixed anywhere yet)

- Verified the property-photo (add/cover/delete) and unit-photo (add + real view page) feature built earlier
  this session, end-to-end against the real Azure backend, logged in as a real landlord: deleted a real
  property photo (count updated correctly), set a different photo as cover (star badge + hero image updated),
  uploaded a synthetic test photo via a JS-simulated `<input type=file>` change event (real SAS URL issued →
  real PUT to Azure Blob → real backend registration → appeared after `router.refresh()`), then deleted it to
  leave demo data clean. Unit page: real unit details render correctly, add-photo flow works end-to-end the
  same way, lightbox (prev/next/counter/close) all work, no delete UI (by design — the "Photos can't be
  removed without admin help." note shows, matching the mobile app's behavior).
- Hit a stale Turbopack dev-cache issue mid-testing (phantom "export doesn't exist" console errors for
  exports that were actually present and correct on disk). Same class of bug as the `.next/cache` staleness
  noted 2026-08-28, just the module graph instead of static images this time. Fixed by killing and restarting
  the dev server — not a real code defect, don't chase it as one if it recurs.
- **Found a real, unrelated bug while testing the unit page**: one of unit 2's existing seed photos renders
  as a broken image. Traced it (not guessed): the blob at
  `property-media/units/2/f1b4804b-bc22-4d26-8ff7-de9c3a339cfd.jpg` is actually HEIC content (`ftypheic`
  magic bytes, `Content-Type: image/heic`, confirmed by fetching the SAS URL directly), which browsers can't
  decode — despite the `.jpg` extension. Root cause: `rent-management-mobile`'s two `launchImageLibraryAsync`
  calls (`src/app/properties/[id]/index.tsx:79`, `src/app/properties/[id]/units/[unitId].tsx:85`) don't set
  `preferredAssetRepresentationMode`, so it defaults to `Automatic` — which on a HEIC-shot iPhone photo can
  hand back the original HEIC asset instead of converting it. That's the primary fix, and it's in the mobile
  repo, not this one.
- **Since most landlords will be on iPhones** (HEIC is iOS's default capture format), rejecting HEIC outright
  anywhere in the pipeline would break the common case, not an edge case. Right shape is layered: fix at the
  mobile picker (primary — see above), confirm this repo's web upload inputs' existing
  `accept="image/jpeg,image/png,image/webp"` restriction actually triggers Safari's documented HEIC→JPEG
  auto-conversion (needs a real-iPhone check, not just code review — not yet done), and validate real file
  content server-side as a safety net, not the primary handler (full server-side HEIC *decoding* would need a
  native libheif/ImageMagick dependency .NET doesn't have — not worth it unless client-side conversion proves
  unreliable in practice).
- **Backend fix was prototyped and reverted, not shipped**: built real content-sniffing validation in
  `PropertyManagementRepo` — new `SharedKernel/ImageSignature.cs` (magic-byte check for JPEG/PNG/WEBP), a
  ranged `DownloadHeaderBytesAsync` added to `IBlobStorageService`, wired into `AddPropertyMediaCommand`/
  `AddUnitMediaCommand` right after the existing size check (same reject-and-delete-blob pattern already used
  there for the size limit). `dotnet build` verified clean, 0 warnings. **Reverted per explicit user
  instruction** ("do not change anything on backend") — this was a design proof, not a shipped fix. Full task
  write-up (all 3 parts) also logged in `PropertyManagementRepo/PROGRESS.md`'s "Known issues / follow-ups"
  section for whoever picks it up there.
- **Next step**: three independent tasks, any order —
  1. Mobile (`rent-management-mobile`): add
     `preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible`
     to both `launchImageLibraryAsync` calls above; test with a real iPhone-shot HEIC photo, not the
     simulator (simulator photo libraries are usually already JPEG).
  2. Web (this repo): confirm on a real iPhone that the existing `accept`-restricted file inputs already
     convert HEIC to JPEG on selection; only needs a code change (e.g. a client-side conversion library) if
     that check fails.
  3. Backend (`PropertyManagementRepo`): re-implement the reverted content-sniffing validation described
     above.
  Separately, still open from earlier this session: whether to commit+push this repo's photo-feature code
  (verified working per above, but still uncommitted) — waiting on the user.
- Also: the broken seed photo itself (`property-media/units/2/f1b4804b-...jpg`) is still sitting there
  broken — none of the above fixes it retroactively. Needs a manual delete via DB/blob access, since there's
  no unit-photo delete UI by product design.

---

## 2026-09-14 — Claude (MacBook) fixed the header "Add property" button wrapping mid-word on tablet-width screens

- User reported the button "not looking good on lower screens" — reproduced in-browser (not guessed):
  at exactly the width where the mobile header layout (`lg:hidden`, active up to 1024px) is showing the
  `sm:`-and-up "Landlord" badge + "Upgrade" link (640px+) alongside the title and the "Add property" pill,
  none of the header row's flex children had shrink protection, so the button got squeezed and its text
  wrapped to "Add" / "property" on two lines instead of the title truncating first.
- **Root-cause fix in `components/page-header-slot.tsx`**: gave the title wrapper `min-w-0 flex-1` (so it's
  the element that shrinks/truncates under pressure — it already had `truncate` on the `<h1>` but nothing
  upstream constrained its width) and the action wrapper `shrink-0` (so the button never gets compressed).
  Fixes this for all 4 pages that use `PageHeader`'s `action` slot, not just the 2 with this button.
- Added `whitespace-nowrap` directly to the two "Add property" pill buttons (`app/landlord/page.tsx`,
  `app/landlord/properties/page.tsx`) as a second line of defense.
- **Verified in-browser at the exact width that broke** (800px CSS, reproduced via the browser tool's
  custom-size resize) on both pages — button now stays on one line — plus re-checked true mobile (375px)
  and desktop for no regression. `npx tsc --noEmit` clean.
- **Next step**: nothing open from this fix. Separately, the property/unit photo feature below (add/cover/
  delete for properties, add-only for units, plus a real unit detail page replacing the old stub) has been
  built per the plan in the entry below but **not yet verified end-to-end against the real backend** — an
  agent couldn't log in to test it (won't type a password into the login form), so the next session/human
  should click through add/cover/delete on a real property and unit before trusting it fully.

---

## 2026-09-14 — Claude (Windows) planned the property/unit photo (media) feature — NOT YET BUILT, plan only

- User wants full parity with the mobile app's media feature next: adding property photos, cover-image
  selection, deleting photos, and unit photos — researched the mobile app + backend thoroughly (agent-based
  deep read of both codebases, not guessed) and wrote this plan instead of code, since the user will
  continue the actual implementation on the MacBook. **Nothing in this entry is built yet** — read this plan
  fully before writing any code against it, and re-verify against the live backend/mobile source if much
  time has passed, per this project's standing "verify before coding" process.
- **Scope decision (user confirmed)**: match mobile exactly — **property photos get add + cover-select +
  delete; unit photos are add-only**, no cover/delete UI for units, same as mobile today (even though the
  backend supports cover/delete for units too — just build it for properties only, consistent with mobile).
- **Build order (user confirmed)**: property and unit media together in one pass, sharing the same
  upload/API layer rather than building one then the other.

### The upload mechanism (confirmed from backend source + mobile's working implementation)

Direct-to-Azure-Blob, 3 HTTP calls per photo, in this exact order — **the API server never touches file
bytes**:
1. `POST /api/v1/properties/{propertyId}/media/upload-url` (or `.../units/{unitId}/media/upload-url`) —
   body `{ fileExtension: ".jpg" }` (derive from the file's MIME type: `image/jpeg`→`.jpg`, `image/png`→
   `.png`, `image/webp`→`.webp`, default `.jpg`) — returns `{ blobPath: string, uploadUrl: string }`
   (`uploadUrl` is a write-only SAS URL, 15 min expiry).
2. **`PUT` the raw file bytes directly to `uploadUrl`** — headers `{ "x-ms-blob-type": "BlockBlob",
   "Content-Type": <file's mime type> }`, body = the raw `File`/`Blob` itself (NOT `FormData`, NOT base64).
   The `x-ms-blob-type` header is mandatory for Azure's SAS "Put Blob" operation. No `Authorization` header
   on this call — the SAS token in the URL query string is the auth.
3. `POST /api/v1/properties/{propertyId}/media` (or `.../units/{unitId}/media`) — body
   `{ blobPath, sortOrder }` (`sortOrder` = current photo count + index, appended after existing photos) —
   registers the DB row. This is where the backend enforces the 6MB file-size limit (checks actual blob size
   in storage after upload) and the per-property/unit photo count limit — a rejected file's blob is deleted
   server-side, nothing orphaned lingers.

Reads: `GET .../media` returns `[{ id, url, sortOrder, isCover }]` — `url` is a **fresh 10-minute read-only
SAS URL**, regenerated on every call. Never cache/store this URL past the current page load; re-fetch on
every page visit (mobile does this via `useFocusEffect`; web should do it via a normal server-rendered
`GET` on every page load, which happens naturally with Server Components).

**Confirmed limits**: 5 photos per property, **10 photos per unit** (not 5 — verified against the backend's
`MaxPhotosPerUnit` constant and mobile's own `MAX_UNIT_PHOTOS = 10`, don't assume it matches the property
limit). 6MB per file, both provinces/limits enforced server-side already — client-side pre-checks are a nice-
to-have for UX, not required for correctness.

**Cover image**: `POST .../media/{mediaId}/cover` (property only, per the scope decision above), empty body
— unsets the previous cover, sets this one. The backend auto-sets the *first* photo ever uploaded as cover,
so no explicit cover call is needed after the very first upload. On the property detail page, mobile
reorders cover-first client-side (`isCover` photo moved to index 0 in a `useMemo`, regardless of
`sortOrder`) — worth doing the same on web rather than relying on `sortOrder` alone.

**Delete**: `POST .../media/delete` (property only, per scope decision), body `{ mediaIds: number[] }` —
always send a single-element array from the UI (bulk delete exists backend-side but nothing client-side
needs it). IDs that aren't yours are silently skipped, not an error.

### Architecture decision for this Next.js app — recommended, not yet built

Mobile does the actual file-bytes PUT (step 2 above) directly from the device to Azure. **This web app
should do the same — the PUT must happen client-side (browser), not inside a Server Action** — because
Vercel serverless functions have a request body size limit (historically ~4.5MB) well under this feature's
6MB file-size limit; routing file bytes through a Server Action risks silently failing on exactly the
photos most likely to hit the size cap. Recommended split:
- Steps 1 (`upload-url`) and 3 (`media` register) — small JSON payloads, need `session.backendToken` — fit
  naturally as **Server Actions**, same pattern as every other backend call in this app.
- Step 2 (the actual PUT) — **must run in a `"use client"` component**, calling `fetch(uploadUrl, {...})`
  directly from the browser to Azure, in between calling the two Server Actions above (client calls Server
  Action 1 → gets `{blobPath, uploadUrl}` back → client does the PUT itself → client calls Server Action 3
  with `blobPath`). This means the property/unit detail pages need a small client component for the
  upload/cover/delete UI (they're currently pure Server Components) — mirrors how `properties-grid.tsx`
  already exists as this app's one precedent for a client component alongside server-rendered pages.

### File-by-file plan

- **`lib/types.ts`** — add:
  ```ts
  export interface MediaItem { id: number; url: string; sortOrder: number; isCover: boolean; }
  ```
  (request/response shapes for the upload-url/register/delete calls can just be inline `JSON.stringify`
  bodies and `await response.json()` casts, matching how `CreatePropertyInput` etc. are already used — no
  need for dedicated request/response interfaces unless it gets unwieldy.)
- **New `lib/media-api.ts`** (mirrors mobile's `lib/media-api.ts` 1:1 in spirit, adapted to this app's
  `backendFetch(path, token, init)` helper) — server-side functions, callable from Server Actions:
  `getPropertyMedia(propertyId, token)`, `getUnitMedia(unitId, token)`, `getPropertyMediaUploadUrl(propertyId, fileExtension, token)`, `getUnitMediaUploadUrl(unitId, fileExtension, token)`, `registerPropertyMedia(propertyId, blobPath, sortOrder, token)`, `registerUnitMedia(unitId, blobPath, sortOrder, token)`, `setPropertyMediaCover(propertyId, mediaId, token)`, `deletePropertyMedia(propertyId, mediaId, token)`.
- **`app/landlord/properties/actions.ts`** — add Server Actions wrapping the above:
  `getPropertyUploadUrlAction`, `registerPropertyMediaAction`, `setPropertyCoverAction`,
  `deletePropertyMediaAction`, and unit equivalents (`getUnitUploadUrlAction`, `registerUnitMediaAction`) —
  no cover/delete actions needed for units per scope decision.
- **New client component** (e.g. `app/landlord/properties/[id]/photo-carousel.tsx`) — property detail's
  photo carousel: cover-first ordering, "add" tile (disabled at 5/5, spinner while uploading), count badge
  ("N/5"), edit-mode toggle revealing a delete button on the active photo, cover-star toggle button.
  Orchestrates the 3-step upload per file the user picks (sequentially per file, not `Promise.all`, so the
  server-side count check isn't raced — same reasoning mobile's code comment gives).
- **New client component** (e.g. `app/landlord/properties/[id]/units/[unitId]/photo-strip.tsx`) — unit
  detail's simpler photo strip: fixed-size thumbnails, "add" tile (disabled at 10/10), no cover/delete UI,
  click-to-open lightbox (a plain full-screen overlay with prev/next, no library needed — mobile's
  `PhotoViewerModal` has no special logic worth porting beyond "show the image full-screen with a counter").
- **`app/landlord/properties/[id]/page.tsx`** — wire in `<PhotoCarousel>`, fetching `getPropertyMedia`
  alongside the existing property fetch (`Promise.all`, matching mobile's pattern).
- **`app/landlord/properties/[id]/units/[unitId]/page.tsx`** — **currently a total stub** (`return <div>Hello</div>`,
  confirmed just now) — needs real content built from scratch, not just a photo strip added: unit
  label/type/status/bed-bath-sqft/asking-rent display (same data already fetched for the property detail's
  unit cards) plus the new `<PhotoStrip>`.
- Add `"Photos can't be removed without admin help."` static note on the unit detail page, matching mobile's
  exact copy — this is a deliberate product decision (unit photos are never landlord-deletable), not a
  missing feature to build around.

### Compliance note (per AGENTS.md's standing rule)

No new PIPEDA/CASL/RTA/RTB angle beyond what `COMPLIANCE.md` already recorded for Properties/Units — these
are photos of the landlord's own property/unit, not tenant PII. Same caveat as before: if a photo happens to
capture an identifiable person, that's a copy/product-policy question, not something this plan needs to
solve.

### Next step

Pick this plan up (any machine/agent) by: (1) re-confirming the backend routes/limits above still match
live source if this is a new session, (2) building `lib/types.ts`'s `MediaItem` + `lib/media-api.ts` first
(no UI dependency, easy to verify in isolation), (3) then the two client components, (4) then wiring both
detail pages, verifying end-to-end against the real Azure backend (upload a real photo, confirm it appears,
confirm cover/delete work, confirm the unit stub page now shows real content) before considering this done.

---

## 2026-09-14 — Claude (Windows) started the mobile→web visual retheme: design tokens, landlord dashboard/sidebar/header, new logo

- Continuation of the same day's session — after the outage fix (below), picked the visual retheme over the
  tenant-invite feature as the next mobile→web handoff doc item, per the user's own choice on sequencing.
- **Mockup-first, per standing preference**: used the `visualize` tool to mock up the dashboard before
  touching real code, iterated twice on user feedback (fixed an oversimplified Rent Overview section against
  a real screenshot of the mobile app the user shared — the real design has two stacked Last month/This
  month blocks with progress bars and a Collected/Outstanding legend, not the single simplified block first
  drafted; adjusted the "+" header button to be a full "+ Add Property" pill on desktop vs. mobile's
  icon-only circle), then got explicit go-ahead before writing real code.
- **`app/globals.css`**: retheme is just new hex values inside the existing `:root` block — `--bg`/
  `--surface`/`--heading`/`--body-text`/`--muted`/`--default`/`--subtle`/`--accent`/`--accent-tint` all
  repointed to the mobile app's real `src/constants/colors.ts` values (verified against that file directly,
  not guessed), `--brand-blue` repointed to `primaryDark` (the old blue predated the mobile redesign),
  `--brand-green*` repointed to `accentTeal`/`greenDark`/`tealTint`. Cascaded correctly across the
  properties list/detail pages (already fully token-driven) with zero component changes needed there.
- **Dashboard (`app/landlord/page.tsx`) — bigger than a restyle, real new content added**: moved "Add
  property" from the welcome banner into the page header's action slot (matching the Properties page's own
  pattern) as an orange pill; replaced the 3 raw-Tailwind-colored KPI cards (Properties/Occupancy/Revenue)
  with the mobile design's 4 colored stat tiles (Properties=greenDark, Occupied=accentOrange,
  Maint.=purple, Vacancy=accentBlue); added a brand new "Rent overview" card (two stacked Last
  month/This month blocks, progress-bar track, Collected/Outstanding legend with colored dots) that didn't
  exist before — still always "No data yet" placeholders, no rent backend exists yet, matching the
  handoff doc's own note; restyled "My properties" rows to icon-tile cards with the property type shown in
  orange; expanded "Quick actions" from 2 to the mobile design's real 4 (Add property/Add tenant/Add
  rent/Reports) with tinted icon backgrounds per action.
- **`components/landlord-sidebar.tsx`**: active nav link recolored to `bg-accent-tint`/`text-accent`
  (orange, was blue); "Free plan" card rebuilt into "Upgrade to Pro" — solid dark (`bg-heading`) card with a
  shadow, per the mobile design's explicit rule that this is **the one deliberate shadow in the whole app**.
- **`components/account-menu.tsx`**: notification bell wrapped in a 40px white circle button, matching the
  handoff doc's "icon buttons" pattern (was a bare icon before).
- **New logo, in 3 places** — user provided two real asset files (not generated): `domuspro-logo.png` (full
  color: red skyscraper icon + "Domus" black + "PRO" red + tagline, 600x200px) for light backgrounds, and
  `domouspro-white-logo.png` (all-white version) specifically for the orange gradient brand panel on
  login/register. Wired into `landlord-sidebar.tsx` (150x50, was the old blue "D" icon at 140x32),
  `site-header.tsx` (marketing site, 150x50, was `logo.svg`), and both `login/page.tsx`/`register/page.tsx`
  (180x60, was `logo-white.svg`) — confirmed the white variant was made specifically for that orange panel
  by rendering it against the panel's actual gradient before wiring it in, not just trusting the filename.
- **Real bug hit and fixed, worth remembering**: after swapping `public/domuspro-logo.png`'s file content
  (same filename), the marketing site kept showing the *old* logo — root cause was Next.js's image
  optimizer disk cache (`.next/cache/images`) still serving a pre-swap cached render for that exact
  URL+size combination (confirmed via network tab: `304 Not Modified` responses for `/_next/image?...`).
  Replacing a static file's *content* while keeping the same filename doesn't bust that cache on its own —
  fixed by clearing `.next` and restarting the dev server. Worth knowing for next time a `public/` asset is
  swapped in place rather than renamed.
- **Also hit and correctly diagnosed as a false alarm**: a `SyntaxError: Unexpected end of JSON input` on
  the dashboard's `response.json()` call, reproducing across two fresh logins, initially looked like a real
  bug. Added a temporary diagnostic (read the body as text first) and found the actual backend response was
  a perfectly valid, complete `200` JSON payload — the error was stale Turbopack dev-overlay output from
  requests landing mid-hot-reload while files were being edited, not a real defect. Removed the diagnostic
  once confirmed; no code change was needed for this one.
- Verified with `npx tsc --noEmit` (zero errors throughout) and in-browser against the real Azure backend
  after every file change — dashboard, properties list, property detail, login, register, and the marketing
  homepage all confirmed rendering correctly with zero console/server errors on a clean load.
- **Next step**: two items still open from the mobile→web handoff doc — finish the retheme on the remaining
  pages not yet touched (properties detail/create/edit flows, unit pages, tenants stub, profile/settings/
  billing stubs — these will mostly cascade for free from the token change but haven't been visually
  confirmed one-by-one), and separately, build the tenant-invite feature (new `register/tenant` route, the
  dual-path new-account-vs-existing-account branching flow) whenever that's picked up next.

---

## 2026-09-14 — Claude (Windows) built the access-token refresh flow (Part 2 of the same session's outage fix)

- Continuation of the `/api/v1` outage fix below, same session. That fix alone left a second gap from the
  same backend change: access tokens dropped from 4h to **15 minutes**, with a new rotating refresh-token
  pair (`POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`) issued alongside login. Without handling
  it, any session older than 15 minutes would start silently failing backend calls.
- **Confirmed a real Next.js 16 breaking change the hard way**: built the fix as standard `middleware.ts` /
  `export function middleware`, which failed to load at all — Next.js 16 renamed the whole convention to
  `proxy.ts` / `export function proxy` (confirmed in `node_modules/next/dist/docs/.../proxy.md`; a codemod
  `npx @next/codemod@canary middleware-to-proxy .` exists but wasn't used since this was a from-scratch new
  file, not a migration). Exactly the class of issue `AGENTS.md`'s "this is NOT the Next.js you know"
  warning is about — worth remembering for any future proxy/middleware work in this project. Bonus from the
  same version bump: Proxy now defaults to the **Node.js runtime** instead of Edge, so no Edge-runtime
  restrictions apply here.
- **User decision**: sessions are now a **sliding 30 days** (was a flat 8-hour cap) — `proxy.ts` re-issues
  the session cookie with a fresh 30-day `maxAge` on every successful refresh, matching the backend's
  refresh-token lifetime. Chosen over keeping the 8h cap since refresh tokens make it possible without
  meaningfully changing the threat model (still one signed httpOnly cookie either way).
- **Architecture**: `lib/types.ts`'s `SessionUser` gained `backendTokenExpiresAt`/`refreshToken`/
  `refreshTokenExpiresAt`; `lib/session.ts` carries them through `getSessionUser` and bumped
  `SESSION_DURATION_SECONDS` to 30 days. `proxy.ts` (new) runs on `/landlord|tenant|contractor|admin/:path*`,
  checks the stored token's expiry before each request, and refreshes+re-signs the session cookie ahead of
  time — done here rather than reactively in `backendFetch` because Server Components (most call sites)
  can't set cookies during render, only Proxy/Server Actions/Route Handlers can. `app/(auth)/login/actions.ts`
  now stores the 3 new fields at login. `app/actions.ts`'s `logoutAction` now also calls the backend's
  `/api/v1/auth/logout` to revoke the refresh token server-side (best-effort, `.catch(() => {})` — logout
  must not get stuck on a network blip), closing a gap where the old logout only cleared the local cookie.
- **Real bug caught during manual verification, not just reasoned about**: initially had `proxy.ts` force a
  full logout (delete cookie + redirect to `/login`) on any failed refresh. Manually forced a refresh on
  every request to test it end-to-end (temporary `FORCE_REFRESH_FOR_TESTING` flag + console logging, both
  removed after) and caught a real race: the backend's refresh-token rotation has theft-detection (reusing
  an already-rotated token revokes *every* refresh token on the account, confirmed in the backend's own
  `PROGRESS.md`) — two near-simultaneous requests (Next.js's own prefetching can cause this) both reading
  the same pre-refresh cookie will race, the loser gets treated as token reuse, and the old "force logout on
  failure" behavior would have nuked an otherwise-healthy session over a harmless race. **Fixed**: a failed
  refresh in `proxy.ts` now just passes the request through with the existing token instead of forcing
  logout — a losing race self-heals on the next request once the winning request's cookie has propagated;
  the only regression is the narrow case of a *genuinely* dead refresh token no longer getting a clean
  redirect (falls back to pre-this-session silent-failure behavior for that one case, not a new problem).
- Verified end-to-end against the real Azure backend on the local dev server, with the forced-refresh test
  above: a real login → real refresh call → `200` with a rotated token pair, confirming the mechanism itself
  works. Final clean pass (no forcing) after the race fix: fresh login → dashboard renders real data →
  `proxy.ts` correctly passes through in ~10ms without refreshing (token still fresh) — no false triggers,
  zero console errors, zero `tsc` errors.
- **User granted one-off exceptions to guided-coding-mode** for the temporary test scaffolding (added and
  removed by Claude directly, not typed by the user, since it was throwaway debug code rather than
  application logic) and for the final race-condition fix in `proxy.ts` ("change it yourself"). The 5 real
  files (`lib/types.ts`, `lib/session.ts`, `app/(auth)/login/actions.ts`, `app/actions.ts`, and the initial
  `proxy.ts`) were typed by the user per the standing rule.
- **Next step**: nothing open for the outage/refresh-token work — both parts of this session's fix are
  verified working. Still open from the mobile→web handoff doc: the visual retheme (design tokens/component
  patterns) and the tenant-invite feature (needs a new `register/tenant` route) — user's choice which to
  start next.

---

## 2026-09-14 — Claude (Windows) fixed a live production outage: backend moved to `/api/v1/...`, this app still called the old unversioned routes

- Triggered by a mobile→web handoff doc the user shared (mockup-first design retheming + a tenant-invite
  feature to build next) — while cross-checking its claims against the actual sibling repos (all present
  locally: `rent-management-mobile`, `Rent Management Back-End`), found the backend's `PROGRESS.md` and git
  log (`6d77c03`, on `master`, pushed) show **all API routes moved to `/api/v1/...`** as a documented
  breaking change. This frontend was still calling the old unversioned paths everywhere.
- **Confirmed this was a live outage, not just a theoretical mismatch**: curl'd the real Azure backend
  directly (`BACKEND_API_URL` in `.env.local`) — `/api/auth/login` → `404`, `/api/v1/auth/login` → `400`
  (reachable, just moved). **Nobody could log in on the live Vercel deployment.** Also confirmed every route
  is a pure prefix change (checked `AuthController.cs`/`PropertiesController.cs` directly) — no paths were
  otherwise renamed, so the fix is purely mechanical.
- **Fixed all 11 call sites** (grepped every `backendFetch(`/`BACKEND_API_URL` usage in `app/` and `lib/` to
  confirm completeness) by inserting `v1/` after `api/`: `lib/property-types.ts`, `lib/unit-types.ts`,
  `app/(auth)/confirm-email/page.tsx`, `app/(auth)/forgot-password/actions.ts`,
  `app/(auth)/login/actions.ts`, `app/(auth)/register/actions.ts`, `app/(auth)/reset-password/actions.ts`,
  `app/landlord/page.tsx`, `app/landlord/properties/actions.ts` (2 call sites),
  `app/landlord/properties/page.tsx`, `app/landlord/properties/[id]/page.tsx`.
- **User granted a one-off exception to the standing guided-coding-mode rule** ("change it") — edits were
  made directly rather than the user typing them, given this was an active production outage rather than
  new feature work.
- Verified with `npx tsc --noEmit` (zero errors — pure string changes, no type impact), then end-to-end
  in-browser against the real Azure backend on the local dev server: logged in with a real account,
  confirmed the dashboard (real property count/occupancy), properties list (real per-property unit counts),
  and a property detail page (real address/units/rent) all render real data with zero console errors.
- **Also surfaced but not yet fixed**: the same backend change dropped the access token lifetime from 4h to
  15 minutes and added a refresh-token flow (`POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`,
  login/refresh responses now include `refreshToken`/`refreshTokenExpiresAt`). This app's session
  (`lib/session.ts`) only stores the access token in an 8-hour cookie and never refreshes it, so any session
  older than 15 minutes will start silently failing backend calls (not logged out of the site, just unable
  to load data). Fixing this needs Next.js Middleware (`middleware.ts`, doesn't exist in this project yet)
  since Server Components can't set cookies — user chose to ship this outage fix alone first and pick up
  the refresh-token/middleware work as its own next step.
- **Compliance note**: no tenancy-law angle on this fix itself (routing only); the mobile→web handoff doc's
  design-retheme and tenant-invite work it was found alongside are unstarted — tenant-invite compliance
  (PIPEDA data minimization on the invite/registration fields) still needs a pass when that's built, per the
  existing "Not yet built" section in `COMPLIANCE.md`.
- **Next step**: push this fix and confirm on the live Vercel deployment (this is where the actual outage
  is — local verification alone doesn't prove it). After that: build the `middleware.ts` refresh-token flow
  (Part 2 above), then decide between the visual retheme and the tenant-invite feature from the handoff doc.

---

## 2026-08-28 — Claude (Windows) started a native mobile companion app (new sibling repo)

- New sibling repo, `rent-management-mobile` (Expo + React Native + Expo Router, TypeScript),
  alongside this repo and `Rent Management Back-End` — same owner, same backend. Not a rewrite of
  this Next.js app; a separate native app hitting the same Azure-hosted backend.
- Built out a first real feature set this session — login (+ forgot-password, + biometric login),
  dashboard, properties (list/detail/create), units (create) — all against the real backend, no
  mocked data. See `rent-management-mobile/PROGRESS.md` for the full session log; not duplicated
  here since it's a different codebase with its own history.
- Mentioning it here only so any agent working in *this* repo knows a mobile companion now exists —
  no changes were made to this web repo itself this session.
- **Next step for the mobile repo**: real device testing on the MacBook (`npx expo run:ios`) —
  see that repo's `PROGRESS.md` for why (Expo Go's App Store build lagging the project's SDK
  version, worked around by waiting rather than fighting it on a locked-down office PC).

---

## 2026-09-02 — Claude (MacBook) added `COMPLIANCE.md`, a standing compliance checklist

- User asked to sync the repo with git; found one untracked file, `COMPLIANCE.md` (not authored
  in this conversation — pre-existing local work from an earlier session that was never committed).
  Read it, confirmed it's a legitimate doc-only addition (no application code), and it directly
  operationalizes the standing Canadian/provincial tenancy-law compliance-review rule already in
  `AGENTS.md`/this file's protocol section: a per-feature checklist recording what's been reviewed
  (Login/Register/Session, Forgot/Reset-password, Properties/Units, marketing copy) vs. what still
  needs a pass when built (Tenants, Leases, Deposits, Rent increases, Entry/Eviction notices,
  Payments, AI features).
- Confirmed with the user before committing, then pushed directly to `main` (`83915cd`) — this is a
  docs/config file, not `app/`/`lib/` application source, so it's outside the guided-coding-mode
  restriction.
- Repo is otherwise fully in sync: local `main` matched `origin/main` exactly before this, no
  divergence, no unpushed commits.
- Sanity-checked a few other entries' "still open" claims against current repo state while here (all
  still accurate, no drift): `/landlord/tenants` still doesn't exist, the unit edit page
  (`[unitId]/edit/page.tsx`) is still the "coming soon" stub, the DomusPRO palette (entry directly
  below) hasn't been ported into `app/globals.css` yet, and both `public/domuspro-logo-hq.svg` and
  `public/logo.jpg` are still sitting unresolved.
- **Next step:** keep `COMPLIANCE.md` updated whenever a listed feature changes or a new
  lease/deposit/rent-increase/notice/payment feature is built, same trigger as the standing
  `AGENTS.md` rule. No other action needed from this entry.
  (Note: this entry originally also logged a pending "DomusPRO palette not yet ported" note from
  the same session; dropped on the 2026-09-14 sync-merge below since the "Retheme landlord
  dashboard/sidebar/header" entry above shows that port already happened.)

---

## 2026-08-28 — Claude (MacBook) fixed the landlord portal's mobile scroll/bounce bugs and a desktop sidebar clipping bug

- Long debugging session, several wrong turns before landing on the real fixes — summarizing the
  end state; see conversation history for the full trail if needed. User reported two symptoms on
  the live Vercel deployment (iPhone Safari): pull-to-refresh didn't work, and an ugly "double
  bounce" feel when overscrolling.
- **Root cause #1 (found and fixed):** `app/landlord/layout.tsx`'s `<main>` had `h-screen
  overflow-y-auto overscroll-y-none` applied at **all** screen sizes (no `lg:` scoping), making it
  an independently-scrolling box on mobile instead of letting the real page scroll — and
  `overscroll-y-none` (plus a matching `overscroll-none` on `<body>` in `app/layout.tsx`, same
  original commit `64069b4`) blocked the scroll-chaining that Safari's native pull-to-refresh
  depends on. Fixed by scoping `<main>`'s height/overflow to `lg:` only and removing both
  `overscroll-none` rules, making the actual document the sole scroll container on mobile (verified
  via injected JS: `body.scrollHeight > html.clientHeight` after the fix). A deliberate revert-for-
  testing round trip happened here (commit `5bb3686` then `b0c501f` restoring the fix) — worth
  knowing about if `git log` looks like it flip-flopped, that was intentional.
- **Root cause #2 (found and fixed):** the sidebar's "Free plan" card was silently clipped at the
  bottom on desktop, with no way to scroll to it. Two nested instances of the same CSS gotcha —
  `min-height: auto` letting a box grow past its available space instead of respecting it: (1) the
  nav+card flex column in `components/landlord-sidebar.tsx` needed `lg:min-h-0`; (2) the outer
  grid's `grid-rows-[auto_1fr]` in `app/landlord/layout.tsx` needed `auto_minmax(0,1fr)` — a bare
  `1fr` track has an implicit `auto` minimum too. Confirmed **empirically**, not just reasoned about
  — logged into the local dev server with real Browser-tool access (test creds:
  `hardeep2792@gmail.com`), measured the actual computed `grid-template-rows` and element rects via
  injected JS, verified the fix live before advising, then re-verified with a screenshot after.
- **Sidebar refactor**: per user's request, converted `landlord-sidebar.tsx`'s mobile-drawer classes
  from implicitly-cancelled-out (relying on `lg:contents`/`lg:hidden` to neutralize unprefixed
  mobile styles) to explicit `max-lg:`/`lg:` pairs throughout, so nothing depends on remembering to
  add a cancel-out override at the other breakpoint. `app/landlord/layout.tsx` needed no changes —
  audited and confirmed already fully explicit.
- **Researched how spavaro.com and amazon.com handle their mobile hamburger menus** (live via the
  Browser tool) at the user's request — both turned out to use the exact same slide-in-drawer +
  backdrop pattern we already had, just vanilla JS/class-toggling instead of React state, so nothing
  fundamentally different to borrow. Two real differences adopted anyway: an explicit **X close
  button** in the drawer header (`landlord-sidebar.tsx`, `lg:hidden`), and a **scroll-lock** while
  the drawer is open (`lib/sidebar-context.tsx`).
- **Scroll-lock went through two iterations**: first pass used `overflow-hidden` toggled on `<body>`
  — worked on Chrome but left a stray backdrop-colored strip at the top/bottom of the screen on
  Safari after closing the menu (a known-unreliable technique on iOS specifically). Rewrote to the
  standard iOS-safe pattern: `position: fixed` + a negative `top` offset recording/restoring
  `window.scrollY`, instead of plain `overflow-hidden`.
- **That didn't fully fix it either** — user still saw the same stray strip on Safari (initially
  misreported as "Chrome", corrected to Safari). User found the actual cause via their own research:
  a known **Safari 26 "Liquid Glass" bug** with `position: fixed` overlays and safe-area/toolbar
  compositing (referenced a `mui/material-ui` GitHub issue, #46953, hitting the identical symptom —
  confirmed by fetching it). Real fix: **`app/layout.tsx` was missing a `viewport-fit=cover`
  viewport meta tag entirely** (no `export const viewport` existed before this) — without it,
  Safari's layout viewport doesn't extend into the safe-area regions at all, so fixed-position
  elements can't cover them. Added `export const viewport: Viewport = { width: "device-width",
  initialScale: 1, viewportFit: "cover" }`. Also made the drawer backdrop always-mounted (fades via
  `opacity`/`transition-opacity` instead of instant DOM add/remove) as a second mitigation for the
  same class of stale-paint-on-abrupt-removal issue. **Confirmed fixed on the user's real iPhone**
  against the live Vercel deployment: pull-to-refresh works, single natural bounce (no more double-
  bounce), sidebar "Free plan" card fits with no clipping, and the stray Safari backdrop strip is
  gone. Bug closed.
- User granted one-off exceptions to the standing guided-coding-mode rule twice this session (the
  `max-lg:` sidebar refactor, and the viewport-fit/backdrop fix) — explicitly said "change it
  yourself this time only" / "change it yourself" each time. Standing rule (user types application
  code, guided step-by-step) still applies by default; these were not a permanent change to that.
- Verified with `npx tsc --noEmit` after every step (always clean). In-browser verification used the
  Browser tool directly against the local dev server (logged in with real test creds) for the
  desktop sidebar bug and the drawer/backdrop mechanics — first time this session used live
  DOM/CSS inspection instead of relying on the user's own screenshots, and it's what actually cracked
  the sidebar clipping bug after CSS-reasoning-only guesses kept missing it.
- **Next step**: nothing open for this bug. Still open from the 2026-08-27 entry below: unit edit
  flow (blocked on backend update endpoint), `[unitId]/page.tsx` real content, `/landlord/tenants`
  wiring.

---

## 2026-08-27 — Claude (MacBook) built the forgot-password / reset-password flow

- Continuation of the same day's session below — picked up the "next step" note about a possible
  forgot-password feature. User typed every file by hand, guided step-by-step.
- **Verified before building, per this project's standing process**: checked the local backend's
  live Swagger spec (`http://localhost:5080/swagger/v1/swagger.json`) and confirmed both
  `POST /api/auth/forgot-password` (body `{ email }`) and `POST /api/auth/reset-password` (body
  `{ userId, token, newPassword }`, same `userId`/`token` convention as `confirm-email`) actually
  exist and got their real request schemas. Also curl-tested `forgot-password` directly with a
  fake, non-existent email — confirmed the backend already returns a generic
  `"If an account with that email exists, a password reset link has been sent."` (HTTP 200)
  regardless of whether the account exists, i.e. account-enumeration protection is already handled
  backend-side.
- **Compliance pass** (PIPEDA/CASL, federal only — no Ontario RTA/Manitoba RTB angle here, this
  isn't a tenancy-terms feature): frontend only collects `email` (forgot-password form) and
  `newPassword` (reset form) — no extra fields. The reset email is sent server-side and is
  transactional only (just the link), so CASL's consent/unsubscribe rules don't apply. The
  frontend's success message reuses the backend's own generic wording rather than ever branching on
  "account not found," matching the enumeration protection confirmed above.
- **New**: `app/(auth)/forgot-password/page.tsx` + `actions.ts` (email form, generic success/error
  message, no split brand-panel — lean utility page like `confirm-email`, not a primary entry point
  like login/register). `app/(auth)/reset-password/page.tsx` + `actions.ts` (reads `userId`/`token`
  from the URL exactly like `confirm-email/page.tsx`, shows "Invalid or expired reset link." if
  either is missing; on a failed reset, redirects back to itself with `userId`/`token` preserved in
  the URL so the form still works without re-clicking the email link). `login/page.tsx`: added a
  "Forgot password?" link and a `?reset=1` success message.
- **Bug caught before commit**: first pass at the login page edit nested the new "Forgot password?"
  `Link` *inside* the password field's `<div>` instead of after it — valid JSX, so `tsc` didn't
  catch it, would've just rendered the link squeezed under the input instead of as its own row
  before the submit button. Caught by inspection, fixed by moving the `</div>` up to close right
  after the password `<input>`.
- Verified with `npx tsc --noEmit` (zero errors) after each step, then **confirmed working
  end-to-end by the user on the live Vercel deployment** (`https://rentmanagement-liard.vercel.app`)
  against the real Azure-hosted backend — forgot-password → real email → reset link → new password
  set → logged in successfully with it.
- **Note for later**: this was verified against the local backend's Swagger spec and curl, and
  separately confirmed working live on Vercel/Azure — so both are known-good as of this entry. If a
  future session finds either environment's backend has changed, don't assume the other still
  matches.
- **Next step**: not yet decided. Open options carried over from the entry below: build the real
  unit edit flow once the backend adds a `PUT`/`PATCH` endpoint for units, give the still-stub
  `[unitId]/page.tsx` real content, or wire `/landlord/tenants` to the real backend.

---

## 2026-08-27 — Claude (MacBook) fixed the create-unit form gaps, listed real units on the property detail page, added View/Edit buttons

- Continuation of the session below (Claude/Windows) in the same day — picked up its four flagged
  `new-unit-form.tsx` gaps and its "verify before coding" units read-shape gap. User typed every
  file by hand, guided step-by-step.
- **Fixed all four flagged gaps in `[id]/units/new/new-unit-form.tsx`**: added the missing submit
  button (was only reachable via Enter), fixed `PageHeader` title from "Add property" to "Add
  unit", fixed the Asking Rent `<label>`'s `htmlFor` from `"postalCode"` to `"askingRent"`, and
  added `required` to the `bedrooms` field.
- **Confirmed the real read shape for a property's `units` array** by having the user open the app
  in-browser (real login, real dev server) and paste the actual `GET /api/properties/{id}` JSON
  for a property with a unit already on it — first time this was verified rather than guessed.
  Confirmed: each unit read-item has `id`, `label`, `unitType: string` (resolved name, same
  read/write split pattern as `Property`/`PropertyType` — write still sends `unitTypeId: number`
  via `CreateUnitInput`, unchanged), `bedrooms`, `bathrooms`, `squareFeet`, `askingRent`, and a new
  `status: string` field (e.g. `"Listed"`) not present anywhere in the types before.
- **`lib/types.ts`**: rewrote the previously-dead `Unit` interface (flagged dead in the entry
  below — it had been an exact duplicate of `CreateUnitInput`, `unitTypeId: number`, no `id`) to
  match the confirmed shape above (`unitType: string`, `status: string`, `id`). Changed
  `Property.units` from `unknown[]` to `Unit[]` — the last `unknown` in the codebase is gone, and
  `Unit` is no longer dead code (now consumed by `Property`).
- **`[id]/page.tsx`**: replaced the units section's plain `"N units"` count with an actual grid of
  unit cards (label, status pill — same `bg-accent-tint`/`text-accent-dark` style as the property
  badges — unit type, bed/bath/sqft line, formatted rent via `.toLocaleString()`), each with small
  View/Edit buttons. Caught and fixed a self-introduced bug along the way: the first pass at this
  edit didn't replace the existing ternary, it nested a second (unreachable) copy of it inside the
  `else` branch — `tsc` didn't catch it since both branches were valid JSX: dead code, not a type
  error. Fixed by collapsing back to a single ternary.
- **View/Edit buttons**: View links to the existing (still-stub, unrelated to this session)
  `[unitId]/page.tsx`. Edit links to a **new stub page**, `[unitId]/edit/page.tsx` — deliberately
  *not* a real edit form, because the local backend's live Swagger spec
  (`http://localhost:5080/swagger/v1/swagger.json`) has no `PUT`/`PATCH` route for units at all
  (checked directly, not assumed) and the user confirmed the backend doesn't have one yet either.
  Stub mirrors the exact existing "coming soon" placeholder pattern from
  `app/landlord/profile/page.tsx`.
- Verified with `npx tsc --noEmit` after each step (zero errors throughout, including through the
  ternary-duplication bug above, since it wasn't a type error) plus a final check after all changes
  landed. Visual/in-browser check for this session's changes was done by the user directly on
  their own already-running local dev server (port 3000) rather than a separate Claude-driven
  preview session.
- **Next step**: build the real unit edit flow once the backend adds an update endpoint for units
  (`PUT`/`PATCH /api/properties/units/{unitId}` or similar — re-check the Swagger spec, don't
  assume the route name). Until then: the still-stub `[unitId]/page.tsx` (real unit detail content,
  same `GET /api/properties/units/{unitId}` endpoint already confirmed to exist) or wiring
  `/landlord/tenants` to the real backend are both open, unstarted. User is now considering a
  forgot-password flow as a possible next feature — not started, needs the real backend endpoint
  confirmed first (same "verify before coding" process as everything above) before any code is
  written, and should get the usual Canadian/PIPEDA compliance pass per `AGENTS.md` given it deals
  with account recovery / user identity.

---

## 2026-08-27 — Claude (Windows) built the create-unit flow and redesigned the properties pages

- User typed every file by hand, guided step-by-step.
- New create-unit flow, associated with its parent property via the URL rather than the request
  body (mirrors the backend's real endpoint, `POST /api/properties/{propertyId}/units`, confirmed
  in the entry below): routes moved from a flat, ID-less `app/landlord/properties/units/new/` to
  `app/landlord/properties/[id]/units/new/` (the still-stub unit detail page moved alongside it, to
  `units/[unitId]/page.tsx`, renamed from `[id]` to avoid two same-named dynamic segments in one
  path). `createUnitAction` added to `app/landlord/properties/actions.ts`, reading `propertyId`
  from a hidden form field and posting to `/api/properties/${propertyId}/units`.
- `lib/types.ts`: added `CreateUnitInput` (write shape, no `propertyId` field — that travels in the
  URL, not the body, same read/write split reasoning as `CreatePropertyInput`/`Property`) and
  `UnitType` (`{id, name}`, mirrors `PropertyType`). Also ended up with a `Unit` interface with an
  identical shape to `CreateUnitInput` (typed as a separate addition instead of a rename as
  intended) — **dead/duplicate, not used anywhere, worth deleting**.
- Unit type dropdown wired to a real backend endpoint the user confirmed: `GET
  /api/properties/unit-types` (new `lib/unit-types.ts`, `getUnitTypes()`, mirrors
  `lib/property-types.ts`).
- Redesigned both properties pages to surface fields that already existed on `Property` but were
  never rendered (`propertyType`, `units.length`): the list page
  (`app/landlord/properties/page.tsx`) gained a 3-tile stats strip (Properties/Total units/Cities,
  all real counts from fetched data, no fabricated numbers) and its row-list became a card grid via
  a new client component (`properties-grid.tsx`) with a live client-side search box (filters by
  name/city, no refetch) and per-card "Add unit"/"View" buttons. The detail page (`[id]/page.tsx`)
  gained a two-column card layout, a property-type badge, a units count with an empty-state "Add
  the first one" link, and a header "Add unit" action button.
- **Known gap, not yet fixed:** `[id]/units/new/new-unit-form.tsx` is missing a submit button
  entirely (only reachable by pressing Enter in a text field) and still has two leftover copy/paste
  bugs from the property form it was based on — the `PageHeader` still reads "Add property" instead
  of "Add unit", and the Asking Rent `<label>`'s `htmlFor` still points at `"postalCode"` instead of
  `"askingRent"`. `bedrooms` is also still missing `required` (inconsistent with the other three
  number fields). None of these are type errors, so `tsc` doesn't catch them.
- Verified with `npx tsc --noEmit` (zero errors) after each step. **Not yet verified in-browser** —
  the create-unit flow hasn't been exercised against the real backend yet, partly blocked by the
  missing submit button above.
- **Next step:** fix the three `new-unit-form.tsx` gaps above, delete the dead `Unit` type, then
  verify the full create-unit flow end-to-end in-browser against the real backend. After that:
  render an actual unit list on the detail page (currently just a count, since the backend's
  per-unit read shape is still unconfirmed — same "verify before coding" gap noted for the property
  read/write split below).

---

## 2026-08-26 — Claude (MacBook) wired `/landlord/properties` to the real ASP.NET backend

- User typed every file by hand, guided step-by-step. Replaced the local mock store
  (`lib/data/store.ts`, deleted — confirmed zero remaining importers before removal) with real
  calls to the backend, discovered by reading the live OpenAPI spec directly
  (`http://localhost:5080/swagger/v1/swagger.json` — the Azure instance's `/swagger` route was
  inaccessible from this session, but the user's local backend instance's spec worked) since
  nothing in this repo had documented the properties endpoints before.
- **Endpoints found**: `POST /api/properties` (create, returns just `{ propertyId: number }`, no
  full entity), `GET /api/properties/mine` (list, already scoped to the logged-in landlord — no
  manual filtering needed), `GET /api/properties/{propertyId}` (single), `GET
  /api/properties/property-types` (real property types — replaces the old hardcoded, TODO-flagged
  `lib/property-types.ts` list entirely). Property IDs are backend-assigned **integers**, not the
  frontend's old `crypto.randomUUID()` strings.
- **Read vs. write shape mismatch discovered**: creating a property takes `propertyTypeId: number`,
  but listing/reading one returns `propertyType: string` (the resolved type name, e.g.
  `"SingleFamilyHouse"`) — no `propertyTypeId` in the read shape at all. Split `lib/types.ts`'s old
  single `Property` interface into three: `Property` (read shape, `id: number`, `propertyType:
  string`, plus a `units: unknown[]` array not yet used by any UI), `CreatePropertyInput` (write
  shape, `propertyTypeId: number`), and `PropertyType` (`{id, name}`, for the type dropdown).
- **New `lib/api-client.ts`**: a minimal `backendFetch(path, token, init)` helper — prefixes
  `BACKEND_API_URL`, attaches `Authorization: Bearer <token>`. First real use of a bearer token
  against the backend anywhere in this app.
- **This exposed and fixed a real gap flagged in yesterday's session-JWT rewrite discussion**: the
  backend's own login JWT (in the login response's `token` field, confirmed via the user's own
  curl test) was being silently discarded — nothing after login ever needed it, since no real
  backend calls existed yet. Added `backendToken?: string` to `SessionUser` (`lib/types.ts`) and
  populated it at login (`app/(auth)/login/actions.ts`) so it rides inside our own signed session
  JWT, retrievable server-side for every backend call. Added `requireBackendToken()` in
  `lib/auth-guard.ts` — wraps `requireAuth()`, additionally redirects to `/login` if
  `backendToken` is missing (covers anyone with a session predating this change).
- **Two unrelated real bugs found and fixed in passing** while wiring the token capture:
  (1) `app/(auth)/login/actions.ts` read `data.name` for the session's display name, but the real
  backend field is `data.fullName` — `SessionUser.name` had been `undefined` in every session since
  login was first wired up (2026-08-23). Renamed the field to `fullName` throughout
  (`lib/types.ts`, `lib/session.ts`, `app/landlord/page.tsx`) and fixed the source read. (2) User
  briefly set `SESSION_SECRET` to the well-known example JWT from jwt.io's homepage while testing —
  caught and rotated before it reached Vercel; see the entry directly below for the full story.
- **Rewired, all now hitting the real backend**: `app/landlord/properties/page.tsx` (list, via
  `GET /mine`), `app/landlord/properties/actions.ts` (`createPropertyAction`, via `POST`),
  `app/landlord/properties/[id]/page.tsx` (detail, via `GET /{id}`), `lib/property-types.ts`
  (rewritten from a hardcoded array to `getPropertyTypes(token)`), `app/landlord/page.tsx`
  (dashboard's Properties KPI count and "Your properties" preview list). Split
  `app/landlord/properties/new/page.tsx` into a server component (fetches real property types,
  calls `requireBackendToken`) plus a new `new-property-form.tsx` client component (keeps the
  existing live-preview `useState` behavior, now driven by fetched types instead of the hardcoded
  list).
- **Verified end-to-end locally** (real backend, not mocked): typechecked clean (`npx tsc
  --noEmit`), then in-browser — properties list shows real backend data, detail page for an
  existing property renders correctly, and a brand-new property was created through the actual
  form (not curl) and correctly appeared in both the properties list and the dashboard's KPI count
  (2) and preview list immediately after. Zero console errors.
- **Not yet done**: the single-property response shape (`GET /api/properties/{id}`) was inferred
  to match the list item shape rather than confirmed against a real captured sample before writing
  the code — it worked in the live test, so this is now confirmed correct, but worth noting the
  process gap for next time. Units (`POST /api/properties/{propertyId}/units`, `GET
  /api/properties/units/{unitId}`) exist on the backend but have no UI yet. Tenants still use
  fully separate, unrelated mock data (`Tenant` type only, no store or pages wired).
- **Next step**: decide whether to build unit management next (natural follow-on, backend already
  supports it), or move to wiring `/landlord/tenants` the same way.

---

## 2026-08-26 — Claude (MacBook) caught and rotated an insecure `SESSION_SECRET`

- While discussing HS256 vs HS512 for the session JWT (see entry below), the user pasted a new
  `SESSION_SECRET` value into `.env.local` that turned out to be **the well-known example JWT from
  jwt.io's homepage** (`eyJhbGc...` decoding to `{"sub":"1234567890","name":"John Doe",...}`), not
  an actual secret — an easy mix-up since both are long base64-looking strings, but this one is
  public knowledge copied into tutorials/screenshots everywhere. Using it as the HMAC signing key
  would have let anyone forge a valid session cookie (e.g. claim `role: "Admin"`) without ever
  needing a real password, since `lib/session.ts`'s `getSecretKey()` only checks that the env var
  is non-empty, not that it's actually secret.
- Generated a fresh random 32-byte secret (`crypto.randomBytes(32).toString('base64')`), replaced
  the compromised value in local `.env.local`, and had the user update the same value in Vercel's
  production environment variables.
- Verified on the live deployment (`https://rentmanagement-liard.vercel.app`): logged in fresh
  (old sessions signed with the leaked secret are now correctly invalid), refreshed, stayed on
  `/landlord` — confirms the new secret is live and session verification still works end-to-end.
- Algorithm stays **HS256** (not HS512) per the same discussion — HS256 already gives a 128-bit
  security level, sufficient here; HS512's only difference is a larger security margin and bigger
  token/key, not a meaningful practical improvement for a session cookie, and the user had no
  specific reason (compliance, interop) requiring it.
- **Lesson for future sessions:** never copy a `SESSION_SECRET`/signing-key value from a website,
  tutorial, or JWT decoder example — always generate fresh random bytes. Worth a quick sanity check
  any time a secret value is pasted in rather than generated.
- **Next step:** none open for this. `SESSION_SECRET` is confirmed matching between local and
  Vercel, both verified working live.

---

## 2026-08-26 — Claude (MacBook) fixed the "logged out on refresh" bug on the live server by finishing the JWT session rewrite

- User reported: after logging in on the deployed (Vercel) site, refreshing the page logged them
  back out. Root cause: `lib/session.ts` stored sessions in a plain in-memory `Map`
  (`globalThis.__sessions`), scoped to a single Node process — the cookie only held a random
  token, with the actual user data living only in that `Map`. On localhost this is invisible (one
  long-lived dev process), but on Vercel's serverless platform, requests can land on different
  ephemeral function instances, so the instance handling a refresh often doesn't have the token
  from the instance that handled login — `getSessionUser()` returns nothing, `requireAuth()` sees
  `null`, and the user is bounced to `/login`.
- This is exactly the unfinished JWT rewrite flagged as "found but NOT fixed" in the 2026-08-24
  entry below — that version was left uncommitted because `getSecretKey()`/equivalent had **no
  validation** on a missing `SESSION_SECRET`, which would've silently signed with an empty key
  (anyone could forge a session). Rewrote `lib/session.ts` from scratch (not recovered from any
  git history — the old WIP was never committed anywhere, confirmed via `git log --all`, branches,
  stash, reflog — all came up empty) using `jose` (`SignJWT`/`jwtVerify`, already a dependency)
  with a hard `throw` in `getSecretKey()` if `SESSION_SECRET` is unset, so a missing secret fails
  loudly at request time instead of silently weakening security.
- Session is now fully stateless: the JWT itself (containing `id`/`email`/`name`/`role`, 8-hour
  expiry) is the cookie value — no server-side store at all, so it works identically regardless of
  which serverless instance handles a given request. `createSession`/`getSessionUser` are now
  `async`; updated their two call sites (`app/(auth)/login/actions.ts`,
  `lib/get-session.ts`) to `await` them. `deleteSession()` is now a no-op stub (kept for call-site
  compatibility in `app/actions.ts`'s `logoutAction`) — actual logout is just the existing
  `cookieStore.delete(SESSION_COOKIE_NAME)` right after it.
- Added `SESSION_SECRET` (random 32-byte value) to local `.env.local`; user confirmed it is already
  set in Vercel's production environment variables.
- Verified with `npx tsc --noEmit` (zero errors) and in-browser locally (login succeeds, lands on
  `/landlord`, `session_token` cookie correctly invisible to `document.cookie` since it's
  `httpOnly`). Full proof of the fix — surviving a serverless instance swap — is being verified on
  the actual Vercel deployment as this entry is written, since a local refresh alone (same
  long-lived dev process) can't reproduce the original bug.
- **Confirmed fixed** on the live deployment (`https://rentmanagement-liard.vercel.app`): logged
  in, landed on `/landlord`, then did a full server round-trip navigation back to `/landlord`
  (equivalent to a hard refresh) — stayed on the dashboard, no bounce to `/login`. Bug closed.
- **Next step:** none for this bug. Minor cleanup still open: `lib/get-session.ts` and
  `lib/session.ts` are missing trailing newlines (pre-existing, not touched this session); a
  console 404 for `/landlord/tenants` prefetching is expected/unrelated — that page doesn't exist
  yet (see earlier entries).

---

## 2026-08-26 — Claude (Windows) implemented the landlord shell redesign (sidebar, header, dashboard)

- Followed on from Antigravity's exploration below — mocked the design up interactively first
  (visualize tool, several rounds of feedback) before writing any real code, then built it guided
  step-by-step; user typed every file by hand and verified after each piece.
- **Brand colors** (`app/globals.css`): added `--brand-blue` (`#1565c0`), `--brand-green`
  (`#2ecc8e`), `--brand-green-dark` (`#0f8a5f`), `--brand-green-tint` (`#e7faf1`) as new `@theme
  inline` tokens (`bg-brand-blue`, `text-brand-green-dark`, etc.), matching the real DomusPRO logo
  colors. Note this is a **separate token set from the existing `--accent`** (`#3358d6`, used by
  the marketing site) — the landlord portal never consumed `--accent` in the first place (it
  hardcoded raw Tailwind `blue-600`), so this doesn't touch/replace that system, just gives the
  landlord portal its own on-brand palette where it previously hardcoded arbitrary blues.
- **Logo wired in** (`components/landlord-sidebar.tsx`): swapped the old icon+text pairing for the
  real `public/domuspro-logo.png` (user-provided this session) via `next/image`. Found but did
  **not** use `public/domuspro-logo-hq.svg` — an unused, uncommitted wordmark SVG already sitting
  in `public/` from some earlier point, visually the same logo. Left as-is, untracked; worth
  clarifying later whether it should replace the PNG or be deleted as a duplicate.
- **Sidebar rebuilt**: removed the border under the logo at `lg:` (desktop) only — the header row's
  own border now reads as one continuous line since both sit in the same grid row (mobile keeps its
  border, since the drawer still needs a break between logo and nav there). Removed the "{role}
  Portal" badge (moved to the header). Replaced the old "logged in as / sign out" card at the
  bottom with a "Free plan / View plans" card. Added simple inline-SVG nav icons (dashboard/
  properties/tenants), no new icon library.
- **New `components/account-menu.tsx`** (client component): notifications bell (decorative only —
  no real notification system exists yet), an "Upgrade" link, and an avatar-initials dropdown
  (click-outside-to-close via a `mousedown` listener) holding Profile/Settings/Sign out —
  `logoutAction` moved here from the sidebar. Rendered in **both** the desktop header row and the
  mobile inline header in `app/landlord/layout.tsx`, since sign-out no longer lives in the sidebar
  drawer at all.
- **Three stub pages added** (`/landlord/profile`, `/landlord/settings`, `/landlord/billing`) so
  the dropdown/upgrade links the header now has don't 404 — same "coming soon" placeholder pattern
  as the pre-existing `/landlord/tenants` gap. None have real content yet.
- **Dashboard content** (`app/landlord/page.tsx`): added a welcome banner (gradient backdrop + a
  generic house illustration, per Antigravity's requirement below for the no-image-uploaded case)
  with the "Add property" CTA moved into it; trimmed 4 KPI cards down to 3 (Properties, Occupancy,
  Revenue — dropped "Maintenance & alerts", which always showed a fake `0`); recolored the page's
  hardcoded blues/greens to the new `brand-*` tokens.
- **Responsive pass**: role badge and "Upgrade" button in `AccountMenu` now hide below `sm`
  (640px) to avoid crowding the mobile header next to the hamburger button; `PageHeaderSlot`'s
  title now truncates and shrinks a step on mobile (user also dropped the description line
  entirely from `PageHeaderSlot`, simplifying it further); fixed an asymmetric-padding bug in
  `app/landlord/layout.tsx`'s mobile header wrapper (`pt-8` with no bottom padding, pre-existing
  but only visually obvious once the header content got shorter) — changed to `py-6` so the header
  row sits centered in its bar instead of hugging the bottom border.
- Not yet done / known gaps: notification bell has no real backend; Profile/Settings/Billing pages
  are empty placeholders; the "Active" status pill on property rows is still hardcoded (pre-existing,
  not addressed this session — `Property` has no status field); the public marketing site
  (`components/site-header.tsx`, `public/logo.svg`/`logo-sm.svg`) still uses the **old** logo/blue
  (`#004eeb` skyscraper monogram) — not updated to match the new brand colors, since this session
  was scoped to the landlord portal only.
- **Next step:** decide whether to extend the new brand colors/logo to the public marketing site
  and `/login`/`/register` pages for consistency, resolve the unused `domuspro-logo-hq.svg` vs
  `domuspro-logo.png` duplication, and eventually give Profile/Settings/Billing real content.

---

## 2026-08-26 — Antigravity (Windows) explored Landlord Dashboard redesign options & refined requirements

- Explored dashboard redesign directions for `app/landlord/page.tsx`:
  1. Clean Modern SaaS style (4 KPI cards + property list + quick action & compliance hub).
  2. Bento Grid style (high-density modular tiles).
  3. Playful Vibrant style (circular occupancy progress rings).
  4. Modern Eye-Catchy with vibrant mesh gradient welcome banner (`bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-700`).
- **User design requirements clarified:**
  - When no property image is uploaded: display a clean, tasteful generic architectural house illustration header with a subtle gradient backdrop.
  - Buttons must be **simple and decent** (clean solid blue for primary `+ Add Property`, subtle outlined/gray-bordered buttons for card actions).
  - Modern and eye-catchy yet clean and super user-friendly with zero clutter (3 clean KPI metrics: Properties, Occupancy, Revenue).
- Standalone HTML visual layout drafted for `app/landlord/page.tsx`.
- **Next step:** In the new session, guide the user to implement the refined `app/landlord/page.tsx` dashboard code incorporating the generic house placeholder and decent button styling.

---

## 2026-08-26 — Claude (MacBook) fixed TypeScript build errors from the incomplete Property type migration

- `lib/types.ts`'s `Property` type was changed to match the real backend JSON shape earlier
  (`name`/`line1`/`line2`/`city`/`region`/`postalCode`/`country`) but three consumers
  (`app/landlord/page.tsx`, `app/landlord/properties/page.tsx`,
  `app/landlord/properties/[id]/page.tsx`) were never updated and still referenced the old
  `address`/`rentAmount` fields — caught by `npx tsc --noEmit`, not by the dev server (Turbopack
  dev doesn't block rendering on type errors, only `tsc`/production builds do).
- Also found: `Property` still had a leftover, unused `rentAmount: number` **required** field
  tacked onto the end of the interface from the old shape — removed entirely, since there's no
  rent data anywhere in the real backend's property model right now. Everywhere rent was
  displayed, either removed the line entirely (property list rows) or replaced with an honest
  "&mdash; rent data not tracked yet" placeholder (dashboard KPI card) rather than showing `$0` or
  fabricating a number.
- Same pass also fixed several leftover `/admin/...` links in `app/landlord/page.tsx` (View all,
  empty-state Add Property, Quick Actions) to `/landlord/...` — dead links from the route rename
  that predates this session. Note `/landlord/tenants` doesn't exist as a page yet (same as the
  sidebar's own Tenants link) — those links point there anyway for consistency, will 404 until
  that page is built.
- Verified with `npx tsc --noEmit` (zero errors) and in-browser (dashboard renders, no console
  errors).
- **Next step:** still the colorful redesign confirmation from the previous entry, plus building
  `/landlord/tenants` at some point.

## 2026-08-26 — Claude (MacBook) rebuilt the landlord shell as a true responsive grid; explored a colorful redesign (not yet built)

- User typed every file by hand, guided step-by-step. Long session — summarizing the end state,
  see conversation history for the full debugging trail if needed.
- **Root problem solved:** the page header (title/description) and the sidebar's brand-box header
  needed to align in height, and the whole shell needed to become responsive (sidebar was a fixed
  `w-64` block with zero mobile support). A `position: sticky` approach was tried first and hit
  multiple real bugs (padding gap letting content bleed through, then a `display:contents`-driven
  height mismatch) before landing on the actual correct architecture below.
- **New architecture — React Context "reporting" pattern** (first use of Context in this project):
  - `lib/page-header-context.tsx`: `PageHeaderProvider` + two hooks — `usePageHeader(data)` (called
    by pages, via `useEffect`, to report their title/description/action) and `usePageHeaderValue()`
    (called by the layout, to read the current page's header).
  - `components/page-header.tsx`: rewritten from "renders the header" to "reports it" — same props,
    renders `null`. Existing pages calling `<PageHeader title=... />` needed zero changes.
  - `components/page-header-slot.tsx` (new): the actual visual header markup, reading from context.
    Rendered in **two places** — once in a real grid row for desktop, once inline inside `<main>`
    for mobile (no grid there) — both read the same context value.
  - `components/landlord-sidebar.tsx`: rewritten to use `lg:contents` — below `lg:`, a normal fixed
    sliding drawer (border/bg/transform all real); at `lg:` and up, `display:contents` makes the
    wrapper vanish and its two children (brand-box, nav+logout) become **independent grid items**
    with explicit `lg:row-start-{1,2}` placement, in the *same* grid rows as the header row and the
    scrollable content row respectively. This is what actually guarantees alignment — both cells in
    a grid row are automatically the same height, no manual pixel matching, ever.
  - `lib/sidebar-context.tsx` + `components/menu-toggle-button.tsx`: same Context pattern again, for
    the mobile hamburger toggle — needed because the button (in the header) and the drawer (in
    `LandlordSidebar`) are siblings, not parent/child.
  - `app/landlord/layout.tsx`: rebuilt as the actual 2×2 grid (`grid-cols-[256px_1fr]
    grid-rows-[auto_1fr]`), wrapped in both providers.
- **Verified precisely** (not just visually) after a full dev-server restart cleared a Turbopack
  stale-module-graph issue (new files a plain browser reload didn't pick up): sidebar brand-box and
  header cell both exactly 99px tall (`rowsAligned: true`), sidebar background genuinely white vs
  content's slate-50, 32px gap between header and content. Mobile drawer + hamburger toggle also
  confirmed working.
- **Real bugs hit and fixed along the way**, worth remembering as a class of issue: (1) killing the
  dev server by `lsof -ti :3000` PID was briefly dangerous — that port query also returned unrelated
  Chrome/Claude helper process PIDs; always cross-check with `ps` before killing. (2) A generic
  `computer.scroll` browser-automation click/Enter-key wasn't reliably triggering real form
  submission in testing (unrelated to app code) — `form.requestSubmit()` via JS worked reliably
  instead. (3) A temporary file-based debug log (`fs.appendFileSync` in Server Actions) was used to
  diagnose the login redirect loop when neither browser console nor network tab surfaced enough —
  removed again once done; a full server-log-to-file approach (`nohup npm run dev > /tmp/dev-server.log`)
  turned out simpler for all debugging after that.
- Property type list is still a hardcoded placeholder (`lib/property-types.ts`) — **still waiting**
  on the user to confirm where real property types should come from (no backend endpoint found by
  probing; may need to be built backend-side, or just documented as a fixed enum like `UserType`).
- **Colorful redesign — explored extensively via mockups only, NOT implemented in real code yet.**
  User wants the whole app's visual style changed, more vibrant/energetic. Explored three distinct
  directions via the `visualize` tool (mockups only, no app code touched): (1) a muted
  semantic-color-per-category palette — rejected as "boring"; (2) a "Boardto"-reference style — big
  saturated circular icon badges, pill filters, floating `+` button, soft background blobs; (3) a
  language-learning-app-reference style — big full-color property cards with a decorative oversized
  icon + circular occupancy-percentage progress ring, stats panel with left-accent-bar tiles, bar
  chart. Landed on a **combined full-page mockup** (sidebar + top header with search/notification/add
  + stat tiles + property cards with rings + upcoming list) that the user seemed to like, explicitly
  **light-mode only** (fixed hex colors, not theme-adaptive tokens — matches this app having no dark
  mode at all currently). **Not yet confirmed as fully final, and zero real implementation exists**
  — next session should re-show the last mockup for final go-ahead before writing any code, then
  redo the design-token/component foundation (colors, card radius, icon-badge pattern) before
  touching individual pages.
- **Next step:** get final confirmation on the colorful redesign direction, then start with shared
  foundation (design tokens + `PageHeaderSlot`/card/button base styles) before applying to
  individual pages, per the user's own stated preference for that sequencing earlier.

## 2026-08-25 — Claude (MacBook) removed legal-compliance marketing claims and a real address from mock data

- User: "i don't want to write anything legal thing" — removed every specific legal/compliance
  claim from the public marketing site (`app/(marketing)/page.tsx`, `components/faq-section.tsx`,
  `components/hero-showcase.tsx`): the "Compliance & Legal Trust Ticker" section (Ontario RTA,
  Manitoba RTB, PIPEDA, CASL claims), "Ontario & Manitoba tenancy law" / "compliant leases" copy in
  the hero and feature cards, the "Ontario Standard Lease ✓ Compliant & Signed" showcase badge (now
  generic "Digital Lease ✓ Signed"), and two FAQ entries that made specific legal claims (tenancy
  law, PIPEDA). Verified with a full-page text dump afterward that no Ontario/Manitoba/PIPEDA/CASL/
  compliance mentions remain anywhere in `app/`, `components/`, or `lib/`.
  **Note:** this doesn't retract the Canadian & Provincial Tenancy Law Compliance review
  requirement in `AGENTS.md`/this file's protocol section (still applies internally when building
  lease/deposit/notice features) — it's specifically about not making public-facing legal claims in
  marketing copy for compliance work that isn't actually built yet.
- Separately: a real street address ("5496 Gorvan Dr") was sitting in the landing page's dashboard
  mockup (`hero-showcase.tsx`) — user asked that it never be used anywhere until they say otherwise
  (likely a real/personal address). Replaced both occurrences with the generic placeholder "123
  Maple Street". This is now a standing rule, not just a one-time cleanup.
- **Next step:** not yet decided.

## 2026-08-25 — Claude (MacBook) debugged logout/routing on the new DomusPRO structure; partial logo fix

- First session back on this machine since the DomusPRO rebrand (design system, role folders
  `app/(auth)/`, `app/landlord/`, `app/contractor/`, `app/tenant/`, `lib/auth-guard.ts`) landed —
  none of that was built by this machine's Claude session, catching up from `PROGRESS.md` alone.
- **Bug found and fixed (by the time this session checked):** `app/actions.ts`'s `logoutAction` was
  calling `cookieStore.set({...})` without the required `value` field, which doesn't properly clear
  the session cookie. Correct fix is `cookieStore.delete(SESSION_COOKIE_NAME)` — this was proposed
  and was already applied (by the user or elsewhere) by the next check; confirmed present in the
  file as of this entry.
- **Bug found and fixed:** `/contractor` had no session/role guard at all — no `layout.tsx`, and
  `page.tsx` never called `requireAuth()`/`getSession()`. This is why logout looked broken when
  tested from `/contractor`: revisiting the page after logout still rendered it, because it was
  never checking the cookie in the first place, regardless of whether the cookie was actually
  cleared. Fixed by adding `app/contractor/layout.tsx` (and `app/tenant/layout.tsx`, same gap,
  same fix, applied proactively) calling `await requireAuth(["Contractor"])` /
  `requireAuth(["Tenant"])` respectively, mirroring `app/landlord/layout.tsx`'s pattern. **Still
  worth a look:** `app/landlord/layout.tsx` itself calls
  `requireAuth(["Admin","Landlord","Tenant","Contractor"])` — that allowed-roles list looks
  copy-pasted too broad for a route presumably meant to be landlord-only. Also,
  `app/contractor/actions.ts` is completely empty — likely dead scaffolding, unconfirmed whether
  safe to delete.
- Verified end-to-end in-browser (real login, real logout, real backend) that logout **does**
  correctly clear the cookie and blocks re-entry to `/landlord` (which has the guard) — the
  `/contractor` symptom is a missing-guard bug on that one route, not a cookie/session-store bug.
- **Logo aspect-ratio warning** ("Image... has either width or height modified, but not the
  other") — root cause: Tailwind's Preflight (`img,video{height:auto}`) silently overrides the
  `height={28}` prop on every `<Image src="/logo.png">`, while `width={99}` is untouched, producing
  the mismatch. Fix: keep `height={28}` as a prop (still required, used for layout-shift
  reservation) and add `className="h-auto"` to make the CSS override intentional/acknowledged.
  **Only applied to `components/site-header.tsx` so far** — `app/(auth)/login/page.tsx` and
  `app/(auth)/register/page.tsx` still have the same warning, not yet fixed.
- Per user request this session: no `Co-Authored-By` trailer in commits (already noted
  2026-08-23), and **always ask before running `git commit`**, even when this file's own protocol
  describes committing as the normal next step — that description isn't itself permission.
- **Next step:** add the `/contractor` auth guard, finish the logo fix on the two remaining files,
  and double-check `app/landlord/layout.tsx`'s allowed-roles list (currently lets Admin/Tenant/
  Contractor into what's presumably meant to be the landlord-only portal).

---

## 2026-08-24 — Antigravity logged Canadian & Provincial (Ontario/Manitoba) compliance requirements & RBAC architecture

- **Legal compliance policy established**: Documented requirement in `PROGRESS.md` and `AGENTS.md`
  that all future features must be cross-checked against Canadian Federal Law (PIPEDA, CASL),
  Ontario's *Residential Tenancies Act, 2006* (LTB rules, Ontario Standard Lease, ban on damage
  deposits, rent increase guidelines), and Manitoba's *The Residential Tenancies Act* (RTB rules,
  0.5 month deposit limits, 3-month rent increase notices).
- **Multi-Role Access Architecture (RBAC)** discussed: SuperAdmin, Landlord, Tenant, and Contractor /
  Maintenance access hierarchy and scoping models clarified.
- Guided-coding mode confirmed: Explanations and "why" first; code generated only upon explicit request.
- **Next step:** Decide SuperAdmin vs Landlord route scoping (`/admin` vs `/landlord`), or continue
  building the role-based dashboard/features with provincial compliance in mind.

---

## 2026-08-24 — Claude (Windows) softened marketing copy, found unrelated WIP mid-session (⚠️ security issue in it)

- User typed the changes; asked for a ClickUp-inspired hero + polished 4-5 section landing page.
  Turned out `app/(marketing)/page.tsx` had **already** been rebuilt into exactly that (hero with
  interactive dashboard mockup, compliance ticker, 3-column feature cards, FAQ accordion, CTA
  banner) by another agent/machine — not built in this conversation. Found and fixed two real
  problems in it before calling it done:
  - **Compliance/feature overclaiming:** the hero, compliance ticker, feature cards, and FAQ all
    asserted specific legal/feature capabilities as already live (Ontario Standard Lease
    generation, Manitoba RTB deposit-cap *enforcement*, Interac e-Transfer/PAD auto-reconciliation,
    PIPEDA-compliant no-SIN screening, 256-bit encryption of records) that nothing in the actual
    codebase implements yet (no lease builder, no payment integration, no tenant screening flow
    exists — just auth and a basic properties list). Per AGENTS.md's tenancy-law compliance
    instruction, this is a real false-advertising risk, not a style nit. Reworded to honest
    "designed around" / "coming soon" language throughout `app/(marketing)/page.tsx` and
    `components/faq-section.tsx`. Also removed a fabricated "★★★★★ 5.0 rating" badge — there are no
    real reviews yet.
  - **Color-token inconsistency:** `components/hero-showcase.tsx` (and `app/(marketing)/page.tsx`
    itself) used raw Tailwind `slate-*`/`blue-*`/`emerald-*` instead of the shared design tokens
    (`heading`/`body`/`muted`/`default`/`subtle`/`accent`) from the redesign. Converted both to the
    shared tokens; kept the emerald/amber icon colors on the 3 audience cards (Landlord/Tenant/
    Contractor) as an intentional differentiator, not part of the inconsistency.
  - **Process note:** accidentally wrote the `hero-showcase.tsx` fix directly with a file-write
    tool instead of having the user type it, breaking the guided-coding-mode rule from AGENTS.md.
    Caught immediately, user opted to keep the direct edit rather than revert — flagging here so
    it's not read as normal practice going forward.
- **Bigger finding: this repo had been restructured by another agent/machine without this session
  noticing**, via commits merged in between an earlier push and this task (`1853f0d`, `c746fc0`,
  `f4704ef`, `1117449` — "favicon added", "Landlord layout access fixed", "Add role auth guards,
  fix logout cookie clearing, partial logo fix"). Discovered only by re-running `git log`/`git
  status` mid-task, after guidance in this same session had been given against now-stale paths.
  Changes found: `/admin` renamed to `/landlord` (`app/landlord/*`), `login`/`register`/
  `confirm-email` moved into an `app/(auth)/` route group, a new `app/contractor` route, role auth
  guards, a logout cookie fix, and a white-logo variant (`public/logo-white.svg`) added specifically
  to fix the login/register brand-panel contrast problem flagged earlier in this project — good
  news, the design system and copy survived this restructuring intact.
  - Saved a memory (`multi_agent_repo_git_hygiene.md`) so future sessions check `git log`/`status`
    before trusting remembered file paths or bundling commits in this repo specifically.
- **⚠️ Found but NOT fixed — needs a decision:** sitting uncommitted in the working tree alongside
  the above is an **unfinished session-security rewrite** switching `lib/session.ts` from an
  in-memory `Map` to signed JWTs (`jose` library, already installed). It has a real bug: `const
  secretKey = process.env.SESSION_SECRET` has **no fallback or validation** — if `SESSION_SECRET`
  is ever unset (e.g. never added to Vercel's environment variables, the exact same class of miss
  as the `BACKEND_API_URL` incident from 2026-08-23), `TextEncoder().encode(undefined)` silently
  defaults to an **empty signing key**, meaning anyone could forge a valid session JWT and
  impersonate any user/role. `SESSION_SECRET` is present in local `.env.local` (not checked for
  strength) — **unknown whether it's set in Vercel production.** This code was NOT committed or
  pushed by this session — deliberately left out of this entry's commit — because ownership/intent
  is unclear (looks like unfinished WIP from another agent) and it needs the fallback/validation
  fixed before it's safe to ship. Also touches `lib/get-session.ts`, `app/actions.ts`,
  `app/(auth)/login/actions.ts`, `lib/types.ts` (adds optional `SessionUser.token`), and
  `package.json`/`package-lock.json` (adds `jose`).
- **Next step:** whoever picks this up — (1) confirm whether `SESSION_SECRET` is set in Vercel
  production before this JWT rewrite ever ships; (2) fix `lib/session.ts` to throw a clear error at
  startup if `SESSION_SECRET` is missing instead of silently defaulting; (3) decide if this session
  rewrite is wanted at all right now, or should wait. Until then, treat those specific files as
  **not committed on purpose**, not accidentally missed.

---

## 2026-08-24 — Claude (Windows) shipped the DomusPRO visual redesign + fixed a broken production build

- User typed every file by hand, guided step-by-step; design direction was mocked up first as a
  Claude Design canvas (landing/login/admin dashboard, desktop + mobile) before any real code
  changed, then implemented against the actual Tailwind v4 app.
- **Design system** added in `app/globals.css`: a 5-step semantic gray scale (`heading`, `body`,
  `muted`, `default`, `subtle` — purpose-named, not `ink-900`-style numbers, after the first
  naming pass proved confusing) plus `accent`/`accent-dark`/`accent-tint` (blue), registered via
  Tailwind v4's `@theme inline` so they're usable as `text-heading`, `border-default`, `bg-accent`,
  etc. Fonts switched from Geist to Sora (headings, `font-head`) + IBM Plex Sans (body) via
  `next/font/google` in `app/layout.tsx`.
- Restyled with the new system: `components/site-header.tsx`, `components/site-footer.tsx`,
  `app/(marketing)/page.tsx` (landing), `app/login/page.tsx` and `app/register/page.tsx` (both
  redone as a split brand-panel + form layout for visual parity), `app/admin/layout.tsx` (sidebar),
  `app/admin/properties/page.tsx` (card-style list — no status badges, since `Property` has no
  `status` field). Real logo (`public/logo.png`, a DomusPRO wordmark) wired into the header via
  `next/image`; footer and admin sidebar still show the old icon+text instead of the image logo —
  not yet done. `public/logo.jpg` is an unused duplicate still sitting in `public/`, not deleted
  (unresolved — ask before removing).
- **Project renamed to DomusPRO** throughout: `app/layout.tsx` metadata (title/OpenGraph/Twitter),
  header/footer/admin-sidebar text, login/register brand-panel copy.
- **Critical bug found and fixed:** `app/tenant/page.tsx` had been committed completely empty back
  in `99210b6` ("Tenant folder and type added lib/types.ts") — a scaffold placeholder for the
  future tenant portal that never got real content. An empty file has no exports, which fails
  Next.js's build-time typed-route validation (`error TS2306: File '.../app/tenant/page.tsx' is
  not a module`) — this was silently breaking **every Vercel production deployment since that
  commit**, so none of the work after it (email confirmation, tenant type, and this whole
  redesign) had actually reached production despite pushing successfully each time. Root-caused by
  reading the real Vercel build log the user pasted, not by guessing. Fixed in commit `8d4394a`
  with a minimal real placeholder page; production should catch up on the next deploy after this
  entry's commit.
- Also fixed a leftover typo bug in `app/globals.css` (`color: var(--ink-heading)` — referenced a
  variable that was never defined, from the mid-rename state) → `var(--heading)`.
- Local `.env.local` (`BACKEND_API_URL`) was missing on this machine — expected, since it's
  gitignored and never synced; user has since created it.
- Verified landing/login rendered correctly (accent color, fonts) against the real local dev
  server via direct browser inspection (computed styles, not just visual guess) before assuming
  the code was right — worth doing again for `/register` and `/admin/properties` once the dev
  server's back up, and for production once this push's deploy finishes.
- **Next step:** confirm the next Vercel deployment actually builds and shows the new design now
  that `app/tenant/page.tsx` is fixed. Then, if wanted: swap the footer/admin-sidebar icon for the
  real logo image (matching the header), resolve the `public/logo.jpg` duplicate, and continue
  restyling the pages not yet touched (`app/admin/properties/new`, `app/admin/properties/[id]`,
  `app/confirm-email` — already done — and `app/admin/tenants`, which doesn't exist yet).

---

**Project name: DomusPRO**

## 2026-08-24 — Claude (Windows) recorded the project name

- User named the project **DomusPRO**. No code/branding changes made yet — just recording the
  name here so it's known across machines/agents.

## 2026-08-23 — Claude (MacBook) built email confirmation page + fixed a production env-var bug

- User typed every file by hand, guided step-by-step.
- **Production bug found and fixed:** login/register crashed on the live Vercel deployment
  (`https://rentmanagement-liard.vercel.app/`) with a generic server error. Root cause:
  `BACKEND_API_URL` only existed in local `.env.local` (gitignored), never set in Vercel's project
  environment variables — `process.env.BACKEND_API_URL` was `undefined` in production, so the
  fetch URL became the literal string `"undefined/api/auth/login"`, which Next.js's server fetch
  resolved against the app's own origin, hitting this app's own 404 page and displaying its raw
  HTML as the "error message." Fixed by the user adding `BACKEND_API_URL` in Vercel → Settings →
  Environment Variables (Production checked) and redeploying. **Lesson for next time:** any new
  `process.env.*` variable added locally must also be added in Vercel's dashboard and the site
  redeployed — local `.env.local` never reaches production automatically.
- `app/confirm-email/page.tsx` (new): the page a user lands on from the registration confirmation
  email (`/confirm-email?userId=...&token=...`). First use of a Server Component doing its own
  `fetch` directly during render, rather than through a Server Action — appropriate here since
  there's no form/user input, the confirmation should just happen automatically on page load.
  Discovered the real endpoint by testing with `curl` first (a dummy token) before writing code:
  `POST /api/auth/confirm-email` with body `{UserId, Token}` (capitalized, same convention as the
  rest of this backend), plain-text error body on failure (reuses `lib/api-error.ts`).
- Verified end-to-end with a **real, previously-unused confirmation link** (tested against
  `localhost:3000` with the same query params rather than deploying first, to avoid needing a
  commit for testing) — real backend call, account genuinely marked confirmed, matching login
  success afterward.
- Per user request, commit messages in this project no longer include a `Co-Authored-By` trailer.
- **Next step:** not yet decided.

## 2026-08-23 — Claude (MacBook) wired login to the real backend, replacing hardcoded credentials

- User typed every file by hand, guided step-by-step; tested the real `/api/auth/login` endpoint
  with `curl` first (wrong password, unverified account, then a real verified account) to learn
  its actual shapes before writing any code.
- `lib/types.ts`: `AppRole` changed from placeholder `"admin" | "tenant"` to the backend's real
  roles, `"Admin" | "Landlord" | "Contractor"` (`Admin` isn't reachable via public registration,
  per register's own validation, but a login response could still return it for a manually
  provisioned account). `SessionUser.name` dropped — login's response doesn't include a name and
  nothing in the app was reading it, so kept the type honest rather than carrying a field that's
  always empty in practice.
- `lib/api-error.ts` (new): pulled `extractErrorMessage` out of `app/register/actions.ts` into a
  shared helper, and improved it — login's 401s come back as **plain text**
  (`"Invalid email or password."` / `"Please confirm your email before logging in."`), not JSON
  like register's errors were. The shared version now returns that raw text directly when JSON
  parsing fails, instead of a generic fallback, since it's already a good user-facing message.
  `register/actions.ts` updated to import this instead of keeping its own copy.
- `app/login/actions.ts` rewritten: real `fetch` to `/api/auth/login`, builds a `SessionUser` from
  the response (`{userId, email, roles: [...]}`, taking `roles[0]`), then creates our **own**
  server-side session token via `lib/session.ts` and sets that in the cookie — the backend's JWT
  is used once, server-side, to build the session, and is never sent to the browser. Consistent
  with the server-side-session decision from 2026-08-19.
- `app/login/page.tsx`: error display fixed to show the actual `{error}` message instead of a
  hardcoded "Invalid email or password." string that used to show regardless of the real cause.
- Hit and fixed a confusing but harmless issue while testing: after saving the Step 3/4 file edits,
  the running dev server kept showing two *stale* compile errors from earlier, already-fixed edits
  (a malformed JSX line, a duplicate function) — file contents on disk were already correct
  (verified with `cat`/`lsof`, right project directory, right process). A full dev-server restart
  (stop + start, not just a page reload) cleared it. Worth remembering as a class of issue:
  Turbopack's dev error overlay can stick on a stale error after a fix is saved; if a browser
  reload doesn't clear an error you're sure you fixed, restart the dev server before assuming the
  fix is wrong.
- Verified end-to-end in-browser against the real backend: wrong password → shows real "Invalid
  email or password." message; correct real credentials (`hardeep2792@gmail.com`) → real JWT
  exchanged server-side → lands on protected `/admin` dashboard. No console/server errors.
- Not yet done: `/admin/properties` still uses the separate local `lib/data/store.ts`, not the
  real backend; register's success flow untested for the "Admin" role (not registerable publicly).
- **Next step:** not yet decided — options are wiring `/admin/properties` to the real backend (now
  that the pattern is proven twice), or `/admin/tenants`. Ask the user.

## 2026-08-23 — Claude (MacBook) built real user registration against the live ASP.NET backend

- User typed every file by hand, guided step-by-step, verified against the real hosted API
  (not a mock) at each stage.
- `.env.local` created with `BACKEND_API_URL` pointing at the real Azure-hosted backend:
  `https://rentmanagement-fbbpf2afgjb7gee4.canadaeast-01.azurewebsites.net`.
- Probed `POST /api/auth/register` directly with `curl` before writing any code, to get the real
  request/response shapes rather than guessing: requires `Email`, `FullName`, `Password`,
  `UserType` (capitalized, ASP.NET-style JSON), and `UserType` must be exactly `"Landlord"` or
  `"Contractor"`.
- **Bug found and worked around, then confirmed fixed on the backend during this session:**
  a fully valid register request initially returned a 500 with an empty body (twice, with
  different emails, so not a fluke) — an unhandled backend exception, not a frontend issue.
  `app/register/actions.ts`'s `extractErrorMessage` helper was written defensively to handle this
  (falls back to a generic message on an empty/unparseable body) specifically because of that bug.
  Re-tested directly with `curl` later in the same session and the backend now returns a proper
  200 with `{message, userId, email}` — bug appears to have been fixed elsewhere (not by this
  session) while work was in progress. The defensive error handling stays regardless, since the
  backend can return two different error shapes for different validation failures (a field-level
  `errors` object, or a plain string array) and should degrade gracefully either way.
- `app/register/page.tsx` + `actions.ts`: registration form (first `<select>` dropdown in this
  rebuild) using a Server Action that calls the real backend directly with `fetch` (no mock, no
  Beeceptor this time — this project now talks to the actual planned backend).
- `app/login/page.tsx`: added a `registered` searchParam → green "Registration successful. Please
  verify your email and log in again." message, plus a "Sign up" link to `/register`.
- Verified end-to-end in-browser: fill out register form → real Azure API call → redirect to
  `/login` → success message displays correctly. No console/server errors.
- Not yet done: actually logging in after registering (needs email verification per the backend's
  own message — no way to test that path without a real inbox); backend field validation beyond
  what was probed (e.g. password strength rules, if any) is unverified.
- **Next step:** not yet decided.

## 2026-08-20 — Claude (Windows) built the public landing page

- User typed every file by hand, guided step-by-step, verified in-browser after each piece.
- `components/site-header.tsx` / `components/site-footer.tsx` (new top-level `components/`
  folder, sibling to `app/`/`lib/`): sticky/blurred nav bar with a `#features` anchor link and a
  "Log in" link, plus a simple footer.
- `app/(marketing)/` route group added, containing `layout.tsx` (wraps children with the header
  and footer) and `page.tsx` (moved from the old `app/page.tsx`). Route groups don't add a URL
  segment, so this still serves at `/` — the point was to scope the header/footer to public
  pages only, leaving `/login` and `/admin` (outside the group) untouched.
- `app/(marketing)/page.tsx` rewritten with a real hero section (headline/subhead/CTA linking to
  `/login`) and a features grid built from a `features` array via `.map()` (four cards:
  property/unit management, tenant portal, digital leases, online rent payments).
- **Bug hit and fixed during this work:** two file-placement mistakes broke the page after the
  route-group step — (1) the old `app/page.tsx` wasn't deleted, so it silently won the routing
  conflict against `app/(marketing)/page.tsx` (both resolve to `/`), serving stale content; (2)
  the header/footer components were created at `app/components/...` instead of the intended
  top-level `components/...`, breaking the `@/components/...` import (`@/*` maps to project root
  per `tsconfig.json`). Fixed by deleting the stray `app/page.tsx` and moving the components up
  out of `app/`. Verified via `curl` against the running dev server (port 3000) that the correct
  `(marketing)/page.tsx` route now renders, before trusting the fix.
- Dev server note: port can vary between sessions/machines (seen on 3000 and 3001) — check what's
  actually listening rather than assuming a fixed port.
- **Next step:** not yet decided — options are `/admin/tenants` (repeats the CRUD pattern) or
  wiring the login/property data to a real backend. Ask the user before picking.

## 2026-08-19 — Claude (MacBook) built real server-side sessions; /admin now protected

- User typed every file by hand, guided step-by-step, verified in-browser after each piece.
- `lib/session.ts`: server-side session store — `Map<token, SessionUser>`, globalThis-backed
  (same survive-hot-reload pattern as `lib/data/store.ts`). `createSession`, `getSessionUser`,
  `deleteSession`, plus the `SESSION_COOKIE_NAME` constant.
- `lib/get-session.ts`: reads the cookie, looks up the session via the store above.
- `app/login/actions.ts` (new): `loginAction`, a Server Action — checks hardcoded credentials
  (`admin@example.com`/`password`, still no real backend), creates a session, sets an **httpOnly
  cookie holding only the random token** (not the user data — deliberate improvement over the
  old `rentmanagementclient` monorepo attempt, which base64-encoded the whole user into the
  cookie). Redirects to `/admin` on success, `/login?error=1` on failure.
- `app/login/page.tsx`: rewritten back to a plain server-rendered form (dropped `"use client"`,
  `useState`, `useRouter`, `onSubmit` entirely) using `<form action={loginAction}>` — same shape
  as the `/admin/properties` add-form pattern from the previous entry.
- `app/admin/layout.tsx`: now `async`, calls `getSession()`, redirects to `/login` if there isn't
  one — protects everything under `/admin/*` in one place. Also added a working "Sign out" button.
- `app/admin/actions.ts` (new): `logoutAction` — deletes both the server-side session entry and
  the cookie.
- Verified end-to-end in-browser: `/admin/properties` while logged out → redirects to `/login`;
  correct login → lands on `/admin`; sign out → blocked from `/admin` again. No console/server
  errors at any step.
- Not yet done: still hardcoded credentials, no real backend call; no session expiry cleanup
  (tokens live in the `Map` until the dev server restarts); `/admin/tenants` nav link still 404s.
- **Next step:** not yet decided — options are `/admin/tenants` (repeats the CRUD pattern) or
  wiring the login/property data to a real backend. Ask the user before picking.

## 2026-08-19 — Claude (MacBook) built /admin/properties (list, add form, detail page)

- User typed every file by hand, Claude guided step-by-step and verified in-browser after each
  piece (per the guided-coding-mode rule in `AGENTS.md`).
- `lib/types.ts`: added `Property { id, address, city, rentAmount }` — deliberately minimal,
  more fields (units, province, etc.) can be added once the basic flow is proven out.
- `lib/data/store.ts`: new file, same `globalThis`-backed in-memory array pattern as the old
  monorepo attempt's `store.ts` — `listProperties`, `createProperty`, `getProperty`.
- `app/admin/properties/page.tsx`: list page (Server Component, no client JS).
- `app/admin/properties/new/page.tsx` + `actions.ts`: add-property form using a **Server Action**
  (`"use server"`, `<form action={fn}>`) — first Server Action in this rebuild.
- `app/admin/properties/[id]/page.tsx`: property detail page — first **dynamic route** in this
  rebuild; `params` is a `Promise` in this Next.js version, same pattern as `searchParams`
  elsewhere.
- Verified end-to-end in-browser at `localhost:3000`: add a property → redirects to list → shows
  up → click through → correct detail page renders. No server/console errors.
- Not yet done: edit/delete a property, and no session/auth guard on `/admin/*` yet (still true
  from earlier entries — login doesn't set any real session).
- **Next step:** decide the next feature — `/admin/tenants` (same CRUD pattern, less new
  concept-wise) or wiring up real server-side sessions (a stated user preference, not yet built)
  before adding more admin pages behind an unguarded route. Not yet decided — ask the user.

## 2026-08-19 — Claude (MacBook) reconciled handoff docs with Codex's

- Pulled and found Codex had independently just added this same "shared handoff protocol" idea
  (see entry below) — good convergence, no conflict in actual code.
- Trimmed `AGENTS.md`'s addition down to a pointer at this file's protocol section, instead of
  restating the protocol in both files — `PROGRESS.md`'s "Shared agent handoff protocol" section
  is now the single source of truth for the process; `AGENTS.md` just tells any agent to read it,
  plus states the guided-coding-mode rule (which belongs in AGENTS.md as a durable rule, not a
  changelog entry).
- No code/feature work done this entry — next step is still `/admin/properties` per Codex's note
  below. Starting that now.

## 2026-08-19 — Codex/Claude shared handoff established

- Codex pulled this MacBook checkout and confirmed `main` matches `origin/main` with a clean
  working tree.
- Both agents will use this `PROGRESS.md` protocol for cross-agent and cross-device context.
- Learning mode remains in effect: guide the user to write each feature, explaining the file,
  code, and reason rather than silently building it for them.
- **Current next step:** guide the `/admin/properties` feature: property list first, then the
  add-property form; use it to introduce dynamic routes and Server Actions.

## 2026-08-18 — Login now redirects to /admin; handing off to MacBook

- Login form's submit handler now calls `router.push("/admin")` on success (via `useRouter`
  from `next/navigation`) instead of `alert()` — verified end-to-end in-browser at
  `localhost:3001`: correct creds land on the `/admin` dashboard shell.
- Along the way, fixed a React 19.2.10 deprecation warning: form submit handlers should type
  the event as `React.SubmitEvent<HTMLFormElement>`, not the now-deprecated `React.FormEvent`.
- All of the above is pushed to `main` (through commit `e449a3a`).
- **Session ending here — next work continues from the MacBook.** Pick up with `/admin/properties`
  next: a list page plus an add-property form (dynamic routes + Server Actions are the next
  new concepts). `git pull` first before starting.

## 2026-08-18 — Home page, SEO, and login page (learn-by-building mode)

- User is building this project hands-on to learn React/Next.js/TypeScript — Claude guides
  step by step (what file, what code, why) rather than writing files directly. This is a
  deliberate fresh restart of a previous, more built-out monorepo attempt; that old code is
  not part of this repo.
- Real home page content + full SEO metadata (title template, Open Graph, Twitter card,
  `robots` object) added to `app/layout.tsx` and `app/page.tsx`.
- `app/robots.ts` and `app/sitemap.ts` added (Next.js special files that auto-generate
  `/robots.txt` and `/sitemap.xml`).
- Deployed to Vercel: **https://rentmanagement-liard.vercel.app/** (connects to
  `github.com/rentmanagement26/rent-manager-frontend`, auto-deploys on push to `main`).
  Note: Vercel only reflects what's been pushed — local work isn't visible there until pushed.
- `app/login/page.tsx` built: a client-side login form (`"use client"`, `useState` controlled
  inputs, `onSubmit` handler) with a hardcoded mock credential check
  (`admin@example.com` / `password`) since there's no backend yet. Verified working in-browser
  (both success and invalid-credential cases). Not yet wired to redirect anywhere real, since
  `/admin` doesn't exist yet.
- Page roadmap agreed: Phase 1 public site (`/`, `/login`) → Phase 2 admin/landlord portal
  (`/admin` dashboard shell, `/admin/properties`, `/admin/tenants`) → Phase 3 tenant portal
  → Phase 4 advanced features (leases/e-sign, payments, chat) later.
- Dev note: two unrelated local projects both had a `.claude/launch.json` config named `"web"`
  on port 3000, which caused tooling to attach to the wrong project's dev server. This
  project's config was renamed to `"rent-manager-web"` to disambiguate.

## 2026-08-18 — Project kicked off

- Started from `create-next-app` (Next.js 16, React 19, TypeScript, Tailwind v4, App Router).
- Added `lib/types.ts` with `AppRole` ("admin" | "tenant") and `SessionUser` — first piece
  of real domain modeling, laying groundwork for role-based/multi-tenant auth.
- `app/page.tsx` and `app/layout.tsx` are still default scaffolding (placeholder "Hello" page,
  default "Create Next App" metadata) — not yet built out.
- Backend is a separate ASP.NET / EF Core project (per project overview).
- Working across two machines (Windows desktop + MacBook), committing to
  `github.com/rentmanagement26/rent-manager-frontend` (`main`) from both.

### Next up
- Decide on and scaffold the auth/login flow around `SessionUser`.
- Build a basic layout/nav shell.
- Wire up API calls to the ASP.NET backend.
