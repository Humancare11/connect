# Old direct call: a PIN link that expires mid-call blocks every reconnect

Status: known bug, documented only. Not fixed in Direct call v2 Phase 0 (the old direct call is frozen).
Code references are to uat `16eb28d5` (Dec 31, 2026).

## What happens

1. An admin creates a direct room. Every room made by the admin page is a PIN room (doctor PIN + patient PIN).
2. The doctor and the patient join and talk. The link's `expiresAt` passes while they are still talking.
3. Nothing happens yet: the relays (offer, answer, ICE, media state, chat) only check that the socket is in the
   room, not the expiry, so a call whose sockets never drop carries on.
4. The first time either person's socket has to join again (network switch, laptop sleep, page refresh, a server
   restart or deploy, the client's own "fresh socket" join retry, the Retry button's rejoin), the join is refused
   with `code: "expired"`. The server also writes `status: "expired"` to the room, so from that moment the other
   person is refused too on their next rejoin.
5. The page treats `expired` as final: it ends the call and shows "This meeting link has expired." with no retry.
6. Only an admin can bring the room back, with "Extend link", which sets `status` back to `active`. Then both
   people have to open the link again.

So the server already intends "a call already under way may finish after expiry", but that exception never
applies to PIN rooms, which are the only rooms the admin page creates.

## Evidence in the code

### The exception exists only for the old seat model

`backend/server.js`, `join-direct-room` handler, lines 2767-2779:

```js
if (roomDoc.status === "active" && roomDoc.expiresAt && roomDoc.expiresAt.getTime() <= Date.now()) {
  // A call already under way is allowed to finish even if the room ticks
  // past its expiry mid-consult — but only for a guest reconnecting into
  // a room that's still tracked as live (holds a reserved seat). ...
  const guestReconnecting = !!directRoomRoles.get(roomId)?.seats.has(guestId);
  if (!guestReconnecting) {
    roomDoc.status = "expired";
    await roomDoc.save().catch(() => { });
  }
}
```

`guestReconnecting` is read from `directRoomRoles` (the seat-by-guestId model of the older, PIN-less rooms).

### PIN rooms never have a seat there

`backend/server.js` lines 836-847: PIN rooms use a different live map, `directPinRoomSlots`, "instead of
directRoomRoles/its seat-by-guestId model above":

```js
// PIN-based rooms (roomDoc.doctorPinEncrypted set) use this instead of
// directRoomRoles/its seat-by-guestId model above — two fixed slots,
// "doctor" and "patient", ...
const directPinRoomSlots = new Map();
```

`handlePinRoomJoin` (lines 1346-1448) writes only `directPinRoomSlots` (`slots[role] = { guestId, socketId, ... }`,
line 1403) and never adds a seat to `directRoomRoles`. The direct `disconnect` handler only clears the PIN slot's
`socketId` (lines 3411-3416); the seat refresh that follows (lines 3418-3434) only runs when
`directRoomRoles.get(roomId)?.seats.has(guestId)`, which is never true for a PIN room.

So for a PIN room `guestReconnecting` is always `false`.

### The expiry check runs before the PIN room path

`backend/server.js` line 2800: the PIN branch (`return handlePinRoomJoin(...)`) comes after the expiry block
(2767-2779) and after the status check (2782-2797), which then refuses the join:

```js
socket.emit("direct-room-error", {
  code: roomDoc.status === "expired" ? "expired" : "closed",
  msg: roomDoc.status === "expired" ? "This meeting link has expired." : "This meeting has ended.",
});
```

This also covers a socket that was only briefly disconnected: the "already in the room" repair branch
(line 2807) is below the PIN branch, so it is never reached for PIN rooms either.

### The refusal is stored, so it spreads to the other person

Lines 2776-2777 save `status = "expired"` on the room. After that, `verify-direct-pin` (line 2577), the public
status endpoint (`getDirectVideoRoomStatus`, controller lines 302-311, via `effectiveStatus`) and
`join-direct-room` all refuse both people, including the one whose connection never dropped, as soon as they
rejoin or reload.

### Entering the PIN again does not help

`verify-direct-pin` (server.js lines 2577-2582) refuses any room past `expiresAt`, with no exception for a call
under way: "This meeting link has expired."

### The page gives up for good

- `frontend/src/utils/roomDenyRetry.js` lines 14-18: only `full` and `server_error` are retried; "invalid/not_found/
  expired/closed are final".
- `frontend/src/pages/DirectVideoCall.jsx` lines 4358-4366 (`handleJoinRefused`): a code that is not retryable goes
  to `handleRoomError`.
- `DirectVideoCall.jsx` lines 3277-3294 (`handleRoomError`): `stopSignaling()`, `cleanupCall()`, then the error
  screen with "This meeting link has expired." (`ROOM_ERROR_MESSAGES.expired`, line 232).
- Every rejoin path goes through `joinRoom` (lines 4164-4175): `socket.on("connect", joinRoom)` (line 4345), the
  join-confirm "fresh socket" retry (lines 4146-4152), the retry after `not_in_room`, and Retry with
  `VITE_RTC_RETRY_REJOIN=1` (line 5057).

### A Retry after expiry also loses TURN

`DirectVideoCall.jsx` lines 5080-5083: Retry fetches `/api/direct-video-room/:roomId/ice-servers` again.
`getDirectVideoRoomIceServers` (controller lines 381-388) answers 404 once the room is past `expiresAt`, and the
page falls back to STUN only (lines 489-510). A call that needs a relay cannot recover even before the rejoin is
refused.

### Only an admin can undo it

`extendDirectVideoRoomLink` (controller lines 774-803): moves `expiresAt` forward and
`if (room.status === "expired") room.status = "active";`.

## Who is affected

Any PIN room call that runs past its link's expiry and then has a reconnect. The default link lifetime is 24 hours
(`DEFAULT_EXPIRY_HOURS`, controller line 17; maximum 72), so this mostly hits links made well before the call, or
calls that run late. A deploy or server restart during such a call blocks both people at once, because both
clients rejoin.

## Not covered by any test today

The e2e suite checks opening an already expired link (`e2e/tests/direct-video-call-extra.spec.js` test i1) and the
admin Extend action (`direct-video-admin.spec.js`), but no test lets a PIN room expire during a call and then
reconnects.

## Possible fix (for later, not part of Direct call v2 Phase 0)

For a PIN room, treat a join as "a call already under way" when the join's session token matches the room's stored
`doctorSession` / `patientSession` and that slot is live in `directPinRoomSlots` (or the room has `firstJoinedAt`),
and do not save `status = "expired"` in that case. The ICE servers endpoint would need the same allowance. This
changes the old direct call, so it needs its own approval.
