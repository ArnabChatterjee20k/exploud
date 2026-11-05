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

1. Deploy the backend (`appwrite.config.json`: `exploud` database, `notifications` table, `notify` function):
   ```sh
   npx appwrite-cli login --endpoint https://sgp.cloud.appwrite.io/v1
   npx appwrite-cli push tables && npx appwrite-cli push functions
   ```
2. Set these variables on the `notify` function:

   | Variable | Value |
   |---|---|
   | `NOTIFY_TOKEN` | a long random secret (`openssl rand -hex 32`) |
   | `OWNER_USER_ID` | your user ID (shown in the app under Settings) |
   | `ALLOWED_HOSTS` | `arnabchatterjee20k.github.io,*.appwrite.network,github.com` |

3. Add an Android platform with package `com.arnab.exploud` to the project.
4. Build and install: `pnpm install && pnpm android` (needs a dev build because Push uses native modules).

## Sending a ping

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
