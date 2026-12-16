# Backend implementation prompt: complete Leave Management

Audit and complete the existing backend Leave Management module used by the Angular frontend. Do not create parallel/duplicate routes if equivalent routes already exist. Follow the backend's current architecture, auth middleware, organization scoping, validation, response envelope, pagination, audit logging, and error conventions.

## Required response contract

All success responses must use `{ success: true, message?: string, data: ... }`. Lists must put records in `data` and pagination in `pagination: { page, limit, total, pages }`. Errors must use the project's standard error envelope with a useful `message`. Mongo/Mongoose documents may expose `_id`; preferably also expose `id` consistently.

Every query and mutation must be scoped to the authenticated user's `organizationId`. Never trust an organization or employee ID supplied by the client without verifying it belongs to that organization. Use transactions for operations that update a request, balances, attendance, or audit records together.

## Permissions and default role assignment

Seed/register these permissions and make them selectable in role management:

- `leave.view_own`, `leave.view_team`, `leave.view_all`
- `leave.apply`, `leave.withdraw`
- `leave.approve`, `leave.reject`
- `leave.cancel_approved`, `leave.cancel_past_override`
- `leave.type.view`, `leave.type.create`, `leave.type.update`
- `leave.policy.view`, `leave.policy.create`, `leave.policy.update`
- `leave.balance.view`, `leave.balance.adjust`
- `leave.settings.view`, `leave.settings.update`
- `leave.report.view`, `leave.report.export`
- `leave.setup`

Super Admin must authorize all permissions even if an older stored role lacks an `isSystem` flag. The organization Admin role should receive every leave permission above. The Employee role should receive `leave.view_own`, `leave.apply`, and `leave.withdraw`. Manager roles should additionally receive `leave.view_team`, `leave.approve`, and `leave.reject`. Update existing seeded roles as an idempotent migration, not only newly created roles. Login/current-user responses must populate `role.name`, `role.isSystem`, and `role.permissions: string[]` so the frontend can render authorized actions. `leave.setup` should be allowed to perform initial configuration, but after setup normal create/update permissions must work.

## Existing routes that must work

Implement or repair these exact contracts expected by the frontend:

- `POST /leave-management/setup`: idempotently create organization settings, sensible active leave types, a default policy with rules, and current-year balances for eligible employees. Never duplicate records on repeated calls.
- `GET /leave-types?active=true|false`, `POST /leave-types`, `PATCH /leave-types/:id`, `PATCH /leave-types/:id/status`.
- `GET /leave-policies`, `POST /leave-policies`, `PATCH /leave-policies/:id`, `PATCH /leave-policies/:id/default`.
- `GET /leave-settings`, `PATCH /leave-settings`.
- `POST /leaves`, `GET /leaves/my`, `GET /leaves/:id`, `PATCH /leaves/:id/withdraw`, `PATCH /leaves/:id/approve`, `PATCH /leaves/:id/reject`, `PATCH /leaves/:id/cancel`.
- `GET /leaves/pending-approvals`, `GET /leaves/team-calendar`, `GET /leaves/balances/my`.
- `GET /leave-balances`, `PATCH /leave-balances/:id/adjust`.
- `GET /leave-reports/summary`, `GET /leave-reports/requests`.

Support filters already sent by the client: `year`, `status`, `leaveTypeId`, `employeeId`, `departmentId`, `teamId`, `startDate`, `endDate`, `search`, `page`, and `limit`. Dates use `YYYY-MM-DD`. `active=true` must return only active leave types.

## Leave type validation

Persist and return: `name`, unique-per-organization uppercase `code`, `description`, `color`, `isPaid`, `allowHalfDay`, `requiresAttachment`, `minimumDaysPerRequest`, `maximumDaysPerRequest`, `noticePeriodDays`, `allowPastDateApplication`, `negativeBalanceAllowed`, and `isActive`. Validate positive half-day-compatible increments and `maximumDaysPerRequest >= minimumDaysPerRequest`. Do not hard-delete a type referenced by policies, balances, or requests; status changes must preserve history.

## Policy and balance behaviour

Persist policy fields `name`, `description`, `applicableEmploymentTypes`, `effectiveFrom`, `effectiveTo`, `isDefault`, `isActive`, and embedded `rules`. Each rule contains `leaveTypeId`, `annualEntitlement`, `openingBalance`, `monthlyAccrual`, `carryForwardAllowed`, `maximumCarryForward`, `negativeBalanceAllowed`, `excludeWeekends`, `excludeHolidays`, `noticePeriodDays`, `maximumConsecutiveDays`, and nullable `requiresAttachmentAfterDays`. Validate one rule per leave type and that all referenced types belong to the organization. Setting a default must atomically unset the prior default. Define deterministic policy selection by employee employment type and effective date.

Create/update current-year employee balance records when a policy is created, updated, made default, an employee becomes eligible, or setup runs. Make this idempotent and preserve `used`, `pending`, and audited adjustments. Balance fields returned to the client: `openingBalance`, `credited`, `used`, `pending`, `adjusted`, `expired`, and computed `available`. Adjustment requests require positive `days`, `adjustmentType: add|subtract`, and non-empty `reason`; record actor, timestamp, before/after values, and reason in an immutable audit record.

## Leave request rules and lifecycle

On application, derive the authenticated employee; never accept an employee ID on the employee endpoint. Validate active type, applicable active policy/rule, dates, half-day support, settings, notice period, min/max/consecutive days, overlaps, weekend/holiday exclusions, attachment requirements, employment eligibility, and available/negative balance rules. Calculate `totalDays` server-side. Atomically increase pending balance on submit.

Only the assigned reporting manager or users with organization-wide authorization may approve/reject. Prevent self-approval. Enforce transitions: `pending -> approved|rejected|withdrawn`; `approved -> cancelled` only when allowed and authorized. Approval atomically moves days from pending to used and creates/updates attendance integration. Rejection/withdrawal releases pending days. Cancellation restores used days and reverses attendance integration. Every transition must be idempotency-safe and audited.

## Missing admin request management

Add permissions `leave.create_for_employee` and `leave.update_request`. Seed them for Admin/Super Admin and expose them in the permissions API.

Add:

- `POST /leaves/admin` body `{ employeeId, leaveTypeId, fromDate, toDate, durationType, reason?, attachmentFileId?, attachmentUrl?, status?: 'pending'|'approved' }`.
- `PATCH /leaves/:id/admin` body containing editable request fields and a required `changeReason`.

Admin creation must run the same validations and balance logic as employee application. Admin editing must be limited to safe states or correctly reverse and reapply prior balance/attendance effects inside one transaction. Preserve a complete before/after audit trail. Never allow direct arbitrary status mutation through the edit endpoint; lifecycle actions remain separate.

## Settings

Persist and return all of: `leaveYearStartMonth`, `excludeWeekendsByDefault`, `excludeHolidaysByDefault`, `allowPastDateApplication`, `maximumPastApplicationDays`, `allowFutureLeave`, `maximumFutureApplicationDays`, `requireReason`, `minimumReasonLength`, `allowEmployeeWithdrawal`, `allowApprovedLeaveCancellation`, `blockAttendanceOnApprovedLeave`, `showTeamLeaveReason`, `attachmentAllowedTypes`, `maximumAttachmentSize`, and `timezone`. `GET /leave-settings` may return 404 only before setup. Validate month 1-12, non-negative day limits, a valid IANA timezone, safe MIME strings, and sensible attachment size bounds.

## Attachments and report export

If the project already has a secure upload/file service, expose an authenticated organization-scoped upload endpoint and return `{ fileId, url }`; validate MIME type and size from Leave Settings. Do not trust a client-provided public URL without ownership validation.

Implement `GET /leave-reports/export` with the same filters as request reports, authorized by `leave.report.export`, returning CSV or XLSX with employee, employee code, department, leave type, paid/unpaid, dates, calculated days, status, applied/reviewed timestamps, reviewer, and reasons. Escape spreadsheet-formula-leading values to prevent CSV injection.

## Dashboard/report authorization

`GET /leave-reports/summary` must return organization-wide data only for `leave.report.view`/`leave.view_all`. If the same endpoint supports employees, explicitly scope it to their own records. Otherwise add `GET /leaves/dashboard/my` for employee summary. Do not leak team or organization counts to ordinary employees.

## Tests and delivery

Add unit/integration tests for tenant isolation, each permission, default-role migration, setup idempotency, type/policy validation, overlapping leave, half days, weekends/holidays, insufficient balance, concurrent approval, every status transition, balance restoration, attendance integration, admin create/edit, filters/pagination, settings, export authorization, and attachment validation. Run the backend lint/typecheck/test suite and report migrations, route changes, and any frontend contract differences.
