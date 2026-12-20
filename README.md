# Jyotirling Universal Multistream Studio

A modular, mobile-first control panel and self-hostable relay for sending one live camera feed to multiple streaming destinations.

## Project status

**Scaffold / planning stage — not production-ready.** The repository currently contains architecture and safety guidance only. No streaming service has been deployed, and no platform account has been connected.

## Intended flow

1. An Android broadcaster sends one RTMP feed to the relay's private ingest endpoint.
2. MediaMTX receives and exposes the live input internally.
3. A relay controller starts/stops FFmpeg fan-out to selected destinations.
4. The mobile-friendly dashboard reports relay state and per-destination status.

GitHub hosts the source code and project documentation. **GitHub Pages / GitHub Actions are not used as a 24/7 video relay.** A continuously running relay needs a suitable server. A free hosting tier may sleep, impose bandwidth/runtime limits, or prohibit sustained streaming; a one-hour free session cannot be promised until a provider is tested.

## Planned destinations

- YouTube Live
- Facebook Page Live
- Instagram Live (only where the account has Live Producer / RTMP access)
- Rumble
- Future RTMP/RTMPS destinations through a generic custom-output adapter

Platform API integrations, OAuth flows, and automatic event creation are separate future work. Generic RTMP output is the initial integration path where each platform permits it.

## Security rules

- Never commit stream keys, OAuth tokens, passwords, or .env files.
- Keep destination credentials on the relay host in environment variables or a secret manager.
- The public dashboard must never display or return raw keys.
- Use HTTPS and authenticated control endpoints before exposing the controller to the internet.
- Rotate any stream key that has been exposed publicly.
- Do not put credentials in GitHub Actions logs, issue reports, screenshots, or this repository.

## Repository layout (planned)

- web/ — mobile-first dashboard
- relay/ — relay controller and container configuration
- config/platforms.example.json — safe destination metadata template
- docs/ — architecture, deployment, and platform setup notes

## Development roadmap

1. Establish a secure relay architecture and mobile dashboard.
2. Add MediaMTX ingest and a controller with authenticated start/stop/status endpoints.
3. Add FFmpeg fan-out with per-destination health reporting and restart handling.
4. Test YouTube and Facebook first, then verify Instagram and Rumble account-specific RTMP eligibility.
5. Evaluate low-cost/free relay hosting and measure real upload bandwidth before promising simultaneous 720p/1080p output.

## Local development

The application is not yet ready to deploy. Follow the documentation as it is added; do not enter real stream keys into example files.
