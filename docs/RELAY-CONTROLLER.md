# Relay Controller MVP

This is an early server-side relay scaffold, not a production-ready public streaming service.

## Data path

Android broadcaster (one RTMP publish) -> MediaMTX (private ingest path) -> controller -> one FFmpeg process per configured destination.

The controller does not use platform OAuth. Each destination must supply a valid RTMP/RTMPS publish URL and stream key on the relay host. Platform-specific login/API integrations are separate future work.

## Local test setup

1. Install Docker Engine / Docker Desktop with Compose.
2. Copy `.env.example` to `.env`.
3. Generate a long random `CONTROL_TOKEN` and a separate URL-safe random `INGEST_PATH` (at least 24 characters). Do not reuse passwords.
4. Add destination entries to `OUTPUTS_JSON` in the private `.env` file, for example a JSON array of objects with `name` and `url`. The URL must be an RTMP/RTMPS publish URL. Never put real values in Git.
5. Start the stack with `docker compose up --build -d`.
6. Configure the mobile broadcaster to publish to `rtmp://YOUR_RELAY_HOST:1935/INGEST_PATH`.
7. Call the authenticated controller endpoints from a trusted machine or a future secured dashboard:
   - `GET /api/status`
   - `POST /api/start`
   - `POST /api/stop`
   Send `Authorization: Bearer CONTROL_TOKEN`.
8. Check the destination platform's own live dashboard. A process launch does not prove that the platform accepted the stream.

The controller API is bound to localhost by default in Compose. Do not expose port 8080 publicly without adding HTTPS, rate limiting, and a proper access-control layer. The RTMP ingest port is exposed for the mobile publisher; the ingest path acts as a bearer secret, so keep it private and rotate it if disclosed.

## Current MVP limits

- Stream-copy relay only; incoming video/audio codecs must be accepted by each destination's RTMP ingest.
- No automatic reconnection policy or per-platform transcoding yet.
- Output process status means only that FFmpeg is running; it does not confirm platform-side broadcast health.
- A stop request terminates relay outputs, not the platform's scheduled broadcast.
- No browser dashboard integration yet.
- A reachable, continuously running host with adequate outbound bandwidth is required. GitHub Pages and GitHub Actions are not suitable as a 24/7 RTMP relay. Free hosting is not guaranteed to sustain one-hour live sessions.

## Security

- Never commit `.env`, stream keys, OAuth tokens, or full publish URLs.
- Keep controller port private. The initial API uses a bearer token and is intended for a trusted private environment only.
- Do not share terminal logs that may contain credentials.
