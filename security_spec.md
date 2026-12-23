# EcoTrack Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every document in `users`, `activities`, `carbon_budgets`, `recommendations`, `achievements`, and `reports` belongs to a single Firebase Auth UID and can only be read, queried, created, modified, or deleted by that owner.
2. **No Cross-Tenant List Scraping**: Every `allow list` rule enforces `resource.data.userId == request.auth.uid` (and `users` disallows `list` completely).
3. **Immutable Ownership & Creation Timestamps**: `userId` / `uid` and `createdAt` cannot be modified after creation.
4. **Verified Identity**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
5. **Bounded Inputs**: Every string field enforces `.size()`, every list enforces `.size() <= MAX` and validates element types, and every numeric field enforces reasonable physical bounds.
6. **Immutable Reports**: Report snapshots cannot be mutated after generation (`allow update: if false`).
7. **Shadow Field Prevention**: Every `create` uses `hasAll` + `hasOnly`, and every `update` uses `affectedKeys().hasOnly(...)` wrapped by the entity validation helper.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Create activity with another user's `userId` (Identity Spoofing).
2. Read another user's `/users/{otherUid}` document (PII Leak).
3. List `/activities` without filtering by `userId` (Query Trust Leak).
4. Create activity with an extra ghost field `isVerified: true` (Shadow Field Injection).
5. Update activity trying to change `userId` or `createdAt` (Immutability Breach).
6. Create activity with a 2,000-character `activityId` (ID Poisoning / DoW).
7. Create activity with negative `co2Emission` or `quantity` (Integrity Breach).
8. Update `users/{uid}` with `email_verified: false` (Unverified Write).
9. Update a `/reports/{reportId}` document after generation (Terminal State Breach).
10. Create recommendation with 50 items in `actionSteps` (Array Exhaustion).
11. Update `carbon_budgets/{budgetId}` with a string value for `dailyBudget` (Value Poisoning).
12. Read/write an undefined collection `/admin_logs/{logId}` (Default-Deny Verification).
