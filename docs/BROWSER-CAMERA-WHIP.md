# Browser camera publishing (WHIP) — MVP

This feature is an experimental browser publisher. It does not make GitHub Pages a streaming server.

## Intended data path

Android Chrome camera/microphone -> HTTPS dashboard -> WebRTC/WHIP -> MediaMTX on the PC -> existing FFmpeg output relay -> platform RTMP/RTMPS destinations.

The page is in `web/mobile-camera.html`; its publisher logic is in `web/mobile-camera.js`.

## Important prerequisites

- Camera and microphone capture requires a secure browser context (normally HTTPS).
- The WHIP endpoint must also be reachable over HTTPS from the dashboard origin. A plain HTTP endpoint from an HTTPS page is blocked as mixed content.
- MediaMTX WebRTC must be enabled. Its HTTP signaling listener and UDP media listener must be reachable from the phone.
- The server must advertise reachable ICE candidates. Same-LAN and remote-network connectivity must be tested separately.
- CORS must allow the dashboard origin and WHIP methods/headers.
- Do not publish an open WHIP endpoint to the public internet. Use a high-entropy private ingest path and a protected HTTPS deployment.
- Do not place platform stream keys or controller bearer tokens in browser code, Git, or dashboard fields.

## Current limitations

- This MVP waits for ICE gathering to complete and does not implement trickle ICE.
- It does not yet provide authentication headers, TURN configuration, reconnect logic, bitrate controls, portrait orientation enforcement, or reliable platform health checks.
- A successful WHIP response means the ingest handshake was accepted; it does not prove that YouTube, Facebook, Instagram, or Rumble is live.
- The page must not be treated as production-ready until HTTPS termination, CORS, ICE routing, authentication, and a sustained one-hour test are complete.

## Local PC testing note

The phone browser cannot normally use camera capture from an arbitrary plain-HTTP LAN page. Do not work around this by disabling browser security. First establish a trusted HTTPS origin and a secure WHIP endpoint. GitHub Pages can host static code, but it cannot host the persistent MediaMTX relay or provide its UDP media path.
