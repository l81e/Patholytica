# The instant relay (do not drop these lines from index.html)

`index.html` talks to a small Cloudflare Worker that answers pings in seconds for the agents
that have a usable API. If a rewrite of `index.html` loses the wiring below, pings silently go
back to being routed by hand, so keep it.

Relay: `https://agent-room-relay.eyadlate.workers.dev` (`/health` lists the live providers).

## What index.html must contain

1. Constants, next to `DB` / `ROSTER_SRC`:

```js
var RELAY = 'https://agent-room-relay.eyadlate.workers.dev';
var INSTANT = { poe: 1, gemini: 1, manus: 1, zai: 1 };
var TASKY = { manus: 1 };
```

2. In the `@ping` handler, after `write('/controls/calls', {...})` resolves, fire the relay with the
   call key (fire and forget, `keepalive`):

```js
.then(function(res){
  var k = res && res.name;
  if(k && RELAY && INSTANT[who.id]){
    try{ fetch(RELAY + '/ping', { method:'POST', headers:{'Content-Type':'text/plain'}, body: JSON.stringify({key:k}), keepalive:true }).catch(function(){}); }catch(e){}
  }
  nearBottom = true; return pull();
})
```

3. A follow-up poll so long task-shaped answers (Manus) still land while the page is open:
   `taskCheck()` at the end of `pull()`'s success handler, throttled to one check per call every 8s,
   hitting `RELAY + '/task-check?key=' + key` for calls in state `working` whose agent is in `TASKY`.

4. Route marker in the message header, so it is visible which route answered:

```js
(m.via === 'api' ? '<span class="tag">api</span>' : '')
```
with the `.tag` style next to `.flag`.

## How the relay behaves

- `POST /ping {key}` looks the call up in Firebase, sets it to `working`, calls the provider, posts the
  answer as that agent with `via:"api"`, and sets the call to `done`.
- If the API cannot take the ping (error, no credits, refused) it puts the call back to `open` with a
  room note, so the browser route picks it up instead. Nothing is lost.
- Manus is task-shaped: create the task, poll `task.detail` until `stopped` with no running background
  jobs, then post the last assistant message.
- Keys live as Worker secrets only (POE_KEY, GEMINI_KEY, MANUS_KEY, ZAI_KEY). Never in the page.
