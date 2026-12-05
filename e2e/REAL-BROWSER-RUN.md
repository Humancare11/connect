# Real-browser direct-call test (UAT)

Two separate Chromium processes (separate profiles), fake camera and microphone, real WebRTC / signaling / TURN.
Runs headed, so you can watch. About 17 minutes (it waits 35 s between scenarios on purpose, see below).

## 1. Set the links and PINs in PowerShell (nothing saved to history or files)

Typed answers to `Read-Host` are not stored in PowerShell's history, and the variables live only in this window.
Do all of it in ONE PowerShell window and run the test from that same window. Close the window afterwards.

Paste these lines one at a time (the PINs and links are typed at the prompts, not on the command line):

```powershell
function Read-Secret($p) { $s = Read-Host $p -AsSecureString; [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)) }
$env:DVC_URL_IN     = Read-Secret "Room link (.in)"
$env:DVC_URL_CO     = Read-Secret "Room link (.co)"
$env:DVC_DOCTOR_PIN = Read-Secret "Doctor PIN"
$env:DVC_PATIENT_PIN= Read-Secret "Patient PIN"
```

(The `function` line itself is saved in history, but it contains no secret.)
Check without showing values: `"DVC_URL_IN","DVC_URL_CO","DVC_DOCTOR_PIN","DVC_PATIENT_PIN" | % { "$_ set: " + [bool](Get-Item "env:$_" -EA SilentlyContinue) }`

## 2. Run

```powershell
cd "D:\Humancare connect\connect-realtest\e2e"
npx playwright test -c playwright.real.config.js
```

Clear the variables afterwards: `"DVC_URL_IN","DVC_URL_CO","DVC_DOCTOR_PIN","DVC_PATIENT_PIN" | % { Remove-Item "env:$_" }`

Use a FRESH test room that nobody else uses. The test needs the room to be empty at the start.

## 3. Results

`e2e\test-results\real\<run time>\`:
- `summary.md`: one row per scenario (PASS/FAIL, seconds, notes), also `summary.json`.
- per browser: `<scenario>-<who>.console.log` (only socket / room / signal / not_in_room / signaling-error / ice lines) and `.events.json` (the socket.io events seen on the wire: names and a few safe fields only).
- screenshots on failure only (PIN boxes masked).
PINs, tokens and full room ids are scrubbed from everything the test writes.

## Why it waits 35 s between scenarios
The server tells the room "participant left" 30 s after a guest's socket drops. A scenario that starts inside that
window receives the previous scenario's timer (scenario 7 tests exactly that on purpose).

## Backend log lines (server side)
The test cannot read server logs. On the server, for the test room (replace ROOM with its first 8 characters):
`pm2 logs <process> --lines 2000 --nostream | grep "\[direct-room\]" | grep ROOM`
