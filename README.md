# Exploud

A personal Android app that receives pings from CI and agents through **Appwrite Push**
(Appwrite's own MQTT push provider, no FCM) and opens them in an in-app web view.

- **Home:** quick links you add with **+**. Tap one to open it in the web view, long-press to edit or delete it.
- **Pings:** a notification tap opens its `url` in the web view (from a cold start or the background).
- **Inbox:** every ping is saved to a table, so nothing is lost when you swipe a notification away.
- **Settings:** shows background delivery health (exact alarms, battery exemption) and your user ID.

Android only. It runs in **background mode only**: `push.subscribe(cb, { background: true })` with the SDK's
scheduled wake-ups. There is no foreground service; the config plugin removes `PushService`.

## How it fits together

```
CI / agent ──POST + Bearer──▶ notify function ──createRow──▶ exploud.notifications (inbox)
                                     └──createPush(users:[you])──▶ Appwrite Push ──▶ users/<you> ──▶ Exploud
```

## Setup

1. Deploy the backend (`appwrite.config.json`: `exploud` database, `notifications` and `agents` tables, `notify` function):
   ```sh
   npx appwrite-cli login --endpoint https://sgp.cloud.appwrite.io/v1
   npx appwrite-cli push tables && npx appwrite-cli push functions
   ```
2. Set these variables on the `notify` function:

   | Variable | Value |
   |---|---|
   | `NOTIFY_TOKEN` | a long random secret (`openssl rand -hex 32`) for CI; agents pair instead |
   | `OWNER_USER_ID` | your user ID (shown in the app under Settings) |
   | `ALLOWED_HOSTS` | `arnabchatterjee20k.github.io,*.appwrite.network,github.com` |

3. Add an Android platform with package `com.arnab.exploud` to the project.
4. Build and install: `pnpm install && pnpm android` (needs a dev build because Push uses native modules).

## Sending a ping

There are two ways to authenticate, and both use `Authorization: Bearer …` on `POST /`:

- **Paired agents (recommended).** Each agent pairs once and gets its own token, which you approve on your phone and can revoke on its own. See below.
- **The shared `NOTIFY_TOKEN`**, for CI where you store it as a secret.

### Pairing an agent

Pairing works like signing in to a TV:

```sh
node bin/exploud.mjs pair --name "Claude Code on MacBook"
# Pair request sent to your phone as "Claude Code on MacBook".
# Code: K7QF3M  (approve in Exploud only if it shows this code)
```

1. Your phone gets a **Pair request** push.
2. Tap it, check that the code matches, and approve.
3. The command saves the agent's token to `~/.config/exploud/credentials.json` (mode 600).
4. From then on the agent pings with `node bin/exploud.mjs ping "Build failed" --body "…" --url https://…`, and never sees the token itself.

Its pings always show the name you approved. **Settings → Agents** lists every paired agent, when it last pinged, and a **Revoke** button.

The HTTP flow, for clients without the script:

| Call | Returns |
|---|---|
| `POST /pair {"name"}` (no auth) | `201 {deviceCode, userCode, expiresIn: 600, interval: 3}`. You get the push. At most 3 requests can be pending at once (`429`). |
| `POST /pair/poll {"deviceCode"}` | `202` while pending, `200 {token}` once after you approve, `404` if denied, revoked or already used, `410` if it expired. |

Only the SHA-256 hashes of the device code and the token are stored. Denying or revoking deletes the row.

### With the shared token

```sh
curl -fsS -X POST "$EXPLOUD_URL" \
  -H "Authorization: Bearer $EXPLOUD_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Drop ready","body":"3 new renders","url":"https://arnabchatterjee20k.github.io/openassets/","source":"generative-assets"}'
```

`title` is required. `body`, `url` (https, on `ALLOWED_HOSTS`) and `source` are optional.

### GitHub Actions step

```yaml
- name: Ping Exploud
  if: always()
  env:
    EXPLOUD_URL: ${{ secrets.EXPLOUD_URL }}
    EXPLOUD_TOKEN: ${{ secrets.EXPLOUD_TOKEN }}
  run: |
    STATUS="${{ job.status }}"
    URL="${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}"
    [ "$STATUS" = "success" ] && URL="https://arnabchatterjee20k.github.io/openassets/"
    jq -n --arg t "Run $STATUS" --arg b "${{ github.workflow }} on ${{ github.ref_name }}" \
          --arg u "$URL" --arg s "${{ github.event.repository.name }}" \
          '{title:$t, body:$b, url:$u, source:$s}' |
    curl -fsS -X POST "$EXPLOUD_URL" -H "Authorization: Bearer $EXPLOUD_TOKEN" \
         -H "Content-Type: application/json" --data-binary @-
```

## Delivery timing (background mode)

| Device state | Ping arrives |
|---|---|
| Awake, exact alarms allowed | within about 60 s |
| Awake, no exact alarms | inexact, can be deferred |
| Doze (screen off, idle) | about every 9 min |
| Force-stopped | when you open the app |

Missed messages are replayed when the device reconnects (newest 5, up to 7 days). The inbox keeps everything.
