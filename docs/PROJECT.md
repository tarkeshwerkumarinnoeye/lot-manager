# Vehicle Lot Management System
## Frontend Development Specification & Cursor IDE Implementation Guide

**Project:** Vehicle Lot Management System  
**Document:** Frontend Architecture, UI/UX, Functional Requirements and Implementation Guide  
**Version:** 1.0  
**Backend:** Supabase  
**Frontend:** Next.js, React, TypeScript  
**Hosting:** Vercel  
**Status:** MVP Development

---

# 1. Project Overview

## 1.1 Background

In many local areas, vehicle owners and vehicle lot managers coordinate vehicle availability for weddings, Barat, Tilak and other events through WhatsApp groups.

A vehicle lot manager coordinates vehicles belonging to multiple independent owners. When a customer books vehicles, the manager must communicate with vehicle owners to check availability and prevent double bookings.

This process creates several problems:

- Vehicle availability is difficult to track.
- Multiple people may accidentally book the same vehicle.
- Owners have limited visibility into their own vehicle schedules.
- Managers must coordinate bookings manually.
- Booking history is scattered across WhatsApp messages.
- Owners may not know when their vehicles are reserved by another lot.

The Vehicle Lot Management System will solve these problems through a simple web application.

## 1.2 Product Objective

Build a lightweight, responsive web application that allows:

1. Vehicle lot managers to manage their lots.
2. Vehicle owners to register and manage their vehicles.
3. Owners to request membership in vehicle lots.
4. Managers to approve owners and their vehicles separately.
5. Managers to create bookings using approved lot vehicles.
6. Owners to create independent bookings for their vehicles.
7. Everyone with appropriate permissions to view vehicle availability.
8. The system to prevent overlapping reservations globally.

## 1.3 MVP Scope

The MVP is an internal vehicle lot management application.

It is NOT:

- A public vehicle marketplace.
- A customer-facing vehicle booking website.
- An online payment platform.
- A vehicle rental aggregator.
- A public listing directory.

Customers will continue to contact vehicle managers directly.

---

# 2. Technology Stack

Use the following technologies.

| Layer | Technology |
|---|---|
| Framework | Next.js (App Router) |
| Language | TypeScript |
| UI | React |
| Styling | Tailwind CSS |
| Components | shadcn/ui |
| Icons | Lucide React |
| Backend | Supabase |
| Authentication | Supabase Auth |
| Database | PostgreSQL |
| Security | Supabase RLS |
| Hosting | Vercel |
| Version control | GitHub |
| Form validation | React Hook Form + Zod |
| Date handling | date-fns |
| Notifications | Sonner or shadcn toast |
| Calendar | FullCalendar or a suitable React calendar library |

Use current stable compatible package versions.

Do not introduce a separate backend server such as Spring Boot or Express for the MVP.

Next.js Server Actions and Route Handlers may be used where appropriate.

---

# 3. Application Architecture

## 3.1 Architecture Overview

The application should follow this structure:

User Browser  
↓  
Next.js Application  
↓  
Supabase Auth  
↓  
Supabase PostgreSQL + RLS + RPC Functions

All database operations must respect the existing Supabase security model.

## 3.2 Important Backend Rules

The existing Supabase project already contains the database schema, RLS policies and business functions.

Cursor must NOT:

- Recreate existing tables.
- Drop existing tables.
- Replace existing RLS policies without explicit approval.
- Create duplicate booking functions.
- Expose the Supabase service-role key to the browser.
- Bypass RLS through unsafe client-side assumptions.
- Implement booking logic independently of database RPC functions.

The database is the source of truth for:

- User permissions.
- Lot membership.
- Vehicle ownership.
- Vehicle approval.
- Vehicle availability.
- Booking creation.
- Booking cancellation.
- Reservation conflicts.
- Vehicle archival.

## 3.3 Supabase Configuration

Create environment variables:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Never expose:

```env
SUPABASE_SERVICE_ROLE_KEY
```

If administrative server-side operations are ever required, keep the service-role key exclusively in a secure server environment.

Use Supabase SSR authentication helpers for Next.js.

Implement:

- Browser Supabase client.
- Server Supabase client.
- Authentication session handling.
- Protected route handling.
- Logout.
- Session refresh.

---

# 4. User Roles and Permissions

There are two primary user roles.

## 4.1 Lot Manager

A lot manager can:

- Create a lot.
- Manage lot settings.
- Invite or approve vehicle owners through membership requests.
- Remove lot members.
- Review vehicle submissions.
- Approve or reject vehicles.
- Create lot bookings.
- Assign multiple vehicles to a booking.
- View availability of approved lot vehicles.
- Cancel bookings they created.
- View availability notifications.
- Manage individual member visibility overrides.

## 4.2 Vehicle Owner

A vehicle owner can:

- Register vehicles.
- Edit vehicle details.
- Archive their own vehicles.
- Request membership in lots.
- Submit their own vehicles to lots.
- View approval status.
- Create independent bookings.
- Create owner blocks.
- Cancel their own bookings and blocks.
- View their own vehicle calendar.
- View other vehicle availability when permitted.
- View notifications relevant to their vehicles and lot membership.

## 4.3 Permission Principles

- A user can be a member of multiple lots.
- A vehicle can belong to multiple lots.
- Each vehicle has one owner account.
- Membership approval and vehicle approval are separate.
- Vehicle availability is global across all lots.
- An active reservation in any lot blocks that vehicle everywhere.
- Vehicle owners always retain access to their own vehicle records.
- Customer booking details must remain private.
- Visibility settings must never be treated as substitutes for backend authorization.

---

# 5. Application Navigation

Use a responsive navigation layout.

## 5.1 Desktop Layout

Use a left sidebar and a main content area.

Sidebar:

- Dashboard
- My Vehicles
- My Lots
- Bookings
- Calendar
- Notifications
- Profile
- Settings

The navigation should adapt according to the user's permissions.

For example:

A user who is only a vehicle owner should not see manager-only management actions.

A user who manages one lot and owns vehicles should be able to access both sets of functionality.

## 5.2 Mobile Layout

Use:

- Compact top navigation.
- Mobile-friendly navigation drawer.
- Bottom navigation for frequently used pages if appropriate.
- Responsive tables converted into cards on small screens.
- Large touch-friendly buttons.

The application must work well on mobile browsers because many users will operate it from their phones.

---

# 6. Screen-by-Screen Requirements

## 6.1 Authentication Screens

### Login

Fields:

- Email
- Password

Actions:

- Login
- Forgot password
- Register

Validation:

- Email is required.
- Password is required.
- Show clear authentication errors.
- Redirect authenticated users to the dashboard.

### Registration

Fields:

- Full name
- Phone number
- Email
- Password
- Confirm password

Use Supabase Auth signup.

Create or update the user's profile through the existing backend profile creation mechanism.

Do not allow users to select privileged database roles during signup.

All new users should initially have access as vehicle owners. Manager authority must come from lot membership and the existing backend authorization rules.

### Password Reset

Implement Supabase password reset.

Provide a confirmation screen and password update screen.

---

## 6.2 Dashboard

Route:

`/dashboard`

The dashboard should show a quick summary of the user's activities.

### Summary Cards

For vehicle owners:

- Total vehicles.
- Active vehicles.
- Pending vehicle approvals.
- Upcoming bookings.
- Active owner blocks.

For lot managers:

- Total managed lots.
- Active lot members.
- Pending membership requests.
- Pending vehicle approvals.
- Upcoming lot bookings.

### Dashboard Sections

1. Upcoming bookings.
2. Recent notifications.
3. Vehicle availability overview.
4. Pending requests.
5. Quick actions.

Quick actions:

- Add Vehicle.
- Create Booking.
- Join Lot.
- Create Lot (if permitted).

Do not expose customer details in dashboard summaries unless the current user is authorized to view the relevant booking.

---

## 6.3 My Vehicles

Route:

`/vehicles`

Display all vehicles owned by the logged-in user.

### Vehicle Card

Display:

- Registration number.
- Vehicle type.
- Make and model.
- Color.
- Seat count.
- Active/Archived status.
- Number of associated lots.
- Pending or approved lot associations.

Actions:

- View Details.
- Edit.
- View Calendar.
- Submit to Lot.
- Archive Vehicle.

### Add Vehicle

Route:

`/vehicles/new`

Fields:

- Registration number.
- Vehicle type.
- Make.
- Model.
- Color.
- Seat count.
- Notes.

Validation:

- Registration number required.
- Normalize registration numbers before insertion.
- Seat count must be a positive integer.
- Vehicle type must use supported application values.
- Prevent duplicate registration numbers through database constraints.

Important:

The current backend expects `registration_number_normalized` as a separate field. Verify the database schema and existing normalization logic before implementing insertion.

Do not assume that hiding a field in the UI provides database security.

### Edit Vehicle

Route:

`/vehicles/[vehicleId]/edit`

Allow editing normal vehicle details only.

Do not allow users to edit:

- Owner ID.
- Active status.
- Archived timestamp.

Vehicle ownership and archive status must be controlled by the backend.

### Archive Vehicle

Show a confirmation dialog:

"Are you sure you want to archive this vehicle?"

Explain:

- Archived vehicles cannot be used for new bookings.
- Existing history is retained.
- Active reservations must be cancelled or completed before archival.

Call:

```ts
supabase.rpc('archive_vehicle', {
  p_vehicle_id: vehicleId
});
```

On success:

- Update the UI.
- Show archived status.
- Remove the vehicle from active selection lists.
- Keep it visible in historical records.

Never permanently delete vehicles.

---

## 6.4 My Lots

Route:

`/lots`

Display lots where the user has an active membership.

For each lot show:

- Lot name.
- User's role.
- Membership status.
- Number of approved vehicles.
- Number of active members.

Actions:

- Open Lot.
- View Members.
- View Vehicles.
- View Bookings.
- Manage Settings (manager only).

### Create Lot

Route:

`/lots/new`

Fields:

- Lot name.

Call:

```ts
supabase.rpc('create_lot', {
  p_name: lotName
});
```

After creation, redirect to the lot detail page.

---

## 6.5 Join Lot

Route:

`/lots/join`

Provide a simple lot discovery or joining flow.

MVP recommendation:

Use a lot invitation code or lot identifier.

Do not build public lot discovery unless explicitly approved.

When a user requests membership, call:

```ts
supabase.rpc('request_to_join_lot', {
  p_lot_id: lotId
});
```

Display request status:

- Pending.
- Approved.
- Rejected.
- Removed.

Prevent users from submitting duplicate requests while an existing request is pending or active.

The backend currently has a unique `(lot_id, user_id)` constraint. Rejoining after removal requires a backend-supported rejoin flow; do not assume a new INSERT will work.

---

## 6.6 Lot Detail

Route:

`/lots/[lotId]`

Tabs:

1. Overview
2. Vehicles
3. Members
4. Bookings
5. Availability
6. Notifications
7. Settings

Only show manager actions to active managers.

### Overview

Show:

- Lot name.
- Current user role.
- Member count.
- Approved vehicle count.
- Pending requests.
- Upcoming booking count.

### Vehicles Tab

Display vehicles associated with the lot.

For each vehicle:

- Registration number.
- Vehicle type.
- Owner information only when permitted.
- Approval status.
- Availability status.

Managers can:

- Approve vehicle.
- Reject vehicle.
- View vehicle availability.
- Use approved vehicles in lot bookings.

Owners can:

- Submit their vehicles.
- View submission status.
- See their own vehicle details.

Call:

```ts
supabase.rpc('submit_vehicle_to_lot', {
  p_lot_id: lotId,
  p_vehicle_id: vehicleId
});
```

Manager approval:

```ts
supabase.rpc('review_lot_vehicle', {
  p_lot_vehicle_id: lotVehicleId,
  p_approve: true
});
```

For rejection, pass `false`.

---

## 6.7 Lot Members

Route:

`/lots/[lotId]/members`

Display:

- Member name, where permitted.
- Membership role.
- Membership status.
- Request date.
- Approval date.

Manager actions:

- Approve membership.
- Reject membership.
- Remove member.
- Configure individual visibility permissions.

Membership approval:

```ts
supabase.rpc('review_lot_membership', {
  p_membership_id: membershipId,
  p_approve: true
});
```

Membership removal:

```ts
supabase.rpc('remove_lot_member', {
  p_membership_id: membershipId
});
```

Use confirmation dialogs before removing a member.

Removing a member must not delete:

- Their profile.
- Their vehicles.
- Their bookings.
- Their historical lot associations.

After removal, immediately refresh the lot and permission state.

---

## 6.8 Create Lot Booking

Route:

`/lots/[lotId]/bookings/new`

This is a core screen.

Only active lot managers can create lot bookings.

### Form Fields

Customer details:

- Customer name.
- Customer phone.
- Notes.

Booking dates:

- Start date.
- End date.

Vehicle selection:

- Multi-select approved vehicles.

### Vehicle Selection UI

Display approved vehicles as selectable cards.

Each card should show:

- Registration number.
- Vehicle type.
- Availability for selected dates.
- Owner information only if permitted.

Unavailable vehicles must not be selectable.

When dates change:

- Refresh availability.
- Update vehicle selection.
- Preserve selections only when still available.

### Booking Creation

Call:

```ts
supabase.rpc('create_lot_booking', {
  p_lot_id: lotId,
  p_vehicle_ids: selectedVehicleIds,
  p_start_date: startDate,
  p_end_date: endDate,
  p_customer_name: customerName,
  p_customer_phone: customerPhone,
  p_notes: notes
});
```

On success:

- Show confirmation.
- Redirect to booking details or lot bookings.
- Refresh availability.
- Show updated calendar entries.

Handle PostgreSQL exclusion constraint errors gracefully.

If the backend reports a reservation conflict, show:

"One or more selected vehicles are no longer available for these dates. Please refresh availability and try again."

The database must remain the final authority on conflicts.

---

## 6.9 Independent Booking

Route:

`/bookings/new`

This allows an owner to book their own vehicle independently of a lot.

Fields:

- Vehicle.
- Customer name.
- Customer phone.
- Start date.
- End date.
- Notes.

Only the vehicle owner can create an independent booking.

Call:

```ts
supabase.rpc('create_independent_booking', {
  p_vehicle_id: vehicleId,
  p_start_date: startDate,
  p_end_date: endDate,
  p_customer_name: customerName,
  p_customer_phone: customerPhone,
  p_notes: notes
});
```

The booking must block availability globally.

The system should notify active managers of lots containing the vehicle, without disclosing customer details.

---

## 6.10 Owner Block

Route:

`/vehicles/[vehicleId]/block`

An owner can mark their own vehicle unavailable for a period.

Examples:

- Vehicle maintenance.
- Personal use.
- Vehicle unavailable for other reasons.

Fields:

- Start date.
- End date.
- Notes.

Call:

```ts
supabase.rpc('create_owner_block', {
  p_vehicle_id: vehicleId,
  p_start_date: startDate,
  p_end_date: endDate,
  p_notes: notes
});
```

Owner blocks must participate in global vehicle availability.

Clearly distinguish owner blocks from customer bookings in the interface.

---

## 6.11 Bookings

Route:

`/bookings`

Provide filters:

- All.
- Upcoming.
- Active.
- Past.
- Cancelled.
- Independent.
- Lot bookings.
- Owner blocks.

Booking cards should display:

- Booking period.
- Vehicle information where permitted.
- Booking source.
- Booking status.
- Customer information only for authorized booking creators.

Do not query bookings and assume that all lot members can see customer details.

The current `bookings_read_creator` RLS policy allows direct SELECT only to the booking creator.

For MVP:

- Owners see their own booking details.
- Managers see bookings they created.
- Availability information for other users' bookings comes from the approved availability RPC.

A future permission-checked lot booking details RPC may be required for managers to see bookings created by other managers.

---

## 6.12 Booking Cancellation

Only the booking creator can cancel a booking.

Call:

```ts
supabase.rpc('cancel_booking', {
  p_booking_id: bookingId
});
```

Before cancellation, show:

"Are you sure you want to cancel this booking?"

After success:

- Update booking status.
- Refresh calendar.
- Refresh vehicle availability.
- Display confirmation.

Do not delete cancelled booking records.

The database must reject cancellation attempts by users who did not create the booking.

---

## 6.13 Availability Calendar

Route:

`/calendar`

This is another core screen.

Provide:

- Monthly view.
- Weekly view.
- Daily view.
- Date navigation.
- Vehicle filters.
- Lot filters where permitted.

Calendar event types:

| Event | Display |
|---|---|
| Lot booking | Lot reservation |
| Independent booking | Independent reservation |
| Owner block | Owner unavailable |
| Cancelled booking | Historical/cancelled entry |

Use different visual indicators for different event types.

For vehicle owners:

- Show full details of their own bookings.
- Show their own owner blocks.
- Show other vehicles' availability only when permitted.
- Never show another owner's customer information.

For managers:

- Show availability of approved vehicles in their managed lots.
- Show booking details only where authorized.

### Availability RPC

Use:

```ts
supabase.rpc('get_vehicle_availability', {
  p_lot_id: lotId,
  p_start_date: startDate,
  p_end_date: endDate
});
```

Before implementing the calendar, inspect the actual RPC return columns and map them into frontend types.

Do not invent response field names.

The calendar should use inclusive dates in the UI.

The database stores reservations as half-open date ranges `[start, end + 1)`.

---

## 6.14 Lot Settings

Route:

`/lots/[lotId]/settings`

Only managers can change settings.

Settings:

1. Owners can view other vehicle availability.
2. Owners can view other owner identities.

The first setting is implemented in the existing backend.

The second setting exists in the schema but must not be assumed to work until a secure backend implementation is confirmed.

For individual overrides:

- Can view other vehicle availability.
- Can view other owner identities.

Display inherited lot settings and individual overrides clearly.

The effective permission should follow the existing backend precedence:

Individual member override takes precedence over lot-wide setting.

Do not calculate authorization only in React. Backend authorization remains authoritative.

---

## 6.15 Notifications

Route:

`/notifications`

Display:

- Notification title.
- Notification message.
- Date/time.
- Read/unread status.

Notification events include:

- Independent booking created.
- Independent booking cancelled.
- Owner block created.
- Owner block cancelled.

Notifications must not contain customer names or phone numbers when sent to other lot members.

Allow marking notifications as read.

Important backend permission requirement:

The current database grants authenticated users UPDATE on notifications. Before implementing the update action, ensure column-level permissions are restricted to `read_at` and that RLS enforces ownership.

Do not allow frontend code to modify notification body, title, user ID or booking ID.

---

## 6.16 Profile

Route:

`/profile`

Fields:

- Full name.
- Phone.
- Email (managed through Supabase Auth).

Allow users to update their own permitted profile information.

Do not allow editing:

- Profile ID.
- Privileged role or membership data.
- Created timestamp.

---

# 7. Database Integration Reference

The existing database includes the following tables:

| Table | Purpose |
|---|---|
| profiles | User profile information |
| lots | Lot master records |
| lot_memberships | Lot membership and roles |
| lot_settings | Lot-level visibility configuration |
| vehicles | Vehicle master records |
| lot_vehicles | Vehicle-to-lot association |
| member_permissions | Individual member overrides |
| bookings | Booking and owner-block records |
| vehicle_reservations | Global reservation records |
| notifications | User notifications |

## 7.1 Existing RPC Functions

Use these functions where appropriate:

| Function | Purpose |
|---|---|
| create_lot | Create a lot |
| request_to_join_lot | Request lot membership |
| review_lot_membership | Approve/reject membership |
| remove_lot_member | Remove a member |
| submit_vehicle_to_lot | Submit vehicle to lot |
| review_lot_vehicle | Approve/reject vehicle |
| create_lot_booking | Create lot booking |
| create_independent_booking | Create independent booking |
| create_owner_block | Create owner block |
| cancel_booking | Cancel own booking |
| archive_vehicle | Archive own vehicle |
| get_vehicle_availability | Retrieve permitted availability |

Other helper functions exist for authorization and RLS.

Inspect the live Supabase schema before relying on exact argument names or return shapes.

## 7.2 Database Types

Generate TypeScript types from the existing Supabase database:

```bash
npx supabase gen types typescript \
  --project-id YOUR_PROJECT_ID \
  --schema public > src/types/database.types.ts
```

Use generated types throughout the application.

Do not create inaccurate handwritten database types.

---

# 8. Recommended Folder Structure

Use the following structure:

```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   ├── register/
│   │   ├── forgot-password/
│   │   └── reset-password/
│   │
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   ├── vehicles/
│   │   │   ├── page.tsx
│   │   │   ├── new/
│   │   │   └── [vehicleId]/
│   │   ├── lots/
│   │   │   ├── page.tsx
│   │   │   ├── new/
│   │   │   ├── join/
│   │   │   └── [lotId]/
│   │   │       ├── page.tsx
│   │   │       ├── vehicles/
│   │   │       ├── members/
│   │   │       ├── bookings/
│   │   │       └── settings/
│   │   ├── bookings/
│   │   ├── calendar/
│   │   ├── notifications/
│   │   └── profile/
│   │
│   ├── auth/
│   │   └── callback/
│   │
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│   ├── layout/
│   ├── navigation/
│   ├── dashboard/
│   ├── vehicles/
│   ├── lots/
│   ├── members/
│   ├── bookings/
│   ├── calendar/
│   ├── notifications/
│   └── ui/
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   ├── validations/
│   ├── utils/
│   └── constants/
│
├── services/
│   ├── vehicle.service.ts
│   ├── lot.service.ts
│   ├── booking.service.ts
│   ├── membership.service.ts
│   ├── availability.service.ts
│   └── notification.service.ts
│
├── hooks/
│   ├── use-auth.ts
│   ├── use-vehicles.ts
│   ├── use-lots.ts
│   └── use-notifications.ts
│
└── types/
    ├── database.types.ts
    └── app.types.ts
```

Keep business logic out of page components.

Use service modules for Supabase operations.

---

# 9. UI/UX Design Guidelines

## 9.1 Design Direction

Create a clean, modern business management dashboard.

The application should feel:

- Simple.
- Professional.
- Reliable.
- Lightweight.
- Easy for non-technical users.

Avoid overly complicated dashboards.

## 9.2 Visual Design

Suggested design system:

- Primary: Deep blue or indigo.
- Background: Light grey.
- Cards: White.
- Success: Green.
- Warning: Amber.
- Error: Red.
- Text: Dark slate.

Use consistent spacing, typography, buttons, cards and badges.

## 9.3 Components

Build reusable components:

- AppSidebar.
- MobileNavigation.
- PageHeader.
- StatCard.
- VehicleCard.
- LotCard.
- BookingCard.
- MemberTable.
- AvailabilityCalendar.
- DateRangePicker.
- VehicleMultiSelect.
- StatusBadge.
- ConfirmationDialog.
- EmptyState.
- LoadingSkeleton.
- ErrorState.
- NotificationBell.

## 9.4 UX Requirements

Every data-driven screen must include:

- Loading state.
- Empty state.
- Error state.
- Success feedback.
- Permission-aware actions.

Use confirmation dialogs for destructive or consequential actions.

Never leave users with a blank screen when an API request fails.

---

# 10. Validation and Error Handling

Use Zod schemas for forms.

Validate:

- Required fields.
- Valid dates.
- End date must not precede start date.
- Positive seat count.
- Valid phone number format.
- Registration number format.
- Required vehicle selection.

Always handle backend errors.

Important PostgreSQL errors:

| Error code | Meaning | UI response |
|---|---|---|
| 42501 | Permission denied | Show authorization message |
| 23P01 | Reservation overlap | Refresh availability |
| 23505 | Duplicate record | Show duplicate message |
| 23503 | Foreign key violation | Show related record error |
| 28000 | Authentication required | Redirect to login |

Do not expose raw SQL error messages to normal users.

Log useful diagnostic details server-side without logging passwords, tokens or customer personal information unnecessarily.

---

# 11. Security Requirements

Security is a core product requirement.

## 11.1 Authentication

- Use Supabase Auth.
- Protect authenticated routes.
- Handle expired sessions.
- Provide secure logout.
- Do not store credentials manually in local storage.

## 11.2 Authorization

- Do not trust role information from the browser.
- Do not rely on hidden buttons as access control.
- Do not trust client-supplied owner IDs.
- Do not trust client-supplied booking creator IDs.
- Use RLS and existing RPC authorization checks.

## 11.3 Customer Data Privacy

Customer information must only be available to authorized booking creators under the current backend policy.

Never include customer details in:

- Shared availability responses.
- Notifications sent to other lot members.
- Public URLs.
- Client-side logs.
- Analytics events.

## 11.4 Service Role

The service-role key must never appear in:

- Browser bundles.
- Public environment variables.
- Client components.
- Git repositories.

## 11.5 Data Mutation

Use existing RPC functions for sensitive operations.

Avoid direct table updates for:

- Booking creation.
- Booking cancellation.
- Membership approval.
- Membership removal.
- Vehicle submission.
- Vehicle approval.
- Vehicle archival.

---

# 12. Important Backend Gaps and Integration Dependencies

Cursor must be aware that some backend capabilities require confirmation or further implementation.

Do not silently invent missing backend functionality.

| Feature | Current status | Frontend instruction |
|---|---|---|
| Authentication | Implemented | Integrate |
| Vehicle registration | Implemented | Integrate |
| Vehicle archival | Implemented | Integrate |
| Lot creation | Implemented | Integrate |
| Membership requests | Implemented | Integrate |
| Membership approval | Implemented | Integrate |
| Membership removal | Implemented | Integrate |
| Vehicle submission | Implemented | Integrate |
| Vehicle approval | Implemented | Integrate |
| Lot booking | Implemented | Integrate |
| Independent booking | Implemented | Integrate |
| Owner blocks | Implemented | Integrate |
| Cancellation | Implemented | Integrate |
| Global overlap prevention | Implemented | Integrate |
| Availability visibility | Implemented | Integrate |
| Individual visibility overrides | Implemented | Integrate |
| Identity visibility | Not fully implemented | Keep disabled |
| Rejoining after removal | Needs backend support | Show appropriate message |
| Manager view of bookings created by other managers | Needs secure RPC | Do not bypass RLS |
| Notification read updates | Column permission review pending | Do not implement until confirmed |

Before implementing each integration, inspect the actual function signature and response structure.

If a backend capability is missing, document it and ask for approval before modifying the database.

---

# 13. Testing Requirements

Use:

- Vitest for unit tests.
- React Testing Library for component tests.
- Playwright for end-to-end tests.

## 13.1 Authentication Tests

- Register user.
- Login.
- Logout.
- Invalid login.
- Password reset.
- Protected route access.

## 13.2 Vehicle Tests

- Register vehicle.
- Edit vehicle.
- Submit vehicle to lot.
- Archive vehicle.
- Prevent booking of archived vehicle.

## 13.3 Lot Tests

- Create lot.
- Request membership.
- Approve membership.
- Reject membership.
- Remove member.
- Verify removed member loses access.

## 13.4 Booking Tests

- Create lot booking.
- Create independent booking.
- Create owner block.
- Cancel own booking.
- Reject cancellation by another user.
- Reject overlapping booking.
- Verify cancelled reservation releases availability.

## 13.5 Privacy Tests

- Owner cannot read another owner's customer booking details.
- Non-member cannot access lot availability.
- Owner cannot access another owner's private vehicle records.
- Removed member cannot access lot data.
- Customer information is absent from shared notifications.

## 13.6 Responsive Tests

Test:

- Desktop.
- Tablet.
- Mobile.

All core workflows must work on mobile.

---

# 14. Development Phases

Do not build the entire application in one uncontrolled generation.

Develop in the following phases.

## Phase 1 — Project Setup

- Initialize Next.js.
- Configure TypeScript.
- Configure Tailwind.
- Install shadcn/ui.
- Configure Supabase.
- Configure environment variables.
- Implement authentication.
- Create protected layout.

Deliverable: Working login and dashboard shell.

## Phase 2 — Vehicle Management

- Vehicle listing.
- Vehicle registration.
- Vehicle editing.
- Vehicle archival.
- Vehicle detail page.

Deliverable: Complete vehicle owner functionality.

## Phase 3 — Lot Management

- Lot creation.
- Lot listing.
- Join lot.
- Membership requests.
- Membership approval.
- Membership removal.
- Vehicle submission.
- Vehicle approval.

Deliverable: Complete lot and member management.

## Phase 4 — Booking Management

- Lot booking.
- Independent booking.
- Owner block.
- Booking listing.
- Booking cancellation.

Deliverable: Complete booking workflows.

## Phase 5 — Availability Calendar

- Calendar views.
- Date filters.
- Vehicle filters.
- Availability integration.
- Permission-aware visibility.

Deliverable: Global availability interface.

## Phase 6 — Notifications and Settings

- Notification list.
- Read/unread status when backend permissions are ready.
- Lot settings.
- Individual member permissions.
- Profile management.

Deliverable: Complete management dashboard.

## Phase 7 — Testing and Deployment

- Run automated tests.
- Test all user roles.
- Test privacy and authorization.
- Test mobile responsiveness.
- Deploy to Vercel.
- Configure production environment variables.

Deliverable: MVP ready for pilot usage.

---

# 15. Cursor IDE Development Instructions

Use the following instructions as development rules.

1. First inspect the existing repository.
2. If the repository is empty, initialize the Next.js application.
3. Before coding, understand the existing Supabase schema.
4. Generate database TypeScript types.
5. Create a clear implementation plan.
6. Implement one development phase at a time.
7. Do not create duplicate backend functionality.
8. Do not modify Supabase schema without explicit approval.
9. Use reusable React components.
10. Use strict TypeScript.
11. Avoid `any` wherever possible.
12. Use server-side authentication checks.
13. Keep sensitive operations behind existing RPC functions.
14. Implement proper loading and error states.
15. Make the application mobile responsive.
16. Do not use mock data in production functionality.
17. Do not leave important buttons non-functional.
18. Document any backend integration gaps.
19. Run linting and type checks after each phase.
20. Maintain a README with setup and deployment instructions.

## Mandatory Cursor Workflow

For every phase:

1. Inspect existing code and dependencies.
2. Explain the proposed implementation.
3. List files to create or modify.
4. Implement the phase.
5. Run TypeScript checks.
6. Run linting.
7. Fix errors.
8. Summarize completed functionality.
9. Identify any backend dependencies.
10. Wait for approval before moving to the next phase.

Do not generate all screens simultaneously.

---

# 16. MVP Acceptance Criteria

The MVP is considered ready when:

- Users can register and log in.
- Owners can manage their vehicles.
- Managers can create lots.
- Owners can request membership.
- Managers can approve or remove members.
- Owners can submit vehicles to lots.
- Managers can approve vehicles.
- Managers can create bookings using approved vehicles.
- Owners can create independent bookings.
- Owners can block their vehicles.
- Users can cancel only their own bookings.
- The system prevents overlapping reservations globally.
- Vehicle availability is displayed according to permissions.
- Archived vehicles cannot be used for new bookings.
- Historical booking records are preserved.
- Customer details remain private.
- Notifications are delivered without exposing customer information.
- The application works on mobile and desktop.
- No service-role credentials are exposed.

---

# 17. Final Instruction to Cursor

Build this project as a production-minded but cost-conscious MVP.

Prioritize simplicity, correctness, data security and usability over unnecessary features.

The application will initially be used by a small number of local vehicle managers and vehicle owners. It should therefore be lightweight, easy to maintain and economical to host.

Do not introduce unnecessary paid infrastructure, complex state-management libraries or additional backend services.

Use the existing Supabase backend as the source of truth.

**Start with Phase 1 only. Inspect the repository and Supabase integration requirements, prepare the implementation plan, and wait for approval before proceeding.**

