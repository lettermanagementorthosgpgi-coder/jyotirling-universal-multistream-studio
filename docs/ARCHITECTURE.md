# Architecture

## Data path

Android camera/broadcaster → authenticated private RTMP ingest → MediaMTX → FFmpeg fan-out → selected RTMP/RTMPS destinations.

The dashboard is a control surface only; it must not proxy video. The relay host handles media traffic. Each selected destination receives the same encoded stream when codecs and platform requirements permit stream copy. If a destination requires different encoding, a separate transcode profile may be needed and increases CPU use.

## Control plane

The planned controller exposes authenticated start, stop, and status operations on a private network or behind HTTPS. It reads destination URLs and keys from server-side environment variables / secret storage. It never sends secrets to the browser. A per-session state machine should distinguish: idle, waiting_for_input, starting, live, partial_failure, stopping, stopped, and error.

## Platform adapters

The initial adapter is generic RTMP/RTMPS. A destination is enabled only when its account provides a valid ingest URL and stream key and the platform permits the intended broadcast. OAuth/API adapters can later automate event creation and metadata, but they are not required for basic RTMP publishing.

## Reliability

- Check that the input publisher is present before starting FFmpeg.
- Report each output independently; one failed destination must not hide healthy outputs.
- Use bounded reconnect/backoff and an explicit stop operation.
- Avoid logging full URLs when they contain credentials.
- Measure actual upstream bandwidth. Approximate required upload is the sum of output bitrates if the relay sends one separate stream per destination; the phone-to-relay leg is only one stream.
- Add health checks and graceful shutdown before production use.

## Hosting reality

GitHub stores code; it is not the media relay. GitHub Actions are short-lived automation runners, not a persistent RTMP server. A relay needs a host that allows continuous inbound RTMP and outbound RTMP/RTMPS traffic. Free tiers can sleep or restrict bandwidth, ports, CPU, or duration. No unlimited free one-hour service is assumed.

## Security boundary

The repository is public. Secrets belong only in the relay host's secret manager or protected environment variables. Do not use GitHub Pages JavaScript to hold stream keys. Before internet exposure, require strong authentication, HTTPS, request validation, rate limiting, and firewall restrictions.
