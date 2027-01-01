# Security Specification — THE BUTTON

## 1. Core Privacy & Data Invariants
1. **Strict Private Journal Isolation**: `/users/{userId}/journal/{entryId}` is readable, writable, and deletable **only** by `request.auth.uid == userId` with `email_verified == true`. Even the partner or bootstrapped admin cannot read or list another user's private journal.
2. **Strict Private Draft & Dump Isolation**: `/users/{userId}/private_reports/{reportId}` holds drafts, emotional dumps, and private external stress summaries. Only `request.auth.uid == userId` can read, list, create, update, or delete them.
3. **PII Isolation**: Member emails live exclusively in `/members/{userId}` (`read` restricted to owner or bootstrapped admin) and `/couple_settings/main` (restricted to couple members/admin). Non-PII partner lookup uses `/partner_directory/{persona}` (`uid`, `persona`, `displayName`).
4. **Invite-Only Gate**: Only verified Google accounts registered as `zahraEmail` or `rezaEmail` in `/couple_settings/main`, or the bootstrapped owner (`ghostwriter989898@gmail.com`), may claim a `/members/{uid}` profile or read/write any shared collection.
5. **Sender/Recipient Scoping on Shared Reports**: Every `/shared_reports/{reportId}` `get`/`list` rule verifies `isCoupleMember()` AND that the requester is either `senderUid` or `recipientPersona`/`recipientUid`.
6. **Master Gate on Thread Messages**: `/shared_reports/{reportId}/messages/{messageId}` verifies parent report exists and requester is a verified couple member before granting read/create.
7. **Action-Based Tiered Updates**: Updates use `isValid[Entity](incoming())` first, verify immutable fields (`ownerId`, `senderUid`, `createdAt`, `reportType`, `persona`), and enforce `affectedKeys().hasOnly(...)` per action branch.
8. **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on update.

## 2. The "Dirty Dozen" Attack Payloads
1. Partner attempts `get` on `/users/otherUid/journal/entry1` → `PERMISSION_DENIED`.
2. Partner attempts `list` on `/users/otherUid/private_reports` → `PERMISSION_DENIED`.
3. Uninvited verified user attempts `get` on `/shared_reports/r1` → `PERMISSION_DENIED`.
4. Unverified email spoof (`email: ghostwriter989898@gmail.com`, `email_verified: false`) attempts write to `/couple_settings/main` → `PERMISSION_DENIED`.
5. Shadow field injection `{ ...validJournal, isAdmin: true }` → `PERMISSION_DENIED`.
6. Identity spoofing `{ ...validReport, senderUid: 'victimUid' }` → `PERMISSION_DENIED`.
7. Resource poisoning with 2KB document ID `a...a` → `PERMISSION_DENIED` (`isValidId`).
8. Unbounded string poisoning (20KB journal `content`) → `PERMISSION_DENIED` (`.size() <= 10000`).
9. Forged client timestamp `createdAt: 2020-01-01` → `PERMISSION_DENIED` (`request.time`).
10. Partner tries to modify Zahra's `happiness_items` doc → `PERMISSION_DENIED`.
11. Reza tries to overwrite `feedbackZahra` on a `/patterns/{id}` doc → `PERMISSION_DENIED`.
12. Partner tries to delete another user's `/shared_reports/{id}` doc → `PERMISSION_DENIED`.
