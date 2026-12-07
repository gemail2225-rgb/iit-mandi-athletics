# Security Specification — IIT Mandi Athletics Firestore Rules

## 1. Data Invariants

1. **Public Read Scope**: Only documents with `published == true` in public content collections (`news`, `events`, `interIitEditions`, `records`, `teamMembers`, `galleryPhotos`) are publicly readable (both `get` and `list`). Unpublished drafts are strictly visible to authorized administrators only.
2. **Zero Public Write / Zero Self-Registration**: Unauthenticated users and non-admin authenticated users cannot create, update, or delete any document in any collection. There is no self-signup or athlete account elevation.
3. **Verified Admin Identity**: Administrative privileges require `request.auth != null && request.auth.token.email_verified == true` AND either the bootstrapped head-coordinator email (`gemail2225@gmail.com`) or an existing trusted document in `/admins/{request.auth.uid}`.
4. **PII Isolation**: `/admins/{adminUid}` stores coordinator emails and is never publicly readable (`get` restricted to `isOwner(adminUid) || isAdmin()`, `list` restricted to `isAdmin()`).
5. **Immutable Audit Fields & Server Timestamps**: `createdAt` must equal `request.time` on create and remain unchanged on update. `updatedAt` must equal `request.time` on create and update. `updatedBy` must equal `request.auth.uid`.
6. **Strict Schema & Bounds**: Every collection enforces exact allowed keys (`hasAll` + `hasOnly`), string `.size()` bounds, integer ranges, bounded list sizes (`<= 60` / `<= 50` / `<= 40` / `<= 15`), and `isValidId()` on single-document path IDs.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Collection | Malicious Payload / Context | Expected Outcome |
|---|--------------|-------------------|-----------------------------|------------------|
| 1 | Unauthenticated Publish | `/news/fake-1` | Unauthenticated `create` with valid fields | `PERMISSION_DENIED` |
| 2 | Unverified Admin Email Spoof | `/news/spoof-1` | Auth email `gemail2225@gmail.com` with `email_verified: false` | `PERMISSION_DENIED` |
| 3 | Non-Admin Authenticated Write | `/events/evt-1` | Signed-in verified non-admin `create` | `PERMISSION_DENIED` |
| 4 | Self-Privilege Escalation | `/admins/{attackerUid}` | Non-admin tries to create own `/admins/{uid}` doc | `PERMISSION_DENIED` |
| 5 | Shadow Field Injection | `/news/news-1` | Admin `create` with extra ghost key `isVerified: true` | `PERMISSION_DENIED` |
| 6 | Document ID Poisoning | `/records/../../bad$id` | Admin `create` with invalid chars or >128-char doc ID | `PERMISSION_DENIED` |
| 7 | String Resource Exhaustion | `/news/news-2` | Admin `create` with `title` > 160 chars or `content` > 8000 chars | `PERMISSION_DENIED` |
| 8 | Unbounded Array DoS | `/events/evt-2` | Admin `create` with `participants` array of 61+ items | `PERMISSION_DENIED` |
| 9 | Client Timestamp Forgery | `/records/rec-1` | Admin `create` with `createdAt` != `request.time` | `PERMISSION_DENIED` |
| 10 | Immutable Field Tampering | `/news/news-1` | Admin `update` modifying `createdAt` | `PERMISSION_DENIED` |
| 11 | Identity Attribution Spoof | `/teamMembers/tm-1` | Admin `create` setting `updatedBy` to another UID | `PERMISSION_DENIED` |
| 12 | Unpublished Draft Scraping & PII Leak | `/news` & `/admins` | Public `list` querying unpublished drafts or reading `/admins` | `PERMISSION_DENIED` |
