# Relay service

This directory will contain the server-side controller and deployment files.

Planned components:

- MediaMTX: private RTMP ingest and internal playback/read path.
- Controller: authenticated lifecycle and status API.
- FFmpeg: fan-out to selected RTMP/RTMPS destinations.

No runnable relay is included yet. The next implementation milestone is a minimal controller with input readiness checks, secret redaction, independent output status, and safe start/stop behavior. Do not deploy an unauthenticated control API or expose stream keys in browser code.
