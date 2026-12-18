# Humans First Community Platform --- Development Plan

> **Purpose:** This document is the source of truth for building the
> Humans First global community platform. Give it to Cursor or Claude as
> the project implementation plan.
>
> **Instruction to the coding agent:** Read this entire document before
> making changes. Do not attempt to build the whole application in one
> pass. Inspect the existing repository first, identify what already
> exists, propose a short implementation plan for the next phase, then
> implement one phase at a time. Preserve working functionality. Do not
> invent business rules where this document marks them as requiring
> confirmation.

------------------------------------------------------------------------

## 1. Product Overview

Build a global community management platform for **Humans First** with
three connected experiences:

1.  **Public community entry page** --- explains the community and
    directs visitors to join or sign in.
2.  **Member portal** --- passwordless OTP registration/login, member
    profile, assigned book illustration, member discovery, community
    activity, newsletter preferences, question submission to Vineet
    Nayar, published answers, and access to community content.
3.  **Admin portal** --- separate admin sign-in and a protected
    dashboard to manage members, invitations/imports, questions and
    answers, newsletters, content, illustrations, communications,
    settings, roles and audit logs.

The platform should be secure, responsive, accessible, maintainable and
ready to support thousands of member records, including an initial
import of approximately 5,000 existing tour registrants.

### Product principles

-   Keep registration simple and low-friction.
-   Use OTP/passwordless authentication; do not introduce member
    passwords.
-   Keep admin access separate from member access.
-   Enforce authorization on the server/API, not only by hiding UI.
-   Respect consent and member privacy in all communication and
    directory features.
-   Use reusable components and shared business logic.
-   Build an MVP first; keep optional/future functionality clearly
    separated.
-   Never publish a question or answer without an explicit admin
    publishing action.
-   Do not send marketing messages to imported contacts unless valid
    consent and applicable requirements permit it.

------------------------------------------------------------------------

## 2. Technology and Engineering Standards

Use the existing repository's conventions if a project already exists.
If starting from scratch, use:

-   Next.js App Router
-   TypeScript
-   Tailwind CSS
-   shadcn/ui
-   Lucide icons
-   MongoDB Atlas
-   Mongoose
-   Zod for server-side and client-side validation
-   React Hook Form for forms
-   A secure passwordless OTP/session implementation
-   Email provider such as Resend or AWS SES
-   WhatsApp Business API provider, subject to approved templates and
    provider access
-   AWS S3 or an equivalent object-storage service for profile photos,
    illustrations and content media
-   Recharts for admin charts
-   Mapbox or another approved map provider for aggregate community
    geography

Do not assume that all providers are configured. Create provider
interfaces/adapters and document the environment variables needed. Never
hard-code API keys or secrets.

### Code quality requirements

-   Strict TypeScript; avoid `any` unless justified.
-   Validate all API inputs with Zod.
-   Keep database access out of presentational components.
-   Use service/repository modules for business logic and data access.
-   Use server components by default; use client components only when
    interaction requires them.
-   Add loading, empty, success and error states to all data-driven
    screens.
-   Add pagination and database indexes for large lists.
-   Use accessible labels, keyboard navigation and clear focus states.
-   Use consistent date/time handling and store timestamps in UTC.
-   Add tests for critical business logic and authorization.
-   Do not leave fake data, TODO-only buttons or nonfunctional controls
    in completed features.
-   If a feature depends on an unresolved business decision, implement a
    safe configurable foundation and document the decision needed.

------------------------------------------------------------------------

## 3. Application Areas and Route Plan

Use route groups/layouts to keep public, member and admin experiences
visually and logically separate.

Suggested routes (adjust to existing routing conventions where
appropriate):

### Public

-   `/community` --- community landing page
-   `/community/signup` --- new member registration
-   `/community/login` --- existing member login
-   `/community/verify-otp` --- OTP verification

### Member portal

-   `/community/dashboard`
-   `/community/profile`
-   `/community/identity-card`
-   `/community/members`
-   `/community/members/[memberId]`
-   `/community/activity`
-   `/community/map`
-   `/community/ask-vineet`
-   `/community/my-questions`
-   `/community/answers`
-   `/community/newsletter`
-   `/community/idea-shots`
-   `/community/idea-shots/[slug]`
-   `/community/spark-series`
-   `/community/spark-series/[slug]`
-   `/community/spark-series/[slug]/[episodeSlug]`
-   `/community/the-human-edit`
-   `/community/the-human-edit/[slug]`
-   `/community/notifications`
-   `/community/settings`

### Admin portal

-   `/admin/login`
-   `/admin/dashboard`
-   `/admin/members`
-   `/admin/members/[memberId]`
-   `/admin/invitations`
-   `/admin/registrations` (only if manual approval is enabled)
-   `/admin/community/activity`
-   `/admin/community/directory`
-   `/admin/community/map`
-   `/admin/questions`
-   `/admin/questions/[questionId]`
-   `/admin/answers`
-   `/admin/newsletters`
-   `/admin/newsletters/new`
-   `/admin/newsletters/[newsletterId]`
-   `/admin/newsletters/subscribers`
-   `/admin/newsletters/scheduled`
-   `/admin/newsletters/sent`
-   `/admin/content`
-   `/admin/content/idea-shots`
-   `/admin/content/spark-series`
-   `/admin/content/the-human-edit`
-   `/admin/content/categories`
-   `/admin/illustrations`
-   `/admin/communication/email-templates`
-   `/admin/communication/whatsapp-templates`
-   `/admin/communication/notifications`
-   `/admin/communication/history`
-   `/admin/data/import`
-   `/admin/data/import-history`
-   `/admin/data/export`
-   `/admin/administration/admin-users`
-   `/admin/administration/roles`
-   `/admin/administration/activity-logs`
-   `/admin/settings`

Do not create separate pages merely to match this list if a
well-designed tabbed/detail interface is more appropriate. The
navigation should remain clear and consistent.

------------------------------------------------------------------------

## 4. Member Portal --- Complete Feature Requirements

### 4.1 Community landing page

Display: - Humans First brand identity and community introduction. -
Clear benefits/reasons to join. - Community statistics, only when backed
by real data. - Country/member highlights or aggregate map preview. -
Recently joined members, if public visibility is enabled. -
Introductions to Idea Shots, Spark Series and The Human Edit. -
Newsletter introduction. - Primary **Join the Community** CTA. -
Secondary **Already a member? Log in** CTA.

### 4.2 Passwordless registration and login

Registration fields:

  -----------------------------------------------------------------------
  Field                               Requirement
  ----------------------------------- -----------------------------------
  Full name                           Required

  Email                               Required

  Mobile number                       Required or configured by business

  City                                Required

  Country                             Required

  Current role                        Required

  Organisation                        Optional

  What do you want from Humans First? Required; use a suitable short
                                      text/select design approved by
                                      business

  Email communication consent         Store explicit choice and timestamp

  WhatsApp communication consent      Store explicit choice and timestamp
  -----------------------------------------------------------------------

Requirements: - Registration form validation. - OTP sent to the
selected/verified channel. - OTP expiry, resend cooldown, maximum
attempts and rate limits. - One-time OTP use; never store OTP in
plaintext. - Prevent account enumeration where practical. - Verify email
and phone independently when each is used. - Existing member login using
email or mobile and OTP. - Secure session cookies, session expiry and
logout. - Change email/mobile only after verification. - No member
password field or password-based login.

Business decision: confirm whether email, mobile, or either is mandatory
and which OTP channels are enabled at launch.

### 4.3 Member dashboard

Display: - Personalized greeting. - Member's assigned identity-card
illustration. - Profile completion indicator. - Community statistics. -
Recently joined members. - Links to member directory and community
map. - Ask Vineet CTA and the member's question status summary. -
Recently published answers. - Newsletter subscription status. - Featured
content from the three content areas. - Notifications and announcements.

Only show statistics/content that the member is authorized to see.

### 4.4 Member profile

Profile fields: - Profile photo - Full name - Bio - Role/designation -
Organisation - City and country - LinkedIn URL - Interests - Joined
date - Assigned illustration - Optional activity badges

Features: - View and edit profile. - Upload/replace photo. - Profile
completion indicator. - Visibility controls for directory/profile
fields. - Email and mobile verification indicators. - Change contact
details through re-verification.

Never expose private email/mobile details in public/member directory
responses by default.

### 4.5 Book illustration identity card

-   Each member is assigned one of 34 book illustrations.
-   Display the assigned illustration on the dashboard and
    profile/identity-card page.
-   Allow download/share only if the business approves.
-   Assignment must be deterministic and based on approved profile-input
    rules, not arbitrary random selection.
-   Admin may manually override an assignment.
-   Store the selected illustration reference and assignment reason/rule
    where useful.

**Business dependency:** obtain the 34 illustration assets and the exact
mapping rules from profile inputs to illustrations. Until supplied,
build the data model and admin management UI without inventing the
mapping.

### 4.6 Member directory

-   Search members by name and approved public fields.
-   Filter by country, city, role, organisation and interests.
-   Grid/list presentation.
-   Pagination.
-   Member profile preview/detail.
-   Sort by newest/oldest where useful.
-   Respect profile visibility and field-level privacy settings.
-   Do not reveal private contact details.

### 4.7 Community activity feed

-   Show recent member joins and approved community activities.
-   Display member name, approved profile image, city/country (subject
    to privacy setting) and relative join date.
-   Paginate or load more.
-   Admin can enable/disable the feed.
-   Do not expose internal administrative activity.

### 4.8 Global community map

-   Show aggregate member counts by country and, where appropriate,
    city.
-   Clicking a country may show aggregate counts and a filtered public
    member list.
-   Search/zoom controls.
-   Do not display precise residential locations or exact addresses.
-   Respect directory visibility and member location-sharing
    preferences.

### 4.9 Ask Vineet Nayar

Question submission form: - Question title - Question body - Category -
Submit action - Confirmation state

Member features: - Submit a question. - View their own submitted
questions. - View status and submission date. - Edit or withdraw only
while the question is in an allowed state (business rule to define). -
Receive status notifications. - Read published questions and answers.

Suggested statuses: - `pending` - `under_review` - `selected` -
`sent_to_vineet` - `answered` - `published` - `rejected` - `archived`

Members must not see internal notes, reviewer discussions or unpublished
answers.

### 4.10 Published questions and answers

-   List published Q&A.
-   Search and filter by category.
-   Sort by publication date.
-   Detail page with question, answer and publication date.
-   Share action if approved.
-   Only show records explicitly marked published.

### 4.11 Newsletter preferences

-   Subscribe/unsubscribe.
-   Show current subscription status.
-   Record consent source, timestamp and preference changes.
-   Confirm subscription changes.
-   Keep newsletter subscription separate from general account creation
    and other communication consent.
-   Respect unsubscribe requests and suppress future marketing sends as
    required.

### 4.12 Content experiences

Three content types:

1.  **Idea Shots**
2.  **Spark Series**
3.  **The Human Edit**

Common capabilities: - Listing and detail pages. - Thumbnail/cover
image. - Title, summary and author where applicable. - Preview or
glimpse. - Full content display based on access rules. -
Search/category/tag filters where appropriate. - Responsive media player
for audio/video. - Share action if approved.

Spark Series: - Series details. - Ordered episodes. - Episode media and
descriptions. - Previous/next episode navigation.

The Human Edit: - Article listing and detail. - Rich content, author,
publication date, category and tags.

**Glimpse-then-unlock business rule is unresolved.** Build a
configurable access model supporting at least: - Public preview -
Login-required full content - Restricted/selected-member content -
Optional admin-granted access

Do not implement payment or paid subscriptions unless explicitly
requested.

### 4.13 Member settings and notifications

-   Profile visibility.
-   Communication preferences.
-   Newsletter subscription preferences.
-   Email/WhatsApp consent management.
-   In-app notifications.
-   Read/unread state.
-   Active session view/revoke where supported.
-   Logout.
-   Account deletion/deactivation request.

------------------------------------------------------------------------

## 5. Admin Portal --- Navigation and Complete Features

Use a separate admin login route and separate admin layout. Admin access
must be protected by server-side authorization and permissions.

### Recommended sidebar

``` text
OVERVIEW
  Dashboard

COMMUNITY MANAGEMENT
  All Members
  Invitations
  Pending Registrations (conditional)
  Community Activity
  Member Directory Preview
  Global Community Map

ENGAGEMENT
  Ask Vineet / Questions
  Answers

NEWSLETTER
  Subscribers
  Create Newsletter
  Scheduled Newsletters
  Sent Newsletters
  Analytics

CONTENT MANAGEMENT
  Idea Shots
  Spark Series
  The Human Edit
  Categories

ILLUSTRATIONS
  All Illustrations
  Assignment Rules

COMMUNICATION
  Email Templates
  WhatsApp Templates
  Notifications
  Communication History

DATA MANAGEMENT
  Import Members
  Import History
  Export Data

ADMINISTRATION
  Admin Users
  Roles & Permissions
  Activity Logs

SETTINGS
  Registration
  OTP
  Profile & Privacy
  Community
  General Settings
```

### 5.1 Admin dashboard

KPI cards: - Total members - New members in selected period -
Imported/invited contacts - Pending questions - Selected questions -
Published answers - Active newsletter subscribers - Countries
represented

Charts/reports: - Member growth by day/week/month/year. - Country
distribution. - Question status distribution. - Newsletter performance
when provider metrics are available.

Recent activity: - New registrations. - Recent questions. - Newsletter
events. - Recently published answers/content. - Important admin actions.

Quick actions: - Add member (if permitted). - Import members. - Create
newsletter. - Review questions. - Create content.

All metrics must be calculated from real database data, not hard-coded
demo values.

### 5.2 All members

Table: - Member ID - Profile image - Name - Email - Mobile -
City/country - Role - Organisation - Joined date - Status - Actions

Features: - Global/member search. - Filters by country, city, role,
organisation, status and date. - Sorting. - Server-side pagination. -
View full member profile. - Edit permitted fields. -
Suspend/reactivate. - Soft delete/deactivate with confirmation and audit
log. - Export selected/all permitted records. - View consent and
newsletter status. - View assigned illustration. - View member activity
and submitted questions.

### 5.3 Invitations and imported contacts

-   Add one contact manually.
-   CSV upload.
-   CSV preview.
-   Column mapping.
-   Validation and duplicate detection.
-   Import summary: total, imported, duplicates, invalid/failed.
-   Store source/event name and consent evidence/status.
-   Track invitation status: imported, invited, sent, registered,
    expired/cancelled.
-   Send/resend/cancel invitations.
-   Search/filter by source, country, status and date.
-   Import history and downloadable error report.

Imported contacts are not automatically active members. Do not send
invitations or marketing messages without appropriate
authorization/consent.

### 5.4 Pending registrations

Only build/use this workflow if the business chooses manual approval. If
OTP verification automatically activates members, omit this navigation
item or leave it disabled.

If enabled: - Review pending member details. - Approve/reject. - Add
internal notes. - Notify member of decision.

### 5.5 Community administration

-   View activity feed.
-   Preview member directory.
-   View aggregate global map.
-   Country/city statistics.
-   Configure directory visibility.
-   Configure activity feed.
-   Configure which profile fields are public.
-   Ensure admin views do not bypass privacy policy without an
    authorized purpose.

### 5.6 Question management

-   View all questions.
-   Search/filter by member, category, date and status.
-   Open question detail with submitter profile.
-   Add private admin notes.
-   Move through defined statuses.
-   Select/reject/archive questions.
-   Assign selected questions to Vineet.
-   Record when a question was sent to Vineet and by whom.
-   Track answer pending/received.

### 5.7 Answer management

-   Add Vineet's answer.
-   Edit answer.
-   Save draft.
-   Preview.
-   Publish/unpublish.
-   Record author/editor and timestamps.
-   Link answer to its question.
-   Notify submitting member when appropriate.
-   Display only published answers in the member portal.

MVP workflow: admin receives Vineet's response outside the platform,
enters it, reviews it and publishes it. A separate Vineet
login/answering portal is a future option, not required for MVP.

### 5.8 Newsletter management

Subscribers: - Search/filter subscribers. - View subscription
source/date/status. - Export permitted subscriber list. -
Unsubscribe/suppress with audit trail.

Create newsletter: - Title - Email subject - Preview text - Rich text
content - Images/links/CTA - Draft/save - Desktop/mobile preview - Test
email

Sending: - Select eligible, consented audience. - Schedule or send. -
Cancel scheduled send. - Track sending job status. - Prevent duplicate
sends where possible. - Respect unsubscribe/suppression lists.

History/analytics: - Sent newsletters. - Recipient count. -
Delivery/bounce status. - Open/click metrics only where supported and
enabled by provider. - Unsubscribe metrics. - Do not claim analytics the
provider does not supply.

### 5.9 Content management

Common: - Create/edit/archive content. - Upload cover image and media. -
Title, slug, summary, body, author, category, tags. - Preview. -
Draft/scheduled/published status. - Publish/unpublish. - Configure
preview length and access policy.

Idea Shots: - Manage individual short-form content items.

Spark Series: - Create series. - Add/edit/reorder episodes. - Upload
episode media. - Manage episode descriptions and publication status.

The Human Edit: - Create/manage articles. - Author, categories, tags and
publication date.

Access rules: - Public preview. - Login-required. -
Selected-member/restricted. - Admin-granted access. - View access
history. - Grant/revoke access.

### 5.10 Illustration management

-   Upload/manage the 34 illustration assets.
-   Name/description/identifier.
-   Preview.
-   Enable/disable.
-   Replace asset.
-   View member assignment counts.
-   Configure approved assignment rules.
-   Manually override member assignment.
-   Track who changed an assignment and when.

### 5.11 Communication management

Email templates: - OTP - Welcome - Invitation - Registration
confirmation - Question received - Question status update - Answer
published - Newsletter-related transactional messages

WhatsApp templates: - Welcome/invitation/updates only where approved by
provider and consent requirements.

Features: - Create/edit templates. - Preview. - Test send. -
Enable/disable. - Template variables with validation. - Communication
history with recipient, channel, type, timestamp, provider status and
failure reason.

### 5.12 Notifications

-   Create in-app announcement/notification.
-   Target all members or eligible selected segments.
-   Schedule where supported.
-   View delivery/read status.
-   Avoid exposing recipients' private details to other members.

### 5.13 Data import/export

Import: - CSV upload, preview, mapping, validation, duplicate checks,
consent handling, result report and import history.

Export: - Members. - Invitations. - Questions. - Published answers. -
Newsletter subscribers. - Other permitted reports.

Require appropriate permissions; log exports and avoid exporting
unnecessary sensitive fields.

### 5.14 Admin users, roles and permissions

Suggested roles: - **Super Admin:** full access. - **Community
Manager:** members, invitations, community and questions. - **Content
Manager:** content and illustrations. - **Communication Manager:**
newsletters, templates and communication.

Requirements: - Create/edit/deactivate admin users. - Assign roles. -
Granular permission checks for sensitive actions. - Protect every admin
API route. - Record important actions in audit logs. - Never allow
public registration to create an admin account.

### 5.15 Activity logs

Record: - Actor/admin ID. - Action. - Entity type and entity ID. -
Timestamp. - Relevant before/after changes where appropriate. - Request
metadata where appropriate.

Log sensitive actions such as: - Member suspension/deletion. - Consent
changes. - Question selection/rejection/publication. - Answer
publication. - Newsletter sends. - CSV import/export. - Role/permission
changes. - Illustration overrides. - Settings changes.

### 5.16 Settings

Registration: - Enable/disable signup. - Required/optional fields. -
Auto-activation vs manual approval.

OTP: - Enabled channels. - Expiration. - Resend cooldown. - Attempt
limit. - Rate limits. - Provider configuration status (never display
secret values).

Profile/privacy: - Editable fields. - Public/private fields. - Directory
visibility defaults.

Community: - Activity feed toggle. - Directory toggle. - Map toggle. -
Location aggregation settings.

Illustrations: - Assignment rules and manual override policy.

General: - Brand settings. - Sender configuration. - Time zone. -
Provider configuration status.

------------------------------------------------------------------------

## 6. Data Model Plan

Design Mongoose schemas with timestamps, validation, indexes and
explicit relationships. Names may be adapted, but maintain equivalent
data and constraints.

### Core collections

#### `users`

Suggested fields: - `name` - `email` (normalized; unique when present) -
`emailVerifiedAt` - `mobile` (normalized; unique when present) -
`mobileVerifiedAt` - `city` - `country` - `role` - `organisation` -
`humansFirstInterest` - `profilePhoto` - `bio` - `linkedinUrl` -
`interests[]` - `profileVisibility` - `fieldVisibility` -
`illustrationId` - `illustrationAssignmentRule` - `accountStatus`
(`active`, `suspended`, `deactivated`, etc.) - `emailConsent` (status,
timestamp, source, policy/version if available) - `whatsappConsent`
(status, timestamp, source, policy/version if available) -
`newsletterStatus` or a reference to subscription records - `joinedAt` -
`lastLoginAt`

#### `admins`

-   Name
-   Email
-   Authentication identity/credential reference
-   Role IDs
-   Active/deactivated status
-   Last login
-   Timestamps

#### `roles` / permissions

-   Role name
-   Permission keys
-   Description
-   System-role flag

#### `otps`

-   Destination (normalized email/mobile)
-   Purpose (`signup`, `login`, `verify_email`, `verify_mobile`, etc.)
-   Hashed OTP
-   Expiry
-   Attempt count
-   Resend metadata
-   Consumed timestamp
-   Rate-limit metadata

Never store raw OTPs.

#### `sessions`

Only if not using a trusted session store/provider: - User/admin ID -
Session token hash - Expiry - Revoked timestamp - Device/session
metadata

#### `illustrations`

-   Name
-   Unique key
-   Description
-   Asset URL/key
-   Active status
-   Assignment rule reference/config
-   Sort order

#### `questions`

-   User ID
-   Title
-   Body
-   Category
-   Status
-   Submitted timestamp
-   Internal notes (admin-only)
-   Selected/assigned/sent timestamps
-   Assigned admin/owner
-   Published answer reference if applicable

#### `answers`

-   Question ID
-   Answer body
-   Draft/published status
-   Created/edited by admin
-   Published timestamp
-   Version/history if needed

#### `invitations`

-   Name/email/mobile
-   Source/event
-   Consent metadata
-   Import batch ID
-   Status
-   Invitation sent/accepted/expired timestamps
-   Linked user ID after registration

#### `importBatches`

-   File name
-   Uploaded by
-   Source
-   Counts (total, imported, duplicate, invalid, failed)
-   Status
-   Error report reference
-   Timestamp

#### `newsletters`

-   Title
-   Subject
-   Preview text
-   Content
-   Status (`draft`, `scheduled`, `sending`, `sent`, `cancelled`,
    `failed`)
-   Scheduled/sent timestamps
-   Audience/segment definition
-   Provider campaign/job ID
-   Created/updated by

#### `newsletterSubscriptions`

-   User ID or contact reference
-   Email
-   Status
-   Consent source/timestamp
-   Subscribed/unsubscribed timestamps
-   Suppression reason where relevant

#### `contents`

-   Type (`idea_shot`, `spark_series`, `human_edit`)
-   Title
-   Slug
-   Summary
-   Body/media
-   Cover image
-   Author
-   Category/tags
-   Preview configuration
-   Access policy
-   Status
-   Published/scheduled timestamps
-   Created/updated by

#### `episodes`

-   Series/content ID
-   Title
-   Slug
-   Description
-   Media reference
-   Sort order
-   Preview/access configuration
-   Status

#### `contentAccess`

-   Content ID
-   User ID or group/segment reference
-   Grant/revoke status
-   Reason
-   Granted/revoked by
-   Timestamps

#### `notifications`

-   Recipient or audience reference
-   Type
-   Title/body
-   Link
-   Read status/timestamp
-   Delivery channel/status where applicable

#### `emailTemplates` / `whatsappTemplates`

-   Template key
-   Name
-   Subject/body/provider template ID
-   Variables
-   Enabled status
-   Updated by

#### `communicationLogs`

-   Recipient reference
-   Channel
-   Template/message type
-   Provider message ID
-   Status
-   Failure reason
-   Sent timestamp

#### `activityLogs`

-   Actor type/ID
-   Action
-   Entity type/ID
-   Before/after summary
-   Timestamp

#### `feedback` (optional)

-   User ID
-   Category
-   Message
-   Status
-   Internal notes
-   Timestamp

### Data design rules

-   Add indexes for normalized email/mobile, member search/filter
    fields, question status/date, content slug/status, newsletter
    subscription status and common foreign keys.
-   Use unique constraints where valid.
-   Avoid duplicating sensitive personal data across collections.
-   Use references for relationships and populate selectively.
-   Use soft-delete/deactivation where auditability or recovery is
    needed.
-   Keep consent records auditable and do not infer consent from
    registration.
-   Store media in object storage; store object keys/URLs and metadata
    in MongoDB.
-   Never store large binary media directly in MongoDB unless there is a
    specific approved reason.

------------------------------------------------------------------------

## 7. Authentication, Authorization and Security

### Authentication boundaries

-   Member and admin login experiences must be separate.
-   Use secure, server-managed sessions.
-   Admin accounts are provisioned by an authorized admin; no public
    admin signup.
-   A member must never become an admin by editing a client-side value
    or request payload.
-   Validate account status on protected requests.
-   Revoke sessions when accounts are suspended or access is revoked, as
    appropriate.

### Authorization

Implement reusable server-side helpers such as: - `requireMember()` -
`requireAdmin()` - `requirePermission("members.read")` -
`requireActiveUser()`

The exact helper names can vary. Enforce access in route handlers/server
actions and data access, not just layouts or middleware.

### Security requirements

-   Hash OTP values before persistence.
-   Rate-limit OTP creation and verification.
-   Use secure, HttpOnly, SameSite cookies.
-   Validate and sanitize all inputs.
-   Protect against IDOR by checking record ownership/permissions.
-   Validate upload MIME type, size and extension; use safe
    object-storage permissions.
-   Keep secrets in environment variables.
-   Avoid logging OTPs, tokens or sensitive personal information.
-   Add CSRF protection where relevant to the chosen session
    architecture.
-   Add security headers and safe rendering of rich content.
-   Ensure unpublished questions/answers and internal notes are
    inaccessible to members.
-   Restrict exports and log them.
-   Add backup/restore plan and error monitoring before production.

------------------------------------------------------------------------

## 8. API/Service Boundaries

Organize APIs by domain. Exact route conventions may follow the
repository.

Suggested domains: - Auth: registration, request OTP, verify OTP, login,
logout, contact verification. - Members: current profile, update
profile, public directory, member detail. - Admin members: list, detail,
update, suspend/reactivate, export. - Invitations/imports: upload,
validate, preview, import, send invitation, history. - Illustrations:
list, assign, override, admin CRUD. - Questions: submit, member's
questions, admin list/detail/status/selection. - Answers:
create/edit/draft/publish/unpublish, published member list/detail. -
Newsletters: subscription preferences, admin CRUD,
schedule/send/history/analytics. - Content: public/member
listing/detail, admin CRUD, publishing and access grants. - Community:
activity feed, aggregate map statistics. - Notifications: list/read,
admin create/send. - Settings: permission-protected settings
read/update. - Administration: admins, roles, permissions, audit logs.

Use service modules for provider integrations (email, WhatsApp, storage,
maps) so providers can be replaced without rewriting business logic.

------------------------------------------------------------------------

## 9. Development Roadmap --- Build in This Order

The coding agent must work through these phases in order. Each phase
should end with working functionality, tests and a short implementation
summary.

### Phase 0 --- Repository inspection and decisions

1.  Inspect the current repository, package manager, framework version
    and existing features.
2.  Identify reusable components and existing backend integrations.
3.  Do not overwrite or remove working functionality.
4.  Produce an architecture proposal and list of unresolved business
    decisions.
5.  Confirm the app can run locally.

**Exit criteria:** Existing project is understood; proposed structure
and decisions are documented.

### Phase 1 --- Foundation and design system

1.  Configure TypeScript, linting and formatting.
2.  Configure Tailwind and shadcn/ui.
3.  Set up shared typography, spacing, buttons, inputs, tables, dialogs,
    toasts and loading states.
4.  Create separate public, member and admin layouts.
5.  Create responsive sidebar/header/navigation components.
6.  Add a consistent brand/theme foundation.

**Exit criteria:** Public, member and admin shell layouts render and
work responsively.

### Phase 2 --- Database foundation

1.  Configure MongoDB connection.
2.  Add environment variable validation.
3.  Create initial Mongoose models.
4.  Add indexes and schema validation.
5.  Add seed script for development-only data and the first Super Admin
    provisioning process.
6.  Document database setup.

**Exit criteria:** Database connects; models and indexes are ready; no
production credentials are committed.

### Phase 3 --- Authentication and authorization

1.  Implement member OTP request/verify flow.
2.  Implement OTP expiry, hashing, resend cooldown and attempt limits.
3.  Integrate email OTP provider.
4.  Add phone/WhatsApp provider only after credentials and business
    approval are available.
5.  Implement secure sessions and logout.
6.  Implement separate admin authentication.
7.  Implement server-side role/permission checks.
8.  Protect all member/admin routes and APIs.
9.  Test unauthorized and suspended-account behavior.

**Exit criteria:** Member and admin can authenticate separately; access
boundaries are tested.

### Phase 4 --- Registration and member profile

1.  Build onboarding form and validation.
2.  Store required registration fields and consent evidence.
3.  Complete OTP verification and account activation according to
    approved policy.
4.  Build member profile view/edit.
5.  Add profile photo upload.
6.  Add privacy/field visibility controls.
7.  Add profile completion state.

**Exit criteria:** A new member can register, verify, sign in and manage
their profile.

### Phase 5 --- Admin dashboard and member management

1.  Build dashboard KPI queries from real data.
2.  Build member table with server-side pagination.
3.  Add search, sorting and filters.
4.  Build member detail page.
5.  Add edit, suspend/reactivate and safe deactivation.
6.  Add CSV export with permission checks.
7.  Add audit events for admin changes.

**Exit criteria:** Admin can securely manage members and view accurate
statistics.

### Phase 6 --- Existing contacts, CSV import and invitations

1.  Build CSV upload and preview.
2.  Add column mapping.
3.  Validate records and normalize email/mobile.
4.  Detect duplicates against existing contacts and members.
5.  Preserve source and consent metadata.
6.  Import as invited contacts, not active members.
7.  Add invitation sending only for eligible contacts.
8.  Add resend/cancel/status tracking.
9.  Add import history and error report.

**Exit criteria:** Admin can safely import the existing approximately
5,000 contacts and track invitations.

### Phase 7 --- Illustration system

1.  Build illustration CRUD/gallery.
2.  Upload the 34 assets.
3.  Implement assignment rule configuration based on approved mapping.
4.  Assign illustration after onboarding.
5.  Display illustration on member dashboard/profile.
6.  Add admin manual override and audit log.

**Exit criteria:** Illustration assignment works with approved rules. If
mapping is not supplied, the feature remains safely configurable and is
not assigned using invented rules.

### Phase 8 --- Ask Vineet and answer publishing

1.  Build member question submission.
2.  Add question categories and validation.
3.  Build member's question list/status view.
4.  Build admin question list/detail/search/filter.
5.  Add internal notes and status workflow.
6.  Add selection and assignment to Vineet.
7.  Build admin answer editor/draft.
8.  Add preview, publish and unpublish.
9.  Display published Q&A to members.
10. Notify member on relevant status changes.

**Exit criteria:** A member can submit a question; admin can
review/select it; answer can be entered and published; members see only
published answers.

### Phase 9 --- Newsletter subscriptions and sending

1.  Build subscribe/unsubscribe preferences.
2.  Record consent and suppression status.
3.  Build subscriber management.
4.  Build newsletter editor and preview.
5.  Integrate email provider.
6.  Add test send.
7.  Add eligible audience selection.
8.  Add scheduled/send workflow and sending status.
9.  Add history and provider-supported analytics.

**Exit criteria:** Admin can send a test and a real newsletter to
eligible subscribers; unsubscribes are respected.

### Phase 10 --- Community discovery

1.  Build member directory API with privacy filtering.
2.  Build search/filter/pagination UI.
3.  Build public member profile view.
4.  Build recently joined activity feed.
5.  Build aggregate country/city statistics.
6.  Integrate map provider.
7.  Add admin controls for directory/feed/map visibility.

**Exit criteria:** Members can discover only the information other
members have chosen to share; map shows aggregate data.

### Phase 11 --- Content management and unlock rules

1.  Build common content model and admin CRUD.
2.  Build Idea Shots.
3.  Build Spark Series and episode management.
4.  Build The Human Edit.
5.  Add media upload/storage.
6.  Add preview/glimpse configuration.
7.  Implement configurable access policies.
8.  Build member listing/detail experiences.
9.  Test restricted content against direct URL/API access.

**Exit criteria:** Admin can publish all three content types; member
access follows server-enforced rules.

### Phase 12 --- Communications and notifications

1.  Build editable email templates.
2.  Add transactional email events.
3.  Add WhatsApp templates/integration where approved.
4.  Build in-app notifications.
5.  Add notification targeting and history.
6.  Add provider delivery/error logging.

**Exit criteria:** Configured communications are sent through provider
adapters and logged.

### Phase 13 --- Settings, roles and audit

1.  Build admin user management.
2.  Build roles and granular permissions.
3.  Apply permission checks to all admin operations.
4.  Build registration/OTP/profile/community settings.
5.  Build audit log viewer.
6.  Add settings validation and safe defaults.

**Exit criteria:** Admin capabilities are permission-controlled and
sensitive actions are auditable.

### Phase 14 --- Quality assurance and hardening

Test: - Signup, OTP, login, logout and expiry. - Admin/member
separation. - Suspended/deactivated account behavior. - Profile updates
and privacy. - CSV import, duplicate detection and failed rows. -
Illustration assignment and manual override. - Question
submission/status/answer publishing. - Newsletter consent, sending and
unsubscribe. - Content preview and restricted access. - Search, filters
and pagination with thousands of records. - Responsive layouts and
accessibility. - Upload validation and authorization. - Error handling,
logging and backups.

Add automated tests for critical services, authorization and key flows.
Run typecheck, lint, tests and production build.

**Exit criteria:** No critical authorization/privacy defects; core flows
pass; production build succeeds.

### Phase 15 --- UAT, deployment and launch

1.  Configure production database and indexes.
2.  Configure email, WhatsApp and storage providers.
3.  Configure production environment variables and domain.
4.  Deploy application.
5.  Provision Super Admin securely.
6.  Import contacts after data/consent review.
7.  Test real OTP delivery and registration.
8.  Test admin question workflow.
9.  Test newsletter with internal test recipients first.
10. Run UAT with stakeholders.
11. Fix launch-blocking issues.
12. Configure monitoring, backups and incident handling.
13. Launch and monitor.

**Exit criteria:** Stakeholders sign off UAT; production flows work;
backups and monitoring are active.

------------------------------------------------------------------------

## 10. MVP Scope and Launch Priorities

Do not delay the first usable platform while building every advanced
feature.

### MVP --- Must work end-to-end

1.  Separate admin login and protected admin dashboard.
2.  Member registration and login using email OTP.
3.  Basic member profile and profile editing.
4.  Admin member list, search, detail and status management.
5.  CSV import of existing contacts with duplicate checks and consent
    tracking.
6.  Invitation tracking.
7.  Ask Vineet question submission.
8.  Admin question review/selection.
9.  Admin entry of Vineet's answer and publishing.
10. Member view of published answers.
11. Basic newsletter subscription and unsubscribe.
12. Basic content management foundation for the three content types.
13. Basic illustration management, with assignment rules activated only
    after mapping is approved.
14. Security, privacy, audit for important actions and production
    deployment.

### Post-MVP / phased enhancements

-   WhatsApp OTP and automated WhatsApp messaging.
-   Advanced newsletter scheduling and analytics.
-   Global interactive map.
-   Advanced activity feed.
-   Full content access-grant management.
-   Advanced member badges/activity.
-   Dedicated Vineet login.
-   More advanced segmentation and notification automation.
-   Expanded analytics and reporting.

------------------------------------------------------------------------

## 11. Business Decisions and Dependencies

Do not guess these. Record the answer in a project decision log before
implementing the dependent behavior.

  -----------------------------------------------------------------------
  Decision                Options / required      Affected area
                          clarification           
  ----------------------- ----------------------- -----------------------
  Registration activation Immediate after OTP or  Registration/admin
                          manual admin approval   

  OTP channels            Email only for MVP,     Authentication
                          mobile SMS, WhatsApp,   
                          or combination          

  Required contact fields Is both email and       Registration
                          mobile mandatory?       

  34 illustration mapping Exact profile           Illustration engine
                          inputs/rules for each   
                          illustration            

  Existing 5,000 contacts Invite all eligible     Import/invitations
                          contacts, selected      
                          contacts, or another    
                          process                 

  Consent evidence        What                    Import/communication
                          consent/source/date     
                          exists in the legacy    
                          data?                   

  Question handoff        Admin shares selected   Ask Vineet
                          questions with Vineet   
                          externally, or Vineet   
                          gets a login?           

  Answer publishing       Does admin review every Q&A
                          answer before           
                          publication?            

  Content unlock          Login-required,         Content
                          selected members,       
                          manual grants, or other 
                          rule?                   

  Member directory        Which profile fields    Directory/map
  privacy                 are visible to other    
                          members?                

  Map granularity         Country only or         Community map
                          city-level aggregate?   

  Newsletter audience     All opted-in members or Newsletter
                          additional segments?    

  WhatsApp provider       Which approved          Communication
                          provider/account is     
                          available?              

  Launch scope/date       Which MVP modules are   Roadmap
                          mandatory for initial   
                          launch?                 
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 12. Required UX and Navigation Summary

### Member navigation

``` text
Dashboard
My Profile
My Identity Card
Community
  - Explore Members
  - Recently Joined
  - Global Map
Ask Vineet
  - Submit a Question
  - My Questions
  - Published Answers
Explore Content
  - Idea Shots
  - Spark Series
  - The Human Edit
Newsletter
Notifications
Settings
```

### Admin navigation

``` text
Dashboard

Community Management
  - All Members
  - Invitations
  - Pending Registrations (conditional)
  - Community Activity
  - Member Directory Preview
  - Global Community Map

Engagement
  - Questions / Ask Vineet
  - Answers

Newsletter
  - Subscribers
  - Create Newsletter
  - Scheduled
  - Sent
  - Analytics

Content Management
  - Idea Shots
  - Spark Series
  - The Human Edit
  - Categories

Illustrations
  - All Illustrations
  - Assignment Rules

Communication
  - Email Templates
  - WhatsApp Templates
  - Notifications
  - Communication History

Data Management
  - Import Members
  - Import History
  - Export Data

Administration
  - Admin Users
  - Roles & Permissions
  - Activity Logs

Settings
  - Registration
  - OTP
  - Profile & Privacy
  - Community
  - General
```

------------------------------------------------------------------------

## 13. Definition of Done for Every Feature

A feature is not complete merely because its screen exists.

For each feature, verify:

1.  UI is responsive and has loading/empty/error/success states.
2.  Data is persisted in MongoDB where required.
3.  Server-side validation is implemented.
4.  Authentication and authorization are enforced.
5.  Privacy and consent rules are respected.
6.  Errors are handled and useful messages are shown.
7.  Search/filter/pagination work where relevant.
8.  Critical behavior has automated or documented manual tests.
9.  No placeholder button or fake API remains.
10. Relevant audit/communication records are created.
11. TypeScript, lint and production build pass.

------------------------------------------------------------------------

## 14. Instructions for Cursor / Claude

Follow these rules throughout implementation:

1.  Read this `plan.md` completely before coding.
2.  Inspect the existing repository before creating or changing files.
3.  Do not rewrite the whole application if a project already exists.
4.  Create a `DECISIONS.md` file for unresolved business rules and
    confirmed answers.
5.  Create or maintain a `PROGRESS.md` file with completed phases,
    current phase, blockers and next steps.
6.  Implement one phase at a time in the order defined above.
7.  Before each phase, list files/modules expected to change and the
    acceptance criteria.
8.  After each phase, run relevant tests, lint, typecheck and build
    where practical.
9.  Summarize files changed, behavior implemented, tests run and
    remaining blockers.
10. Do not silently skip requirements.
11. Do not invent provider credentials, business rules, illustration
    mappings, content or consent.
12. Do not mark a feature complete if it is only a static mockup.
13. Use realistic development seed data only in development; never mix
    fake data into production.
14. Keep secrets in environment variables and provide `.env.example`
    with placeholder names only.
15. Ask for clarification only when a decision blocks safe
    implementation; otherwise build the configurable foundation and
    record the dependency.
16. Start with **Phase 0: repository inspection and architecture
    proposal**. Do not begin implementing all phases at once.

### First response expected from the coding agent

After reading this file and inspecting the repository, respond with:

-   Existing project summary.
-   Proposed architecture and route structure.
-   Existing code/features that can be reused.
-   Required environment variables and integrations.
-   Proposed database models.
-   Unresolved business decisions.
-   Phase 0 findings and the exact next implementation step.

Wait for approval before making broad architectural changes.

---

## 15. Additional Meeting-Specific Requirements and Clarifications

This section captures details from the project meeting that should not be lost during implementation. It supplements the feature and roadmap sections above.

### 15.1 Join the Community entry flow

The existing Humans First website should use **Join the Community** as the primary community CTA (replacing the previous generic movement/join CTA where the business approves the change).

On click, show a dedicated onboarding page with two clear paths:
- **Already a member?** Continue to OTP login.
- **New to Humans First?** Continue to signup.

After successful signup and OTP verification, collect only the approved basic details, create/activate the member account according to the registration policy, assign the illustration when mapping rules are available, and take the member to their dashboard.

### 15.2 Onboarding checklist and welcome journey

After joining, show a simple onboarding journey/checklist. The meeting specifically mentioned:
- Complete your profile.
- **Picture This** (the exact experience/content represented by this label must be confirmed with the business team).
- View your assigned book illustration/identity card.
- Discover the community.
- Set newsletter and communication preferences.

Send a welcome email and, where the member has provided valid WhatsApp consent and the provider/template is approved, a welcome WhatsApp message. Track delivery status. Do not send WhatsApp marketing messages based only on having a mobile number.

### 15.3 Existing registrants and future event imports

The initial migration is expected to include approximately 5,000 tour registrants. The import system must also support later event/contact lists, for example a Paris event list or other Humans First events.

For each imported record, retain as much source metadata as is available:
- Source/event name.
- Import batch and import date.
- Original registration date, if supplied.
- Consent status, consent timestamp and source, if supplied.
- Invitation/registration status.

Support deduplication across multiple event imports. Do not silently overwrite a member's newer profile or consent choices with older CSV values. Provide a conflict/skip/update policy and an import preview before committing changes.

### 15.4 Audience segments and selected-member communication

The meeting described selecting a subset of the wider Humans First contact/member database for community communications, newsletters and reminders. Add audience segmentation as a reusable capability for authorized admins.

Features:
- Create and name an audience segment.
- Build a segment using approved filters such as registration source/event, country, member status, role, consent status and newsletter subscription status.
- Preview the number and sample of eligible recipients before sending.
- Save/reuse segments.
- Exclude unsubscribed, suppressed, invalid or non-consented contacts from marketing sends.
- Keep an auditable record of who created/edited a segment and which campaign used it.

Segments must not override consent or unsubscribe status.

### 15.5 Audio-book reminders and one-touch updates

The meeting mentioned sending selected members occasional personalized updates, including audio-book reminders, through a simple/one-touch communication process.

Add this as a communication/campaign capability, subject to confirmation of the actual audio-book journey and approved channels:
- Admin can create an audio-book reminder/update message.
- Admin can choose an eligible saved audience segment or selected members.
- Admin can preview the recipient count and message.
- Admin can send immediately or schedule where supported.
- Send through approved email and/or WhatsApp providers only where consent and provider rules allow.
- Track sent/delivered/failed status and provider response.
- Prevent duplicate or unintended repeated sends.

Do not invent an audio-book catalogue, reminder schedule, or automated trigger until the business provides those requirements. The first implementation can support manually initiated reminders.

### 15.6 Monthly newsletter expectation

The meeting described a monthly newsletter. The newsletter system should therefore support a recurring monthly workflow, while still allowing one-off newsletters:
- Create and save a monthly newsletter draft.
- Select an eligible audience/segment.
- Schedule the send date/time.
- Review and edit before sending.
- Track sent history and provider-supported analytics.

A recurring schedule should not automatically send unfinished or unapproved content. Require an explicit admin approval/send action for each issue unless the business later approves a fully automated workflow.

### 15.7 Newsletter and community page content

The public/member experience should make the newsletter subscription purpose clear and distinguish it from joining the community. Admin should be able to manage the newsletter content and subscriber list independently from member account status. A person may be a community member without subscribing to the newsletter, and subscription changes must not delete or suspend their community account.

### 15.8 Additional data model additions

Consider adding these collections or equivalent structures to the data model:
- `audienceSegments` — saved filters/segment definitions and ownership.
- `campaigns` — one-off or scheduled communications, including audio-book reminders and announcements.
- `onboardingProgress` — completion state for onboarding steps such as profile completion and the confirmed Picture This step.

Extend `invitations`/`importBatches` to preserve event/source metadata and import conflict outcomes. Extend `communicationLogs` to reference the campaign/segment used for a send.

### 15.9 Additional admin navigation items

Add or incorporate these items without overcrowding the sidebar:

```text
COMMUNICATION / CAMPAIGNS
  - Audience Segments
  - Campaigns & Reminders
  - Audio-book Reminders (if confirmed as a distinct workflow)

ONBOARDING
  - Onboarding Progress (optional admin report)
```

Audience segments and campaigns may be tabs under Communication rather than separate top-level navigation groups.

### 15.10 Additional acceptance criteria

- A visitor clicking Join the Community sees the new-member signup and existing-member OTP login choices.
- A new member receives the configured welcome communication only through channels for which the required consent/provider setup exists.
- The onboarding checklist records completed steps and can be resumed.
- A second event CSV import can be deduplicated against the initial 5,000 contacts without losing newer member data or consent records.
- Admin can preview a selected audience before sending a newsletter or reminder.
- Unsubscribed or non-consented contacts are automatically excluded from marketing campaigns.
- Admin can manually create and send an audio-book reminder once the content, audience and channel requirements are confirmed.

---

## 16. Final Scope Check — Requirements Traceability

Use this checklist during implementation to verify that the original SRS and meeting discussion are represented in the product.

| Original requirement / meeting point | Covered in plan | Implementation area |
|---|---|---|
| One Humans First community platform | Yes | Product overview and route plan |
| OTP registration and login; no member passwords | Yes | Member authentication |
| OTP provider settings, expiry and rate limits | Yes | Settings and security |
| Basic registration details and consent checkboxes | Yes | Registration and user model |
| Configurable registration fields | Yes | Admin settings |
| Member profile and profile editing/suspension | Yes | Member profile and admin member management |
| One of 34 assigned book illustrations | Yes; mapping requires business rules | Illustration system |
| Manual illustration override | Yes | Illustration admin |
| Welcome email and WhatsApp | Yes; WhatsApp requires consent/provider setup | Onboarding and communication |
| Complete profile onboarding step | Yes | Onboarding checklist |
| Picture This onboarding step | Included; exact meaning needs confirmation | Onboarding checklist |
| Import approximately 5,000 tour registrants | Yes | CSV import/invitations |
| Import future event lists such as Paris | Yes | Event/source-aware imports |
| Deduplicate imported contacts | Yes | Import workflow |
| Searchable member list | Yes | Member directory |
| Feed of who joined and from where | Yes; subject to privacy controls | Community activity |
| World map of members | Yes; aggregate location display | Global map |
| Newsletter subscription | Yes | Member newsletter preferences |
| Monthly newsletter workflow | Yes | Newsletter management |
| Selected-member communications | Yes | Audience segments/campaigns |
| Audio-book reminders | Added as a configurable, manually initiated campaign; details need confirmation | Campaigns/reminders |
| Members submit questions to Vineet Nayar | Yes | Ask Vineet |
| Vineet answers selected questions | Yes; MVP answer entry by admin | Questions and answers |
| Admin receives and manages submitted questions | Yes | Admin question management |
| Idea Shots, Spark Series and The Human Edit | Yes | Content management |
| Glimpse-then-unlock content logic | Yes; exact unlock policy needs confirmation | Content access rules |
| Separate admin and member sign-in experiences | Yes | Authentication and route plan |
| Admin roles, permissions and audit trail | Yes | Administration/security |

A row marked “Yes; ... needs confirmation” means the system capability is included, but the business must supply the missing policy, mapping, content or provider details before that behavior is activated in production.
