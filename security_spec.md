# Security Specification & Payload-First TDD — UpCodes Blueprint Party

## 1. Data Invariants

1. **Host Authority Only**: Only the verified primary host (`ayaanahmedammar@gmail.com` with `email_verified == true`) or an explicitly registered `/admins/{uid}` co-host may create, update, advance, reset, or delete `/games/{gameId}`.
2. **Master Gate Relational Integrity**: Every `LobbyPlayer` and `RoundVote` requires an existing parent `/games/{gameId}` document with a matching `sessionVersion`.
3. **Strict Voting Window & Roster Membership**: A `RoundVote` may only be created or updated while parent `status == 'voting'`, `questionIndex == parent.currentQuestionIndex`, `request.time.toMillis() <= parent.roundEndsAt + 4000`, `nomineeName in parent.nominees`, and the voter exists in `/games/{gameId}/players/{voterId}`.
4. **Deterministic One-Vote-Per-Round**: Document ID must match `'v' + string(sessionVersion) + '_q' + string(questionIndex) + '_' + voterId`, mathematically blocking duplicate ballot stuffing by the same player.
5. **Immutable Identity & Server Timestamps**: `createdAt`, `hostUid`, `playerId`, `gameId`, and `voterId` cannot change on update; all write timestamps must equal `request.time`.
6. **Zero PII Exposure**: `GameSession`, `LobbyPlayer`, and `RoundVote` store zero emails/phones/addresses. `/admins/{uid}` (which stores co-host emails) is strictly private to the owner or primary host.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Unverified Admin Spoof**: Sign-in token with `email == 'ayaanahmedammar@gmail.com'` and `email_verified == false` attempts to start a round on `/games/upcodes-party-2026`.
2. **Guest State Hijack**: Non-admin user attempts to `update` `/games/upcodes-party-2026` to flip `status: 'results'` early.
3. **Shadow Field Injection on Game**: Admin attempts to write extra ghost key `isSuperSecret: true` on `/games/upcodes-party-2026`.
4. **Late Ballot After Timer**: Player attempts to create a `RoundVote` after `roundEndsAt + 4000ms` or while `status == 'results'`.
5. **Fake Nominee Injection**: Player submits `nomineeName: "Not On Roster"` that is not present in parent `game.nominees`.
6. **Ghost Voter Ballot**: Client submits a `RoundVote` with a `voterId` that does not exist in `/games/{gameId}/players/{voterId}`.
7. **Ballot Stuffing ID Mismatch**: Voter `p_alice` tries to write vote document ID `v1_q0_p_bob` with `voterId: 'p_alice'`.
8. **Cross-Question Vote Tampering**: During Question 1 (`currentQuestionIndex: 1`), voter tries to cast or modify a vote for Question 0 (`questionIndex: 0`).
9. **Resource Poisoning / Oversized String**: Guest attempts to register a `LobbyPlayer` with a 500-character `name` or 200-character `playerId`.
10. **Client-Forged Timestamp**: Client submits `votedAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`.
11. **Game Collection Scraping**: Guest attempts `list` on `/games` collection (blocked; only direct `get` by valid `gameId` is permitted).
12. **Self-Assigned Admin Escalation**: Non-admin user attempts `create` on `/admins/{theirUid}` to grant themselves host controls.
