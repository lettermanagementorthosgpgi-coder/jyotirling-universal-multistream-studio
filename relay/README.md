# Relay service

The initial relay controller MVP is now present on the `feature/relay-controller` branch.

Components:

- MediaMTX: RTMP ingest on port 1935.
- Node.js controller: bearer-token protected start, stop, status, and health endpoints.
- FFmpeg: one stream-copy process per configured RTMP/RTMPS destination.
- Docker Compose: starts MediaMTX and the controller together.

See [Relay Controller MVP](../docs/RELAY-CONTROLLER.md) for the private environment setup and API details.

Important: this is an early scaffold and has not yet been runtime-tested. Keep controller port 8080 private. Never commit `.env` or share stream keys. FFmpeg running does not prove a destination platform accepted the stream.
