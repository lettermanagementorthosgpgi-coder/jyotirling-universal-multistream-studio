# Jyotirling Universal Multistream Studio

A modular, mobile-first control panel and self-hostable relay for sending one live camera feed to multiple streaming destinations.

## Project status

**Relay Controller MVP scaffold added on a feature branch — not yet runtime-tested or production-ready.** The repository has a mobile dashboard scaffold, architecture notes, a Docker Compose relay stack, and an authenticated controller. No relay has been deployed and no platform account has been connected.

## Intended flow

1. An Android broadcaster sends one RTMP feed to the relay's private ingest path.
2. MediaMTX receives the live input.
3. The authenticated controller checks that the mobile publisher is active, then starts one FFmpeg output process per configured destination.
4. The dashboard will later report relay state and per-destination status.

GitHub hosts source code and documentation. **GitHub Pages / GitHub Actions are not a 24/7 video relay.** A continuously running relay needs a suitable server. Free hosting may sleep, impose bandwidth/runtime limits, or prohibit sustained streaming; a one-hour free session cannot be promised until a provider is tested.

## Intended destinations

- YouTube Live
- Facebook Page Live
- Instagram Live (only where the account has Live Producer / RTMP access)
- Rumble
- Future RTMP/RTMPS destinations through a generic output configuration

Platform OAuth, event creation, and metadata automation are separate future work. The current relay path uses RTMP/RTMPS publish URLs and keys stored only on the relay host.

## Security rules

- Never commit stream keys, OAuth tokens, passwords, or the real `.env` file.
- Keep destination credentials on the relay host in environment variables or a secret manager.
- The dashboard must never display or return raw keys.
- The controller API is bound to localhost in the initial Compose file. Do not expose it publicly without HTTPS and additional access controls.
- The RTMP ingest path is a secret URL component; keep it private and rotate it if disclosed.
- Do not put credentials in GitHub Actions logs, issue reports, screenshots, or this repository.

## Repository layout

- `web/` — mobile-first dashboard scaffold
- `relay/` — MediaMTX configuration and Node.js controller
- `docker-compose.yml` — local relay stack
- `.env.example` — safe environment template (no credentials)
- `config/platforms.example.json` — safe destination metadata template
- `docs/` — architecture and deployment notes

## Current MVP limitations

- FFmpeg stream-copy only; source codecs must be accepted by each destination.
- No automatic reconnect/backoff, transcoding profiles, or dashboard integration yet.
- FFmpeg process state is not proof that a platform accepted or is broadcasting the stream.
- No one-hour uptime or free-hosting claim until tested on a real host.

See [Relay Controller MVP](docs/RELAY-CONTROLLER.md) for setup and limitations.
