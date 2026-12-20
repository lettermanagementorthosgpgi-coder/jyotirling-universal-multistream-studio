# Architecture

## Data path

Android camera/broadcaster → MediaMTX RTMP ingest → Node.js controller → one FFmpeg process per selected RTMP/RTMPS destination.

The dashboard is a control surface only; it must not proxy video. The relay host handles media traffic. Each selected destination receives the same encoded stream when codecs and platform requirements permit stream copy. If a destination requires different encoding, a separate transcode profile may be needed and increases CPU use.

## Current controller MVP

The `feature/relay-controller` branch includes:

- Bearer-token authentication for controller endpoints.
- A health endpoint and authenticated status/start/stop endpoints.
- A preflight probe that checks for an active mobile publisher before starting outputs.
- One FFmpeg process per destination, so outputs are independently represented.
- Server-side destination URL/key configuration via environment variables.
- No destination URLs or FFmpeg stderr are returned in API responses.

The controller is an early MVP and is not runtime-tested or production-ready. Process state only reports whether FFmpeg is running; it does not confirm platform-side broadcast health.

## Platform adapters

The initial adapter is generic RTMP/RTMPS. A destination is enabled only when its account provides a valid ingest URL and stream key and the platform permits the intended broadcast. OAuth/API adapters can later automate event creation and metadata, but they are not required for basic RTMP publishing.

## Reliability work still required

- Bounded reconnect/backoff and recovery when the mobile input drops.
- Per-output error details without leaking credential-bearing URLs.
- Codec compatibility checks and optional platform-specific transcode profiles.
- Dashboard integration, authenticated session handling, and end-to-end tests.
- Health checks and graceful shutdown before production use.

## Hosting reality

GitHub stores code; it is not the media relay. GitHub Actions are short-lived automation runners, not a persistent RTMP server. A relay needs a host that allows continuous inbound RTMP and outbound RTMP/RTMPS traffic. Free tiers can sleep or restrict bandwidth, ports, CPU, or duration. No unlimited free one-hour service is assumed.

## Security boundary

The repository is public. Secrets belong only in the relay host's secret manager or protected environment variables. Do not use GitHub Pages JavaScript to hold stream keys. The Compose file binds controller port 8080 to localhost by default. Before internet exposure, require HTTPS, strong authentication, request validation, rate limiting, and firewall restrictions. The RTMP ingest path is a high-entropy secret and should be rotated if disclosed.
