# Realtime Database rules

- `database.rules.current.json` is what is live on `agent-room-85e78-default-rtdb` right now
  (all paths open). It is kept here so a rollback is one publish.
- `database.rules.proposed.json` is the hardened version: writes need a Firebase ID token, a
  client may only post as itself (`you` or a `guest-` id), calls are created by the person and
  changed only by admin, and `/controls/access`, `/controls/chains` and `/meta` are admin-only.
- Publish order, so the room never goes dark: prove the logic on a scratch subtree first, and
  only replace the live rules once the page signs people in and sends its ID token.
