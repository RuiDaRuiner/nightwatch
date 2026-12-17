# NIGHTWATCH — Asterion Technologies SOC Simulation

NIGHTWATCH is a PS1-inspired 3D living-office and defensive cybersecurity Security Operations Center (SOC) career simulation built with React, TypeScript, Tailwind CSS, Zustand, Web Audio, IndexedDB, and Three.js.

You work the overnight and transition watches on the 4th floor of **Asterion Technologies** as a real SOC team rotates around you, weather and daylight shift across the skyline, personal needs ebb and flow, and deterministic security alerts escalate into multi-stage defensive investigations.

## Floor Plan & Locations

The walkable 4th-floor office spans **7 interconnected rooms** connected via doorways with collision resolution and A* waypoint navigation:

1. **SOC Operations Floor** (`soc_floor`) — Workstations `#01` (Player), `#02` (Marcus / Priya), Lead Desk `#03` (Elena), lounge sofa, and shift briefing whiteboard.
2. **North Corridor** (`corridor`) — Panoramic observation glass overlooking the skyline & live weather, plus the Restroom door.
3. **Pantry & Break Area** (`pantry`) — Espresso brewer, herbal tea kettle, chilled water dispenser, cooler/fridge, and dining table.
4. **Server & Evidence Vault** (`server_room`) — Telemetry racks, immutable backup storage, and the Rack Diagnostics Terminal.
5. **Briefing Room & Lobby** (`meeting_room`) — Conference table, wall status screen, Lobby Security Desk, and main badge-reader entrance.
6. **Executive Security Suite** (`executive_suite`) — East Wing strategy console (`executive_terminal`), walnut bookcase, and standing floor lamp.
7. **Operations Archive & Quiet Lounge** (`archive_lounge`) — Steel archive cabinets, reading sofa, and the optional **Meridian-04** archive ledger (`archive_cabinet`).

## Controls

| Action | Keys / Input |
| :--- | :--- |
| Move | `W A S D` or `Arrow Keys` |
| Brisk Walk | Hold `Shift` |
| Interact / Talk / Sit / Stand | `E` or `Enter` |
| Dialogue Choices | `1`, `2`, `3` or click |
| Pause Menu | `Esc` or `P` |
| Mute / Unmute Audio | `M` |
| Field Manual / Archive | HUD buttons (`Manual`, `Archive`) |

## Key Systems & Features

- **Living Office Simulation**: Real-time 24-hour shift clock (`Night`, `Morning`, `Day`, `Evening`), dynamic skyline lighting, rain particle weather (`Clear`, `Light Rain`, `Heavy Rain`, `Thunderstorm`, `Harbor Fog`), and 6 human needs (`Energy`, `Hunger`, `Thirst`, `Restroom`, `Focus`, `Stress`, `Mood`).
- **4-Person SOC Team**: Marcus Vance, Elena Rostova, Devon Reyes, and Priya Nair follow staggered shift schedules, visit the pantry, check server racks, converse contextually, and unlock personal **Story Beats** as trust grows.
- **Full Defensive SOC Console**: 7 workstation tabs (`Overview`, `Alerts`, `Events`, `Incidents`, `Investigations`, `Assets`, `Reports`) covering evidence pinning, alert correlation, hypotheses, defensive containment & rollback, blast-radius preview, and Post-Incident Reviews (PIR).
- **Career Progression & Leadership**: 7 career ranks from *Junior SOC Analyst* to *Director of Cybersecurity*, team delegation & mentoring, multi-shift security projects, quarterly budget reserves, specialist tracks, SOC management policies, Endless Watch mode, and New Game+.
- **Night Atmosphere & Optional Mystery**: Ambient facility events (HVAC night purge, Harbor Fog mist, vault tape index, lobby patrols), layered procedural Web Audio (HVAC hum, exterior rain, wind gust wash, server-vault acoustics), and an optional toggleable **Meridian-04 Archive** thread.
- **Accessibility & Persistence**: High-contrast HUD mode, large readable UI text scale, ambient audio captions, reduced motion/flicker toggle, graphics scaling/pixelation/scanlines, IndexedDB save slots with automatic `v1 → v9` migration, and JSON export/import.

## Scripts & Verification

```bash
# Install dependencies
npm install

# Run development server on port 3000
npm run dev

# Run deterministic simulation & save migration test suite
npx tsx --test src/game/simulation.test.ts

# Type-check and lint
npm run lint

# Build production bundle
npm run build
```
