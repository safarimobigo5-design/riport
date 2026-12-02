# Security Specification & Payload-First TDD

## 1. Data Invariants

1. **Identity & Ownership**:
   - A `UserProfile` at `/users/{userId}` can only be read, created, or updated by `request.auth.uid == userId` (or read by an admin), with `uid == userId`, and never contains self-assigned privilege fields.
   - A `MonthlyReport` at `/reports/{reportId}` must always carry `userId == request.auth.uid` on creation; `userId` and `createdAt` are immutable on update.
2. **RBAC & Admin Isolation**:
   - Only verified bootstrapped admin (`alfewz91@gmail.com` with `email_verified == true`) or users with an existing document in `/admins/{uid}` are treated as reviewers/admins.
   - Non-admin users cannot create, modify, or delete `/admins/{userId}` records, and cannot modify `feedback`, `reviewedBy`, `reviewedAt`, or transition a report to `approved`.
3. **Terminal State Locking**:
   - Once a `MonthlyReport` reaches `status == 'approved'`, the report owner can no longer update or delete it. Only an admin can reopen it (`approved` -> `submitted`) or update reviewer feedback.
4. **Draft Privacy**:
   - Admins can list and review reports whose status is `submitted` or `approved`, never private unsubmitted `draft` reports of other users.
5. **Input Boundaries & No Shadow Fields**:
   - All string fields enforce explicit `.size()` upper bounds matching `firebase-blueprint.json` (`maxLength: 200`, `5000`, `255`, `128`, `30`, `20`).
   - All integer counts are bounded to `0..100000`; `reportMonth` is `1..13`; `reportYear` is `1900..2200`.
   - All document keys must match `hasAll(...) && hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.
   - All student roster arrays are capped at `200` entries and validated for structure.
   - All `createdAt` / `updatedAt` timestamps must match `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Identity Spoofing (Report)**: Authenticated staff A attempts to create `/reports/r1` with `userId: "staff_B_uid"`. -> `PERMISSION_DENIED`.
2. **Shadow Field Injection (Report)**: Staff A attempts to create `/reports/r2` with an extra field `isAdminApproved: true`. -> `PERMISSION_DENIED`.
3. **Self-Approved Status Shortcut**: Staff A attempts to create `/reports/r3` with `status: "approved"`. -> `PERMISSION_DENIED`.
4. **Feedback Tampering on Create**: Staff A attempts to create `/reports/r4` with non-empty `feedback: "Approved by self"`. -> `PERMISSION_DENIED`.
5. **Terminal State Bypass (Edit Approved)**: Staff A attempts to update `/reports/r5` (currently `status: "approved"`) to change `khatmCount` or `status: "submitted"`. -> `PERMISSION_DENIED`.
6. **Self-Approval on Update**: Staff A attempts to update `/reports/r6` (`status: "submitted"`) to set `status: "approved"` or modify `feedback`. -> `PERMISSION_DENIED`.
7. **Immutable Field Tampering**: Staff A attempts to update `/reports/r7` to change `userId` or `createdAt`. -> `PERMISSION_DENIED`.
8. **Fake Client Timestamp**: Staff A attempts to create `/reports/r8` with a forged past `createdAt` timestamp instead of `request.time`. -> `PERMISSION_DENIED`.
9. **Path ID Poisoning**: Attacker attempts to create `/reports/invalid$id*with#junk` or a 200-char document ID. -> `PERMISSION_DENIED`.
10. **PII Leak (Users)**: Staff A attempts to read `/users/staff_B_uid` containing `email`. -> `PERMISSION_DENIED`.
11. **Privilege Escalation (Admins)**: Non-admin Staff A attempts to write `/admins/staff_A_uid` to become a reviewer. -> `PERMISSION_DENIED`.
12. **Unfiltered List Scraping**: Non-admin Staff A attempts to list `/reports` without filtering `where("userId", "==", staff_A_uid)`. -> `PERMISSION_DENIED`.
