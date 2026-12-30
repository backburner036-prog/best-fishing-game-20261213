# AGENTS.md — Jala Senja

Built by AKAS — Aksara Labs (https://aksaralabs.xyz). MIT licensed.

## What this is
Sail a tanja-rigged perahu across an Indonesian archipelago, fish the Dusk Tide window when rare species rise, fight each fish in a reel-tension minigame, and fill a 36-species album.

## Working here
- Read README.md first; it is the source of truth for how to run this.
- Run/verify: `node serve.ts`, then open http://localhost:8080. Requires Node.js 22.18+ for the server; the game itself is static HTML/JS.
- Keep changes small and honest: no invented features, demos, or metrics.
- Never commit secrets: no API keys, tokens, passwords, or private keys.
  Configuration belongs in environment variables or a local, git-ignored
  `.env` (see `.env.example` where present).
- Update CHANGELOG.md (Unreleased) and FAQ.md when behaviour or setup changes.
- CI must be green before merging.
