# Translation soak tests (Phase C)

Invented sentences only. No real people, no real patient audio, no database. Run these only after 22:00 IST (they take 10 to 60 minutes).

| command (from `frontend/`) | what it runs | needs | time |
|---|---|---|---|
| `npm run test:soak:sim:quick` | two engines on a fake clock, 10 simulated minutes | Node only | ~2 s |
| `npm run test:soak:sim` | the same, 60 simulated minutes | Node only | ~10 s |
| `npm run test:soak:quick` | two real Chromium browsers, mock Azure, 10 minutes | Chromium (`npx playwright install chromium`) + `backend/node_modules` (socket.io) | ~12 min |
| `npm run test:soak:60` | the same, 60 minutes | as above | ~62 min |
| `node tests/soak/browserSoak.mjs --minutes 10 --azure` | real Azure speech: the microphones play Azure-voiced invented sentences | `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` in the terminal; costs Azure minutes | ~13 min |

Trouble in every run: a socket drop every ~5 min, 20 s offline, a token that runs out, a stuck voice item, a 30 s background tab.

Pass, for each side: every line the other side saved reached this side (live or backfilled), no line took over 10 s while both sides were
up, every line shown live was spoken or skipped on purpose (the stuck item), memory roughly flat (heap growth under 40 MB).

Options: `--minutes N`, `--headed` (watch it), `--flags-off` (the old behaviour, for comparison: expected to FAIL),
`--out <folder>` (default: a new folder in the system temp folder). Results: `soak-report.md` and `soak-report.json` in that folder.

The Azure key is read from the terminal's environment only. It is never printed, written to a file or put on a command line.
PowerShell: `$env:AZURE_SPEECH_KEY = Read-Host -MaskInput "key"; $env:AZURE_SPEECH_REGION = "centralindia"` (your region).
