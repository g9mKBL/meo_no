# Security Summary

**Reviewed Files**: 6 (`server.ts`, `game.js`, `vfx.js`, `cards.js`, `index.html`, `package.json`)
**Issues Resolved**: 11

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Hidden Card Wire & Visual Leak (`GODCAT`) | `server.ts`, `game.js` | `server.ts:218,313`, `game.js:4800-4820` | Opponent `GODCAT` cards were masked on the wire as `'__HIDDEN_GODCAT__'` and rendered with a glowing gold back in the steal-pick fan, letting opponents identify and snipe Godcat. | High | Fixed | Server now masks every opponent hand card identically as `'__HIDDEN__'`; client renders all face-down cards in `steal-pick-fan` with the uniform red card back. |
| Secret Card & Deck Position Leaks | `server.ts`, `game.js` | `server.ts:211,227,341`, `game.js:2995,7076` | `buildWireState` sent `implodingFaceUpPos` and `sandboxXRay`, `STEAL_PICK` broadcast the stolen card in `fxTrigger.cardKey`, and `victimAlerts` were sent to all players instead of just the victim. | High | Fixed | Stripped `implodingFaceUpPos` and forced `sandboxXRay: false` on wire states; filtered `victimAlerts` strictly by `viewerId`; changed `STEAL_PICK` `fxTrigger.cardKey` to `'STEAL_A_CARD'`. |
| Lobby Token Exposure | `server.ts`, `game.js` | `server.ts:198,1255,1401`, `game.js:1508` | `room.lobbyRoom` included every human player's `clientToken` (including the Host's) in broadcasts to all lobby clients. | High | Fixed | Added `sanitizeLobbyForViewer` so non-host clients only see `isSelf: true` for their own seat and `null` for other players' `clientToken`. |
| Offline Session Secret Bypass & Weak Tokens | `server.ts`, `game.js` | `server.ts:1062`, `game.js:243` | `JOIN_WS` only verified `sessionSecret` when the target client was actively connected, allowing takeover of briefly offline players or the Host with just a `token`. | High | Fixed | Enforced `sessionSecret` matching whenever a client record exists (connected or disconnected), required `token.length >= 12`, and upgraded token generation to `crypto.getRandomValues`. |
| Name-Based Seat Takeover | `server.ts`, `game.js` | `server.ts:482,1124`, `game.js:10918` | `findPlayerInState` and `handlePlayerRejoined` fell back to matching disconnected seats by display name, letting anyone take over an offline player's hand by entering their name. | High | Fixed | Removed name-based seat matching from `findPlayerInState`, `/api/room/:code/status`, `JOIN_WS`, and `handlePlayerRejoined`; seats now match strictly by `clientToken`. |
| Unvalidated `PLAY` `morphKey` Cheat | `game.js` | `game.js:7230` | `PLAY` accepted an arbitrary `data.morphKey` on any card without checking `data.cardKey === "GODCAT"`, allowing a cheater to morph common cards into `SUPER_SKIP`, `GODCAT`, or bombs. | High | Fixed | Added `ALLOWED_GODCAT_MORPH_KEYS` whitelist and rejected any command supplying `morphKey` unless `data.cardKey === "GODCAT"`, `comboCount === 1`, and the key is whitelisted. |
| Deck Card Injection via `ALTER_DONE` | `game.js` | `game.js:7434` | `ALTER_DONE` cleared `G.waitingAlter` and only checked array length, allowing forged card lists to inject `DEFUSE`/`GODCAT` or delete bombs from the deck. | High | Fixed | Added a 1-to-1 sorted multiset permutation check against `alt.cards` before clearing `G.waitingAlter` or pushing cards onto `hostDeck`. |
| Missing-Field Actor Spoofing | `server.ts`, `game.js` | `server.ts:1474`, `game.js:6583` | `RELAY` only checked actor IDs if provided; omitting fields like `playerId` or `victimId` bypassed ownership checks. | Medium | Fixed | Server and Host now both verify non-matching actor fields and force-stamp the verified `ownerId` onto every command's canonical actor field. |
| Stored/Reflected HTML Injection in UI Sinks | `server.ts`, `game.js` | `server.ts:182`, `game.js:235,3910,4587` | Player names, avatars, and `G.pendingNope` fields were interpolated into `innerHTML` without HTML escaping or character stripping. | Medium | Fixed | Added `sanitizePlayerName`/`sanitizeAvatar` on server & client inputs and wrapped rendered names, avatars, and `pendingNope` fields in `escapeChatHtml`. |
| Unbounded Array Index / `NaN` Coercion | `game.js` | `game.js:6801,6909,7001,7026,7067,7095` | Card/discard/search index commands could pass `NaN` or non-integer values into `Math.min(...)` and `splice`. | Low | Fixed | Parsed index arguments with `parseInt(..., 10)` and rejected `NaN` inputs before array indexing. |
| Unbounded `legalActions` Array on Bot API | `server.ts` | `server.ts:818` | `POST /api/bot-decision` checked for non-empty `legalActions` without an upper bound on array length. | Low | Fixed | Clamped `legalActions.length` to a maximum of 40 items on `/api/bot-decision`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server.ts` | `GEMINI_API_KEY` is read exclusively from `process.env` on the server and never sent to browsers. |
| Rate Limiting | `server.ts` | Sliding-window per-IP rate limits protect `/api/room/:code/status`, failed `JOIN_WS` attempts, and `/api/bot-decision`. |
| Security Headers | `server.ts` | Express sets `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` on `/api`, and a strict `Content-Security-Policy`. |
| Dependency Vulnerabilities | `package.json` | Verified with `bun audit`: 0 vulnerabilities across 211 checked packages. |

### Architectural Note (Remaining Trust Boundary)
| Area | Current Behavior | Impact | Recommendation |
|---|---|---|---|
| Host-Browser Game Engine | In multiplayer rooms, the current Host player's browser holds `hostDeck` and full `players[].hand` in memory (`hostSecrets`) to run turn/draw logic and failover. | Non-host clients cannot peek at cards, spoof commands, or steal seats, but a malicious **Host** inspecting their own browser DevTools could view their own room's deck state. | Migrate deck shuffling, card draws, and turn resolution into Node.js on `server.ts` if anti-cheat against a rogue Host is also required. |

---

## PoC Verification

### 1. `GODCAT` Hidden Card Back & Wire Leak
#### Summary
| Field | Value |
|---|---|
| Issue Type | Information Disclosure (Hidden Game State Leak) |
| Impact | High |
| Affected File | `server.ts:218`, `server.ts:313`, `game.js:4800` |
| Test Scenario | Opponent holds `GODCAT` in hand; thief plays a Pair and opens `steal-pick-fan`, inspecting both the WebSocket `STATE` JSON frame and the rendered card backs. |

#### How It Was Fixed
The server now masks all opponent cards uniformly as `'__HIDDEN__'`, and the client renders every card back in `steal-pick-fan` with the standard red card-back template and uniform secret-draw banner text.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Host syncs state containing an opponent's `hand: ["DEFUSE", "GODCAT"]` to `server.ts`. | Server enters `sanitizeGameStateForViewer` / `broadcastSanitizedStateToClients`. |
| 2 | `server.ts:218` and `server.ts:313` map non-viewer `p.hand` with `p.hand.map(() => '__HIDDEN__')`. | Both cards arrive on the client wire as `["__HIDDEN__", "__HIDDEN__"]`. |
| 3 | `game.js:4800-4816` renders `#steal-back-${idx}` with uniform red styling (`bg-gradient-to-b from-red-600 via-red-800 to-red-950`) and `game.js:5299` shows `"🎴 Đang rút lá bài bí mật về tay bạn..."`. | **Handled Safely** — zero visual or wire distinction for `GODCAT`. |

#### Conclusion
**Fix Verified** - Neither the WebSocket payload nor the face-down steal UI reveals whether a card is `GODCAT`.

---

### 2. Forged `PLAY` `morphKey` & `ALTER_DONE` Deck Injection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Broken Game-Rule Authorization / State Tampering |
| Impact | High |
| Affected File | `game.js:6558`, `game.js:7212`, `game.js:7416` |
| Test Scenario | Malicious client sends `{ cmd: "PLAY", playerId: 1, cardKey: "CAT_TACO", morphKey: "SUPER_SKIP", comboCount: 1 }` or `{ cmd: "ALTER_DONE", playerId: 1, newCards: ["GODCAT", "DEFUSE", "DEFUSE"] }`. |

#### How It Was Fixed
`PLAY` now rejects any command containing `morphKey` unless `cardKey === "GODCAT"`, `comboCount === 1`, and `morphKey` belongs to `ALLOWED_GODCAT_MORPH_KEYS`. `ALTER_DONE` validates that `newCards` is an exact sorted multiset permutation of `waitingAlter.cards` before clearing `G.waitingAlter`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Forged `PLAY` with `cardKey: "CAT_TACO", morphKey: "SUPER_SKIP"` passes `server.ts` ownership check and reaches `handleClientCommand` in `game.js:7213`. | Enters `morphKey` check. |
| 2 | `data.cardKey !== "GODCAT"` triggers early `return;` at `game.js:7215` before any card consumption or `startNopeCountdown`. | Forged `PLAY` dropped with zero state change. |
| 3 | Forged `ALTER_DONE` with `["GODCAT", "DEFUSE", "DEFUSE"]` enters `game.js:7417`; sorted comparison against `alt.cards.slice().sort()` mismatches at `game.js:7420` and returns without clearing `G.waitingAlter` or pushing to `hostDeck`. | **Handled Safely** — deck integrity preserved. |

#### Conclusion
**Fix Verified** - Forged `morphKey` and injected card lists in `ALTER_DONE` are rejected before modifying game state or `hostDeck`.

---

### 3. Offline `sessionSecret` Bypass & Name-Only Seat Takeover
#### Summary
| Field | Value |
|---|---|
| Issue Type | Improper Session Authentication / Account Takeover |
| Impact | High |
| Affected File | `server.ts:452`, `server.ts:1033`, `server.ts:1098`, `game.js:10902` |
| Test Scenario | Attacker sends `JOIN_WS` with a disconnected player's `name` (or known `token` with empty `sessionSecret`) to hijack their seat or trigger `PROMOTE_HOST`. |

#### How It Was Fixed
`JOIN_WS` now validates `sessionSecret` against `prevClient.sessionSecret` regardless of whether `prevClient.connected` is true or false, requires `token.length >= 12`, and removes all name-based seat matching from `findPlayerInState`, `JOIN_WS`, `/api/room/:code/status`, and `handlePlayerRejoined`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Attacker sends `JOIN_WS` using an offline victim's `token` and `sessionSecret: ""`. | Enters `JOIN_WS` check at `server.ts:1034`. |
| 2 | `prevClient && prevClient.sessionSecret && presentedSecret !== prevClient.sessionSecret` matches regardless of `prevClient.connected`, increments `joinFail` rate limit, and returns `JOIN_REJECTED`. | Token-only takeover blocked. |
| 3 | Attacker sends `JOIN_WS` with a new `token` and victim's exact `name` while match is active; `findPlayerInState(room.gameState, token)` at `server.ts:1098` matches strictly by `clientToken` and returns `null`, returning `JOIN_REJECTED`. | **Handled Safely** — name-only seat takeover blocked. |

#### Conclusion
**Fix Verified** - Neither disconnected seat tokens nor player display names can be used to hijack an active or paused player seat.

---

### 4. Player Name / Avatar HTML Injection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Stored/Relayed HTML Injection (XSS) |
| Impact | Medium |
| Affected File | `server.ts:182,1431`, `game.js:235,3897,4573` |
| Test Scenario | Malicious client submits `name: "<img src=x onerror=alert(1)>"` in `JOIN_WS`, `UPDATE_PROFILE`, or `CHAT`. |

#### How It Was Fixed
`server.ts` strips `<>"'&` and control characters from names and avatars on `JOIN_WS`, `CHAT`/`EMOJI`, `JOIN_LOBBY`, and `UPDATE_PROFILE`. `game.js` also sanitizes profile fields on entry and escapes all player names, avatars, and `G.pendingNope` strings with `escapeChatHtml` before `innerHTML` assignment.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload `"<img src=x onerror=alert(1)>"` enters `JOIN_WS` (`server.ts:973`) or `RELAY` (`server.ts:1456`). | Passed to `sanitizePlayerName`. |
| 2 | `sanitizePlayerName` strips `<>"'&` and control chars and truncates to 16 chars (`"img src=x onerro"`). | Dangerous HTML syntax removed on wire. |
| 3 | Even if rendered from local state, `game.js` escapes `G.pendingNope`, lobby slots, and boss result cards via `escapeChatHtml`. | **Handled Safely** — scripts cannot execute in the DOM. |

#### Conclusion
**Fix Verified** - HTML metacharacters are stripped at network boundaries and escaped before DOM insertion.
