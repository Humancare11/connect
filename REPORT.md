# Phases B, C and D: live translation and transcript (branch `currency-bcd`)

Written 21 Dec 2026 for Satish. Everything below is on `currency-bcd`, made from `currency` at `e53cd1f7`. Only `currency-bcd` was pushed. `currency`, `uat`, `main`, `translate` and `release/translation-dec18` were not touched.

## 1. Branch, tip and commits

- Branch: `currency-bcd`. Base: `e53cd1f7` (currency with Phase A).
- Tip: the commit that adds this REPORT.md (`git log -1 origin/currency-bcd`). The last code commit is `e0358bf7`.
- Each change is its own commit, so any one of them can be reverted with `git revert <id>`.

**Switches (B and D)**
- `a1b104a5`: server switches for every Phase B/D change, served to the browser in `GET /api/transcription/config` as `features`.

**Phase B (reliability)**
- `61af2e6a` W1: reliable captions. Each caption has an id, the other browser sends an ack, the sender resends, captions are held until the room re-join, and missed lines are backfilled.
- `ad89e2f8` W2: fresh tokens. The client always gets 9 or more minutes, refreshes 2 minutes early, and restarts with a fresh token after an auth error. This commit also contains the W3 "reconnect reuses the valid token" part.
- `1aa1638b` W3: hourly token budget. A 429 is retried with backoff and the person sees "Translation paused, retrying…".
- `1c2571e0` W4: the voice queue has a 10 s timeout per item, suspended audio is resumed, and voice off/on frees a stuck item.
- `c1441050` W5: wake lock during the call, and "Translation paused (app in background)".
- `6cc677bf` Watchdog: restarts a recognizer that stays silent while the mic has sound, and resyncs when the peer is speaking but no captions arrive.

**Phase D (accuracy)**
- `9551e35c`: sticky speaker language.
- `9cecb252`: medical phrase list sent to the recognizer.
- `fa5cb573`: drug/dose safety. A doubtful line is not spoken, it shows "⚠ check", and it is saved with a flag.
- `b6db3038`: Hinglish is not treated as English.
- `8b83b975`: measure.mjs reports language ID, WER, drug/dose accuracy and the ⚠ rate, with 32 new sentences (59 in all).

**Phase C (soak)**
- `e30df6e4`: simulated soak with two engines on a fake clock (10 and 60 minutes). Runs anywhere.
- `e0358bf7`: two-browser Playwright soak for your PC (mock Azure, or `--azure`).

## 2. What changed, in plain language

**W1: captions no longer get lost**
- Every finished caption has an id. The other browser answers "got it" (`caption-ack`).
- With no ack within 2 s, the caption is sent again, up to 5 tries over at most 8 s. A repeat is never shown or spoken twice, because the receiver drops ids it already has.
- When the socket drops, finished captions wait in a queue of up to 60. Language (`lang-changed`) and status (`tr-status`) also wait.
- Nothing is sent until the call page confirms the room re-join. Then the queue goes out in order, followed by my language and status.
- A refused `not_in_room` is no longer silently lost: the caption stays queued and goes out after the re-join.
- After a re-join, the browser asks the server for the other person's lines it missed, starting 30 s before the drop. The endpoint is `GET /api/appointments/:id/transcript/missed`. It is limited to participants and to the other speaker's lines, covers at most 10 minutes, never returns echo or unclear lines, and every call is audited as "backfill". It asks once more 10 s later.
- Missed lines appear in the transcript panel in the right place. They are text only and never spoken.

**W2: tokens no longer run out mid-call**
- The server now shares a minted token for 60 s, down from 4 minutes, so the client always gets about 9 or more minutes.
- The client refreshes 2 minutes before expiry and puts the new token on the open recognizer and synthesizer.
- If Azure closes the connection with an authentication error, the recognizer restarts at once with a fresh token. If the voice gets a 401, a new synthesizer is made.

**W3: limits no longer stop translation for good**
- A recognizer reconnect reuses a token that is still valid instead of fetching a new one each time.
- The fixed per-appointment cap is now a budget per person per rolling hour: 60 by default, which covers a 90-minute call on shaky 4G.
- A 429 (and a 5xx) is retried later. The client follows Retry-After, or backs off up to 2 minutes. The person sees "Translation paused, retrying…" and the real voice stays on.
- Every 429 is logged: `[speech-token] 429 code=hourly_budget … count=N budget=60/h retryAfterSec=…`.
- 403s (not a participant, ended, no consent) still stop for good. That is on purpose.

**W4: the voice no longer gets stuck**
- Each translated sentence has 10 s to finish, or its own length plus 3 s while it is actually playing. After that it is skipped and logged.
- Suspended audio output is resumed before each sentence and checked every 5 s.
- Turning the voice off and on frees an item that is stuck.

**W5: background and screen**
- While in a call, the browser holds a screen Wake Lock where it is supported (not on older iOS).
- When the app goes to the background, my side shows "Translation paused (app in background)". The other side gets `tr-status backgrounded` and hears my real voice.
- When I come back, everything restarts by itself: the pause clears, audio resumes, the wake lock is taken again, and my status is sent.
- My own queued voice items are cleared when I go to the background. New sentences from the other person are still spoken if the browser allows it, and the 10 s timeout covers a browser that does not.

**Watchdog (acts at most once a minute)**
- If my recognizer has said nothing for 30 s while my mic had sound for at least 10 s of that, the recognizer restarts.
- If no caption has come from the other person for 30 s while their audio was loud for at least 10 s of that, and their status is "ok", the browser logs it and resyncs: it resends my language and asks for theirs.
- Health counters: `wdRestart`, `wdResync`.

**D: sticky language**
- A speaker's language locks only after 2 confident sentences. One long sentence is no longer enough.
- Sentences under 4 words never change a locked language.
- Unlocking needs 2 qualifying bad sentences in a row (low, unclear or empty), or 2 "loud but no result" moments within 60 s.

**D: medical phrase list**
- About 40 drugs (generic names, Indian brands and Hindi spellings), units, doses and frequencies (OD/BD/TDS/QID, "twice a day", "after food", Hindi phrases) are sent to Azure as a phrase list.
- The list is in `frontend/src/features/translation/medicalPhrases.js`. Adding a drug is one line.

**D: drug/dose safety**
- A sentence counts as being about medicine when it names a drug, gives a number with a unit, or says how often.
- Such a sentence is not spoken in either of these cases:
  - it was heard with confidence under 0.8, or
  - its translation has a different drug, a different number (the number 1 is ignored), a different unit or a different frequency.
- Instead it is shown with **⚠ check**, saved with `flags.doseCheck`, and the doctor's transcript view shows "⚠ check: drug, dose or how often may be wrong in the translation (not spoken in the call)".
- The speaker's side checks every translation and marks the caption. The listener also checks the translation it would hear. If the check itself errors, the line is treated as doubtful.

**D: Hinglish**
- Hindi in Latin letters, or a mixed sentence ("main achha hoon", "mujhe bukhar hai"), that the English model heard:
  - counts as Hindi when deciding which language to lock;
  - while locked on English, 2 qualifying Hinglish sentences in a row relock to Hindi;
  - if it has 3 or more words, it is shown with ⚠ check, not spoken, and saved with `flags.hinglish`, which the doctor's view shows.
- Detection uses a list of clearly-Hindi words: at least 2 of them, making up at least 30% of the sentence. Words that are also English (the, to, main, pet…) are left out.

**D: measure.mjs**
- Per arm it now also reports:
  - drug/dose right %: what was heard and the listener's translation both match what was said; pass mark ≥ 95%;
  - how often ⚠ fired;
  - "wrong dose spoken" (wrong and not caught), which must be 0;
  - Hinglish clips treated as Hindi %.
- These come alongside the existing language-ID ≥ 95% and WER ≤ 15% marks.
- The phrase-list arm uses the app's own list plus `phrases.json` (219 phrases).
- There are 32 new invented sentences: Hindi H06–H10, English E06–E09 and F04–F07, Hinglish M06–M13, drug/dose N06–N16.

**C: soak tests**
- The simulated soak runs two complete engines with a fake call server and a fake HTTP server. A 60-minute call takes about 6 s.
- The browser soak runs two real Chromium browsers, each with its own fake mic WAV, a socket.io relay and a small in-memory API.
- Both use the same script (an invented sentence every 6 s), the same trouble and the same pass marks.

## 3. Every new env flag (backend `.env`)

All new switches are **on by default**. Only `off`, `false`, `0` or `no` turns one off. The server sends them to the browser in `/api/transcription/config`. A browser that gets no `features` (an older server) treats every switch as off.

| flag | default | what it does |
|---|---|---|
| `TRANSCRIPT_RELIABLE_CAPTIONS` | on | caption ids, acks, resend, hold until the room re-join |
| `TRANSCRIPT_BACKFILL` | on | after a re-join, fetch the other person's missed lines (text only) |
| `TRANSCRIPT_TOKEN_EARLY_REFRESH` | on | refresh 2 min early, apply to the open recognizer/synth, restart on auth error |
| `TRANSCRIPT_TOKEN_RETRY` | on | 429/5xx retried with backoff, "Translation paused, retrying…", reconnects reuse the valid token |
| `TRANSCRIPT_VOICE_TIMEOUT` | on | 10 s per voice item, resume suspended audio, voice off/on frees a stuck item |
| `TRANSCRIPT_WAKE_LOCK` | on | screen wake lock during the call |
| `TRANSCRIPT_BACKGROUND_PAUSE` | on | "Translation paused (app in background)"; the other side hears the real voice |
| `TRANSCRIPT_WATCHDOG` | on | restart a silent recognizer; resync when the peer speaks with no captions |
| `TRANSCRIPT_STICKY_LANGUAGE` | on | lock after 2 confident sentences; short sentences keep the lock; unlock on 2 in a row |
| `TRANSCRIPT_PHRASE_LIST` | on | medical phrase list sent to Azure |
| `TRANSCRIPT_DOSE_SAFETY` | on | doubtful drug/dose line not spoken, ⚠ check, flagged in the transcript |
| `TRANSCRIPT_MUTE_FLUSH` | on | MUTE: the last words are handed over and 1.5 s of digital silence ends the sentence; never audio captured after the press |
| `TRANSCRIPT_TTS_KEEPWARM` | on | the translated voice connection is re-opened as soon as it closes (nothing is synthesized) |
| `TRANSCRIPT_HINGLISH` | on | Hindi in Latin letters counts as Hindi; shown with ⚠ check, not spoken |
| `TRANSCRIPT_STEADY_REAL_VOICE` (added 22 Dec) | on | the real voice comes back less often: not for my own recognizer reconnecting, only after 3 s of trouble (at once for audio blocked or the other person in the background), and after a failed voice item only until the next translated voice starts (5 s at most). Unmutes are counted by reason in `[tr-health]` (`rvUnmute`, `rvSec`, `rvGrace`, `rvLast`, `rvEcho` … `rvPSilent`) |
| `TRANSCRIPT_DESKTOP_BACKGROUND` (added 22 Dec night) | on | on a desktop, a hidden tab keeps translating and keeps the real voice muted while the microphone still sends audio; it pauses ("backgrounded") only when audio chunks stop for 2 s. Timers are also run off the audio chunks so a hidden tab's heartbeat, ack and keep-warm are not held back. Phones and unknown devices keep the old behaviour. Counted as `tabHid`, `bgPause` |
| `TRANSCRIPT_TARGET_CHECK` (added 22 Dec night) | on | a final missing a language the listener asked for: the recognizer session is swapped for one with the right languages (at most 2 per minute) and that sentence is translated again from the kept audio (8 s limit), then sent as a replacement caption with the dose check re-run. Requested and received languages are always logged (codes only). Counted as `trMiss`, `trSwap`, `trRetrOk`, `trRetrFail` |
| `TRANSCRIPT_PEER_GONE_STOP` (added 22 Dec night) | on | the recognizer and the voice connection are stopped when the other person has been gone 2 minutes (or never joined), and restarted when they come back; the gap is saved as `peer_absent`. Counted as `goneStop`, `goneSec` |
| `TRANSCRIPT_EXPECTED_LANGUAGE` (added 23 Dec) | on | terms mode: once a person picks a language to hear, their recognizer listens for that one language (fixed): hi-IN, English as en-IN for an Indian profile. Nothing picked: detection among English and the languages picked in this call only (never Spanish unless picked). `[tr-health]` `expLang` |
| `TRANSCRIPT_SECOND_OPINION` (added 23 Dec) | on | an unsure, Hinglish or not-understood sentence is recognized once more from its own audio in the other language of the call; the clearly better result is kept (3 s extra at most, order kept); 2 confident sentences in a row in the other language switch the main language. `soTry`, `soWon`, `soLate`, `langSw` |
| `TRANSCRIPT_WRONG_LANGUAGE_CHECK` (added 23 Dec) | on | a sentence heard as the listener's own language but unsure, or one the second opinion disagrees on, is shown with check and never spoken (both sides). `soDis`, `chkLang`, `nsWrongLang` |
| `TRANSCRIPT_LINE_MATCH` (added 23 Dec) | on | a sentence translated again is saved with the new translation (the line waits 9 s at most), so subtitle, voice and transcript match. `lmSaved`, `lmLate` |
| `TRANSCRIPT_QUIET_SPEECH` (added 23 Dec evening) | on | smooth automatic gain with a limiter on the recognizer's copy of my microphone only (never the call audio); silence, noise and the other side's echo are not raised; the "speaking" level follows the room's noise; hint "Please speak closer to the mic". `micSpDb`, `micNzDb`, `agcDb`, `agcMaxPct`, `micHint` |
| `TRANSCRIPT_VOICE_CLARITY` (added 23 Dec evening) | on | the translated voice: slightly slower (-8%), short pauses, doses / numbers / units read in full in English and Hindi, a short silence at the end, no click at the start or end |
| `TRANSCRIPT_VOICE_EN` / `TRANSCRIPT_VOICE_HI` (added 23 Dec evening) | not set = today's voice | the voice per language: EN `en-US-AvaNeural` (default), `en-IN-NeerjaNeural`, `en-IN-PrabhatNeural`; HI `hi-IN-AnanyaNeural` (default), `hi-IN-SwaraNeural`, `hi-IN-MadhurNeural`. Anything else is ignored |
| `SPEECH_TOKEN_CACHE_SECONDS` | 60 (range 0–240) | how long the server shares one minted token; 240 = the old behaviour |
| `SPEECH_TOKEN_BUDGET_PER_HOUR` | 60 (range 0–1000) | tokens per person per appointment per rolling hour; 0 = the old fixed cap (`SPEECH_TOKEN_MAX_PER_APPOINTMENT`, 40) |
| `TRANSCRIPT_HEALTH_LOG` (Phase A) | off | `[tr-health]` and `[tr-call-report]` lines; unchanged |

Switching one off needs only a backend restart (for example `pm2 restart`), not a rebuild or redeploy. Browsers pick up the change at the next call (page load).

## 4. Test results (here) and what could not be checked

All numbers are from this cloud environment, on `currency-bcd` before the REPORT commit (code tip `e0358bf7`).

| check | result |
|---|---|
| `lint:baseline` (e2e) | 710 problems, baseline 710: **no new problems** |
| frontend call unit tests (the `test:calls` list, now including the new files) | **632/632 pass** |
| backend call unit tests (`test:calls` list + transcriptSegments) | 386 tests: **233 pass, 0 fail**, 153 cancelled |
| same backend set on `currency e53cd1f7` | 375 tests: 223 pass, 0 fail, 152 cancelled |
| admin frontend tests (25 files) | **224/224 pass** |
| vite build (flag off), vite build (`VITE_TRANSCRIPTION_ENABLED=true`), SSR build | **all pass** |
| simulated soak 60 min, every switch on | **PASS on both sides** (details below) |
| simulated soak 60 min, every switch off (old behaviour) | FAIL as expected: 13 and 4 lines lost; patient voice stuck (81 of 296 played) |
| langIdMeasureLib tests | 13/13 |
| `measure.mjs --plan` | 59 clips, 388 runs, about 59 min, 219 phrases |

The cancelled backend tests are the database-backed suites: the MongoDB download is blocked here. The only extra cancelled tests compared with the base are my 2 new speech-token tests (hourly budget, and budget=0 keeps the old cap), which need the database.

**Simulated soak, 60 simulated minutes** (`npm run test:soak:sim`, 6 s of computer time). The script had 600 lines (594 said; 6 fell during the background pauses). Trouble: 11 socket drops, 2 offline periods of 20 s, 2 token expiries, 2 stuck voice items, 2 background tabs of 30 s.

| listening side | saved by the other | delivered | missing | delay while up | voice expected / played / skipped on purpose | heap growth | resent / backfilled |
|---|---|---|---|---|---|---|---|
| doctor | 294 | 294 | 0 | 80 ms max | 288 / 288 / 0 | 0.9 MB | 12 / 6 |
| patient | 300 | 300 | 0 | 80 ms max | 296 / 294 / 2 (the 2 stuck items) | 0.9 MB | 8 / 4 |

The doctor fetched 9 tokens in the hour and the patient 8, well inside the budget of 60.

**Not run or not verified here, and why**
- **Real Azure**: no network access to Azure and no key here. That leaves unverified: whether Azure honours the phrase list with continuous language ID, the real ⚠ rate, WER and language-ID numbers, whether Azure Connection events fire, and real token-expiry behaviour.
- **Browsers**: Chromium cannot be downloaded here (the playwright download was refused). Not run: the two-browser soak (`test:soak:quick` / `test:soak:60`), `transcription.e2e`, the two-browser call tests and the Playwright suite. I did check that the soak harness loads through Vite with every import resolving (HTTP 200), and that its API and socket.io relay answer correctly, including the `not_in_room` refusal before the join.
- **Database**: MongoDB cannot be downloaded here, so the DB-backed backend tests did not run. Their route logic is covered by injected unit tests (`translationReliability` 8/8).
- **Real phones**: Wake Lock on iOS, background behaviour on Android/iOS, and the audio-resume path on Safari are not verified.

## 5. Decisions I made, and risks

**Decisions (the safer choice for a medical call)**
1. Every fix is on by default, and each can be switched off. A browser talking to an older server keeps the old behaviour.
2. Backfill is a new endpoint. It returns only the other speaker's lines from the last 10 minutes, to participants only, while the booking is in a transcribable state. Every call is audited (action `backfill`; if the audit row cannot be written, the endpoint answers 503). Backfilled lines are never spoken.
3. Backfill looks back 30 s before the drop, to cover clock differences. Duplicates are dropped by caption id (the saved line's clientId is `cap-<caption id>`).
4. A doubtful drug/dose line is **not spoken** and shows ⚠. Missing a sentence can be fixed by asking again; a wrong dose spoken aloud cannot. "Doubtful" means confidence under 0.8, or a different drug, number, unit or frequency in the translation. If the check errors, the line is treated as doubtful.
5. The number 1 is ignored in the comparison, because "a tablet" and "एक गोली" say it either way.
6. A Devanagari drug spelling that is not in the list makes the drug look different, so ⚠ fires. This is the safe side, and it is easy to extend in `medicalPhrases.js`.
7. A Hinglish sentence of 3+ words heard by the English model is shown with ⚠ and not spoken, because its translation is unreliable.
8. One confident sentence no longer locks a language (sticky mode needs 2).
9. The watchdog cannot see the other person's health line in the browser, so "peer speaking" is measured from the loudness of their audio.
10. Going to the background clears my own queued voice. Lines from the other person keep being spoken if the browser allows it.
11. 403 token refusals stay permanent; only 429 and 5xx are retried. The token is shared for 60 s on the server, with a budget of 60 per hour, and Retry-After is sent with every 429.
12. A number written in digits is now read as complete in the dose comparison, so "Dolo 650 one tablet" is 650 and 1, not 651. This was a bug in the shared normaliser.
13. The soak script uses only neutral sentences, with no drugs and no Hinglish, so every line is expected to be spoken.

**Risks**
- **Clock**: backfill compares the server's time a line was said with my own clock from just before the drop. The 30 s lookback covers ordinary skew; a phone clock that is minutes off could miss lines in the backfill (live lines are unaffected).
- **⚠ fires too often**: real Hindi translations may write drug names or numbers in ways the list does not know, so ⚠ may fire more than wanted. measure.mjs reports the rate; tune with the list.
- **Hinglish detection**: an English sentence full of Indian words could be taken as Hinglish. It needs 2 clearly-Hindi words making up 30% of the sentence, and is tested on 6 Hinglish and 7 other sentences, so the chance is low but not zero.
- **Not caught**: a number misheard with high confidence (500 heard as 50, and translated as 50) is not caught by the translation check. measure.mjs reports these as "wrong dose spoken".
- **Untested environments**: Wake Lock is not on older iOS, Azure's real connection events are untested, and the phrase list with language ID is unverified.
- **Backfill load**: one extra request after every re-join, plus one 10 s later, limited to 12 per minute per person.

## 6. Exact steps for you

**A. Deploy `currency-bcd` to the test server**

Do this after tonight's Phase A test on `currency`. Use your usual folder, build mode and pm2 app name.

```bash
cd <repo folder on the test server>
git fetch origin
git checkout currency-bcd
git pull --ff-only origin currency-bcd
git log -1 --oneline                      # should be the REPORT commit on currency-bcd
cd backend && npm ci
cd ../frontend && npm ci && npm run build:uat      # or the build command you use for currency today
pm2 restart <backend app> && pm2 restart <frontend app if any>
```

**B. Env lines (backend `.env`)**

Nothing new is required, because every switch defaults to on. To make the settings visible and easy to switch off, add:

```
TRANSCRIPTION_ENABLED=true
TRANSCRIPT_HEALTH_LOG=true
TRANSCRIPT_RELIABLE_CAPTIONS=on
TRANSCRIPT_BACKFILL=on
TRANSCRIPT_TOKEN_EARLY_REFRESH=on
TRANSCRIPT_TOKEN_RETRY=on
TRANSCRIPT_VOICE_TIMEOUT=on
TRANSCRIPT_WAKE_LOCK=on
TRANSCRIPT_BACKGROUND_PAUSE=on
TRANSCRIPT_WATCHDOG=on
TRANSCRIPT_STICKY_LANGUAGE=on
TRANSCRIPT_PHRASE_LIST=on
TRANSCRIPT_DOSE_SAFETY=on
TRANSCRIPT_HINGLISH=on
TRANSCRIPT_STEADY_REAL_VOICE=on
TRANSCRIPT_DESKTOP_BACKGROUND=on
TRANSCRIPT_TARGET_CHECK=on
TRANSCRIPT_PEER_GONE_STOP=on
TRANSCRIPT_EXPECTED_LANGUAGE=on
TRANSCRIPT_SECOND_OPINION=on
TRANSCRIPT_WRONG_LANGUAGE_CHECK=on
TRANSCRIPT_LINE_MATCH=on
TRANSCRIPT_QUIET_SPEECH=on
TRANSCRIPT_VOICE_CLARITY=on
# TRANSCRIPT_VOICE_EN=en-IN-NeerjaNeural   (optional, after listening to the samples)
# TRANSCRIPT_VOICE_HI=hi-IN-SwaraNeural    (optional)
SPEECH_TOKEN_CACHE_SECONDS=60
SPEECH_TOKEN_BUDGET_PER_HOUR=60
```

To switch one off, change it to `off` and run `pm2 restart <backend app>`.

**C. A 30-minute real call (PC on Wi-Fi ↔ phone on 4G, invented sentences only)**

1. Minutes 0–2:
   - Start the call.
   - Doctor (PC) reads English; patient (phone) reads Hindi.
   - Expect subtitles and voice both ways.
2. Minutes 2–5:
   - The patient says 3 Hindi sentences and then "theek hai" a few times.
   - Expect the language to stay Hindi.
3. Minutes 5–8:
   - The doctor says "Take paracetamol 500 mg twice a day after food".
   - Expect it to be spoken on the phone, unless the translation changes a number, in which case it shows ⚠ check and is not spoken.
   - The patient says "mujhe kal raat se bukhar hai".
   - Expect ⚠ check on the PC, not spoken, and later the patient side locks to Hindi.
4. Minute 10: turn on airplane mode on the phone for 20 s, then turn it off.
   - Expect "Reconnecting".
   - Within a few seconds after the re-join, lines said by the doctor during the gap appear in the phone's transcript panel (text only).
   - Lines the patient said during the gap reach the PC once, never twice.
5. Minute 14: put the phone app in the background for 30 s.
   - The PC shows that the other side is paused, and you hear the patient's real voice.
   - When you return, the phone shows the pause clear by itself.
6. Minute 18: lock the phone screen for 20 s and unlock it. Same recovery as step 5.
7. Minute 20: turn the voice off and on on the phone in the middle of a sentence. The next sentence is spoken.
8. Minutes 22–30: talk normally.
   - Expect no "Translation paused, retrying…".
   - Expect the screen not to dim on the phone while in the call (Android Chrome; older iOS has no Wake Lock).
9. After the call:
   - Open the transcript as the doctor. Each line appears once.
   - ⚠ lines carry the mark.
   - The count of lines matches what was said.

**D. Night commands for Claude Code on your PC (after 22:00 IST only)**

```bash
cd <connect clone>
git fetch origin && git checkout currency-bcd && git pull --ff-only
cd frontend && npm ci && npx playwright install chromium
npm run test:soak:sim                      # 60 simulated minutes, ~10 s
npm run test:soak:quick                    # two browsers, 10 min (~12 min)
npm run test:soak:60                       # two browsers, 60 min (~62 min)
cd ../backend && npm ci
cd ../e2e && npm ci
npm run test:calls                         # run 1
npm run test:calls                         # run 2
```

The soak runs also need `backend/node_modules` (the socket.io server). Results are written to `soak-report.md` and `soak-report.json` in a new temp folder, and the path is printed at the end.

Optional, real Azure (costs Azure minutes). Set the key only in that terminal:

```powershell
$env:AZURE_SPEECH_KEY = Read-Host -MaskInput "key"; $env:AZURE_SPEECH_REGION = "<region>"
node tests/soak/browserSoak.mjs --minutes 10 --azure
node tools/langid/measure.mjs --out ..\..\langid-results
```

**E. Reading the logs (test server)**

```bash
pm2 logs <backend app> --lines 20000 --nostream | grep "\[tr-health\]" | tail -50
pm2 logs <backend app> --lines 20000 --nostream | grep "\[tr-call-report\]"
pm2 logs <backend app> --err --lines 20000 --nostream | grep "\[speech-token\] 429"
```

In `[tr-health]` (one line per person per minute):
- `capResent` (captions sent again) and `capAcked`.
- `capGaveUp` should be 0.
- `capDup` (duplicates dropped) and `capBack` (lines backfilled after a re-join).
- `vTimeout` (voice items skipped after 10 s) should be rare.
- `wdRestart` / `wdResync` (watchdog) should be rare.
- `tokFail` / `tokSt` / `tokCode` for tokens.

In `[tr-call-report]`: `acks` and `tok429budget`. A `[speech-token] 429 code=hourly_budget` line means someone hit the hourly budget; it shows the count and Retry-After.

Browser console lines (your own devices, `[tr-diag]`, codes only, no text): `dose check: …`, `hinglish: Hindi heard as English`, `watchdog: …`, `language locked` / `language unlocked`, `socket: room re-join confirmed`.

## 7. What is left

**Phase E (Meet-like UX)**
- "Languages I understand": a person can mark several languages, and anything spoken in one of them is not translated or voiced for them.
- Duck the real voice (lower it, not mute it) under the translated voice, with a per-person setting.
- An optional "I speak" picker for people who want to set their language by hand, while automatic stays the default.
- On ⚠ check, a one-tap "please repeat" or "confirmed" for the doctor.
- Subtitle polish: speaker colours, size, two lines.

**Phase F (production)**
- Run the Azure measurement and record the numbers against the pass marks: WER ≤ 15%, language ID ≥ 95%, drug/dose ≥ 95%, and 0 wrong doses spoken.
- Run the browser soak (60 min) and two real 30-minute calls on phones.
- Run the DB-backed backend tests and `test:calls` twice on your PC.
- Merge `currency-bcd` into `currency` after your review. Moving anything to uat or main is only on your word.
- Reconcile the coming uat merge: `index.html`, `App.jsx`, `CookieBanner.jsx`, and the tracker guard that uat's `gtm.test.mjs` parses.
- Azure quota, region and cost alerts.
- Tune the token budget from the `[tr-health]` and 429 logs.
- Retention rules for the backfill audit rows.
- An iOS Safari test matrix.
- A rollback plan, which can use the switches above.

## 8. Added 22 Dec night (from the 12-minute call on 39634f90)

Base `df1b6326`. Commits, one per item:
- `f6678876` item 1, hidden desktop tab (`TRANSCRIPT_DESKTOP_BACKGROUND`).
- `069e09cb` item 2, missing listener language (`TRANSCRIPT_TARGET_CHECK`).
- `2da5f345` item 3, measurements only, no switch, no behaviour change.
- `b3921e18` item 4, other person gone 2 minutes (`TRANSCRIPT_PEER_GONE_STOP`).

**New `[tr-health]` fields** (numbers only, no text, names or tokens)
- Tab: `tabHid` (times hidden), `bgPause` (real pauses because audio stopped).
- Languages: `trMiss`, `trSwap`, `trRetrOk`, `trRetrFail`.
- Not spoken, by reason: `nsFinal` (finals received for my language), `nsUnclear`, `nsDose`, `nsHinglish`, `nsNoTr`, `nsEcho`, `nsVoiceOff`, `nsOther` (voice failed, dropped or timed out).
- Time per stage in ms, median and worst: `stEndMed/Max` (speech end to final), `stRelMed/Max` (final to received, half the ack round trip, first sends only), `stWaitMed/Max` (waiting behind earlier sentences), `stSynMed/Max` (received to first voice, without the wait). `vC2VMed/Max` stays as the whole caption-to-voice time.
- Confidence: `cfEn`, `cfHi`, `cfEs`, `cfOther` (median %) with counts `cnEn`, `cnHi`, `cnEs`, `cnOther`.
- Gone: `goneStop`, `goneSec`.
- The largest line is about 2.7 KB, inside the 3 KB server limit.

**Decisions (safer option each time)**
1. A device we cannot identify counts as a phone, so it keeps today's behaviour.
2. On desktop, a hidden tab pauses only after the microphone sends nothing for 2 s; the real voice then returns after the 3 s grace.
3. Timers are driven by audio only when the switch is on.
4. Missing languages are always logged; the session swap is limited to 2 per minute.
5. A sentence translated again is dropped if it takes more than 8 s. The saved transcript line keeps the translations it had.
6. The dose check is run again on the new translation; a doubtful line is still not spoken.
7. A replacement caption is not counted twice in `nsFinal`.
8. The send-to-receive time uses only captions acknowledged on the first send.
9. "Gone" includes "never joined", and is measured by the call page's media connection. Back within 2 minutes changes nothing.
10. The `peer_absent` gap needs the new backend; an older server rejects it. Deploy frontend and backend together.
11. No confidence or dose threshold was changed.

**What makes the voice late (from the code)**
- The voice starts only after a final: the end of the sentence, then 600 ms of silence, then Azure's final. Continuous language detection can add to this.
- `TRANSCRIPT_VOICE_STREAM` is off by default, so playback waits for the whole synthesis; longer sentences wait longer.
- The voice queue plays one sentence at a time, in full. Translated speech is often longer than the original, so a backlog builds; above 3 waiting, the oldest is dropped.
- Waking a suspended audio output can take up to 1.5 s; decoding runs on the whole clip.
- In 39634f90 every hidden-tab event cleared the voice queue and paused translation, which likely explains many of the 17 not spoken.
- Hidden tabs slow timers. The new `st*` fields show which stage takes the time.

**Not verified here**
- Real Azure: whether adding a language to a running recognizer on universal v2 works, how accurate result offsets are, and one-shot translation with a token.
- Real hidden-tab timer throttling in Chrome, Edge, Firefox and Safari, and phones.
- DB-backed backend tests (MongoDB download blocked here).

## 9. Added 23 Dec (language detection, from the real call on 88dc57d8)

The call: no unmutes, no stalls, 13/13 delivered each way, but only 16 of 26 spoken. The English doctor was detected as Hindi 7 of 15 times
(median confidence 39); the Hindi patient as English 9 and Spanish 1 of 15 times.

Base `88dc57d8`. Commits:
- `2e19ee74` item 1, expected language (`TRANSCRIPT_EXPECTED_LANGUAGE`).
- `3a7258f7` item 2, second opinion (`TRANSCRIPT_SECOND_OPINION`).
- `f4b09a82` item 3, never read out the wrong language (`TRANSCRIPT_WRONG_LANGUAGE_CHECK`).
- `24625d43` item 4, saved line matches (`TRANSCRIPT_LINE_MATCH`).
- `23cf60fe` simulated soak in terms mode (`simSoak.mjs --terms`).

**New `[tr-health]` fields:** `expLang` (none/en/hi/es/other), `soTry`, `soWon`, `soLate`, `soDis`, `langSw`, `chkLang`, `nsWrongLang`,
`lmSaved`, `lmLate`.

**Decisions (safer option each time)**
1. The expected language applies in terms mode only (notice mode already uses the picked speaking language).
2. While listening for the expected language, low confidence or not-understood speech never falls back to detection; only the second
   opinion can change the language. With `TRANSCRIPT_SECOND_OPINION` off, the language never switches (Hinglish is still shown with check).
3. Nothing picked: detection among English and the languages picked in this call; with only English known, Hindi is added (detection
   needs two); with Hindi switched off, English alone.
4. The "other language" for a second opinion is only a language of this call: mine, the other person's, ones picked earlier, English.
   Never a detected one (a wrong detection must not add Spanish).
5. A second opinion wins only when it is confident (normal tier), carries every requested translation, and is 0.15 surer than the first.
   For Hinglish and for no result at all, confident is enough. New constants, no threshold changed.
6. A sentence waits at most 3 s; a sentence said meanwhile waits its turn, so the order never changes. At most 12 second opinions a
   minute. Leaving saves a waiting sentence as first heard.
7. Only sentences that count for the language lock (4+ words or 1.5 s) count towards the 2-in-a-row switch; a confident sentence in the
   main language resets the run.
8. Short unclear fragments (under 0.4 s, the noise gate) get no second opinion.
9. Same language as the listener + low confidence = check, also on the listener's side (protects against a speaker without the switch).
   A real Hindi sentence from the doctor at normal confidence is still spoken.
10. The saved line is held back (never edited on the server) until the new translation comes; no translation = saved as it was.
11. Saved lines keep `languageSource: "auto"`: the language was assumed from the listening choice, not declared.
12. A caption field `cw: "lang"` says why a line has check; an older server drops it (the listener then counts it as a dose check).
13. Keep dose checks; no confidence or dose threshold changed.

**Not verified here**
- Real Azure: whether one-shot recognition (`recognizeOnceAsync`) on 2 to 6 s of audio answers within 3 s, with a token; its confidence
  compared with the continuous recognizer's; offsets for clips after a session restart.
- Real speech: how often an English model gives low/unclear for Hindi (the trigger), and how often the Hindi model is confident on it.
- Real calls, phones, browsers; the DB-backed tests (MongoDB download blocked here).

## 10. Added 23 Dec evening: finishing for one final real call

Base `bb0ff61f`. Commits:
- `e5a8603e` item 1, quiet speech (`TRANSCRIPT_QUIET_SPEECH`). Server health line limit 4 KB.
- `7aeb5eae` item 2, clearer voice and the voice per language (`TRANSCRIPT_VOICE_CLARITY`, `TRANSCRIPT_VOICE_EN`, `TRANSCRIPT_VOICE_HI`).
- `47c4c6e5` item 3, `measure.mjs --call` (the second-opinion decision is now one shared module, `secondOpinion.js`).
- `8fde8120` item 4, one shared private-page list (the uat tracker fix brought in).
- `8c9a381f` item 5, go-live review fixes.

**The measure command (Windows PowerShell, from the repository's `frontend` folder)**
```
$env:AZURE_SPEECH_REGION = "<the region of your Speech resource>"
node tools/langid/measure.mjs --call --plan
node tools/langid/measure.mjs --call --out ..\..\langid-results --max-cost 5
```
It prints the estimated cost first (about $2.88 USD at $2.50 per audio hour and $15 per 1M voice characters, about 70 minutes), asks for the
key with the typing hidden (or uses `$env:AZURE_SPEECH_KEY` if set in that terminal), and stops if the cost would pass `--max-cost`.
Results: `call-summary.md`, `call-results.csv` and `voice-samples\*.wav` in `langid-results` (outside the repository). Exit code 1 means a
wrong dose would have been spoken. `--only H01,N16` and `--variants normal,quiet` make a short run.

**Decisions (safer option each time)**
1. The gain never touches the call audio; it is raised only while I clearly speak above the room's noise, never while the other side's
   voice or ours plays (possible echo), +18 dB at most, with a soft limiter at 0.99.
2. The "speaking" level now follows the room (0.03 to 0.2, on the raised audio); with the switch off it is the fixed 0.1 as before.
3. The default voices stay today's voices; the new ones only take effect when set on the server after listening to the samples.
4. Only the spoken copy is rewritten for the voice (subtitles, transcript and the dose check keep the text as it came); a test checks
   that no number is ever changed, added or lost.
5. Sign-in and payment pages (/login, /doctor-login, /adminauth, /pay, /payment) are now private for Tag Manager and the Text widget too,
   as in uat; the server's visitor list gains /profile, /services-prices and /white-label. One list, kept equal by a backend test.
6. The measure tool uses the app's own gain and decision code, waits 3 s at most for a second opinion like the app, and treats a sentence
   the app would not speak as not spoken.

**Go-live review**

Checked and fine here: logs carry codes and numbers only (no caption text, names or tokens; new lines included); everything the call
started is stopped at the end (timers, held sentences are saved, held transcript lines are sent, Azure sessions, voice, wake lock, audio);
reconnects keep the chosen language; the limits (12 second opinions a minute, 2 session swaps a minute, the token budget) are bounded;
every list kept in memory is bounded.

Fixed (`8c9a381f`): an error in the engine's handling of one sentence was thrown into the Speech SDK's own event and skipped the restart at
the pause; a sentence that failed to be delivered could hold back the ones behind it; an error after a re-translation could leave its
saved line on hold.

Not fixed, by severity:
- High: the new paths are not yet tried on real Azure (one-shot second opinion within 3 s, its confidence against the running
  recognizer's, the gain on real microphones with echo cancellation, the clearer voice SSML, the en-IN / hi-IN voices in your region).
  The measure command and the final call answer these.
- High: on currency / currency-bcd, Tag Manager loads on public pages before cookie consent; uat already waits for consent. Bring uat
  into currency before going live (the shared list stays the one list).
- High: frontend and backend must be deployed together: the `peer_absent` gap, the `cw` caption field, the `voices` config and the 4 KB
  health line need the new server (an old server refuses the gap and a health line over 3 KB; the rest is ignored).
- Medium: the 153 database-backed backend tests and the browser tests (two-browser calls, tracker pages) were not run here.
- Medium: /doctor-register still loads Tag Manager although it collects a doctor's personal details; your decision.
- Medium: a line that was shown with check for its language is saved without a flag saying so (the transcript schema has no such flag).
- Medium: second opinions cost up to 12 extra short Azure requests a minute per person while speech is unsure.
- Low: the new hint text is English only, like the other notices; Hinglish is found by a word list.

**What is ready**: items 1 to 5 in code, each behind its switch, with tests; the measure command. **What is NOT ready**: the High items
above, which need your Azure run, one real call and the uat merge.

## 11. Added 23 Dec night: fixes from the first real Azure measure run (H01, N16)

Base `2ef10d67`. Each problem was first reproduced by a failing unit test, then fixed.

| commit | what changed |
|---|---|
| `61f104fd` | **Dose check no longer fails silently** (part of `TRANSCRIPT_DOSE_SAFETY`; a safety fix, no separate switch). Azure's Hindi unit spellings (मिलीग्राम्स, मिलिग्राम्स, मीलीग्राम, एमजी, "एम जी", मिग्रा, "मि.ग्रा.", ग्राम्स, एमसीजी, माइक्रोग्राम(्स), मिलीलीटर्स, मिलिलीटर, एमएल, "एम एल", mgs, mls) are units; Devanagari is compared without nukta and with chandrabindu as anusvara; "मिली" is ml only straight after a number. "रोज़ / रोजाना / प्रतिदिन N बार" = N times a day. Fail-safe: relevant when the source OR the translation is a dose line; a drug in the translation that the source does not contain is `drug_not_in_source`. Near spellings of a known drug (सेटेराज़ीन, सेटेराइन, cetrizine...) are never corrected anywhere; ok only when the translation names exactly that drug, otherwise `drug_unsure` (check, not spoken); two drugs equally near = `drug_unsure`. |
| `25de95b1` | **Hinglish never wins the second opinion** (part of `TRANSCRIPT_SECOND_OPINION`). An English second reading that is Hindi in Latin letters gives the outcome "hinglish": never won, never "disagrees", never counted toward English. The Hindi first reading stands with its own confidence (low spoken as today, unclear not spoken, never raised). No result + Hinglish: Hindi is tried once more on the same audio within the same 3 s (at least 0.5 s left). The Hinglish mark (3+ words = check) is one shared function used by the app and the tool. `[tr-health]`: `soHing`, `soRetryHi`. |
| `14162e24` | **Measure tool**: CSV columns for the listener's translation, confidence, first and second reading with confidence, outcome, check reasons and all readings (JSON); dose split into heard / translated right, wrong, not recognised; WRONG DOSE SPOKEN only when a spoken sentence says a different drug, number, unit or how often; "needs a human look" count and list; Devanagari term alternatives; `say` and `ref` for the Hinglish clips; word error without nukta and with number words as digits; `--rescore`, `--resume`, `--set quick`; CSV written after every clip; delay p50/p90 per stage and every run over 2500 ms with its stage. |
| `ff8bd032` | the call test list runs the new tests |

**Commands on your Windows PC (PowerShell, from `frontend`)**
```
$env:AZURE_SPEECH_REGION = "<your region>"
node tools/langid/measure.mjs --call --set quick --out ..\..\langid-quick --max-cost 0.6
node tools/langid/measure.mjs --call --set quick --out ..\..\langid-quick --max-cost 0.6 --resume     (if it was interrupted)
node tools/langid/measure.mjs --rescore ..\..\langid-results\call-results.csv                        (your first run, no Azure)
```
The quick set is 12 clips x 5 microphone conditions = 60 runs, about 14 minutes, estimated $0.58 USD. The first run's file has no
`readings` column, so `--rescore` scores only what was heard (word error, dose heard) and says which columns are missing.

**Decisions (safer option each time)**
1. Near drug spellings are looked for only in sentences about medicine (a dose word, a number with a unit, how often, or a drug named in
   the translation), so ordinary sentences give no false alarm. "monitor" is listed as never a drug (it sounds like the brand Montair).
   Rare words that still sound like a brand (for example "domestic" ~ Domstal) can mark a medicine sentence with check: the safe side.
2. A near spelling with no translation to confirm it (the listener hears the same language) is `drug_unsure`: shown with check, not spoken.
3. The dose fix and the Hinglish fix have no switch of their own: they are fixes inside the existing safety switches, and a switch to turn a
   safety fix off would only add risk.
4. A Hindi retry after "no result" that wins in the main language does not count toward switching languages (nothing to switch).
5. The tool marks a missing dose in the translation as "wrong" but not as WRONG DOSE SPOKEN (nothing wrong was said); an unknown
   spelling is "not recognised" and never counted as right.
6. The client health-line test now checks the server's 4 KB limit (raised on 23 Dec); frontend and backend still have to be deployed together.

**Tested here**: all translation unit tests (frontend call unit 766/766; transcription and measure tests pass), backend call unit
212 pass / 0 fail (153 need the database, cancelled here), lint 710/710 with no new problems, the simulated 60-minute soak in normal and
`--terms` mode (PASS, every sentence delivered), the production build (`npm run build:prod`, PASS) and the SSR build, the static parts of
the CSP test (one CSP on every built page with `worker-src 'self' data:`; the SDK's audio pacing in Node), and a full `--call` dry run on a
fake Speech SDK (CSV, summary, `--resume`, `--rescore`; the key appears in no output). The whole frontend suite: 1933/1935, the same 2
unrelated failures as on `bb0ff61f` (page identity, dollar price).

**Not tested here**: the CSP test in Chromium (no Chromium can be installed here; run `npm run build:prod` then `npm run test:e2e:sdk-csp`
on your PC), anything against real Azure (the quick set answers this), the 153 database tests, the two-browser call tests. The delay
numbers per stage come from your Azure run: the tool now prints them, I have none yet.

## 12. Added 23 Dec night: dose check gaps from the review of 95173eb4

Base `95173eb4` (no commits were made on an older base). Each gap was first reproduced by a failing test: before the fix, 25 of the 34
wrong pairs of the first table passed the check.

| commit | what changed |
|---|---|
| `2c91a36a` | `checkDoseTranslation()` (part of `TRANSCRIPT_DOSE_SAFETY`): each number is compared with its own unit (strength, count of tablets / capsules / drops / puffs / spoons / units, duration in days, how often, numbers on their own); a line with a count, or a duration in a sentence about medicine, is checked on either side; `negation_mismatch` (an odd number of "not"s on one side only; questions are not compared); `timing_mismatch` (before / after food, empty stomach, morning / night, only when both sides say it); common Hindi spellings for every drug; a near spelling in the translation that is clearly one drug counts as that drug. New reasons: `count_mismatch`, `duration_mismatch`, `negation_mismatch`, `timing_mismatch`. |
| `64812cb7` | 106-pair table and one test per gap; the measuring tool uses the same rules (`doseDifferences`, `translationDrugs`). |

**Results (confidence 0.92, as in your review)**

| set | correct pairs | false alarms | wrong pairs | wrong let through |
|---|---|---|---|---|
| first table (written with the rules) | 37 | 0 | 34 | 0 |
| unseen check (written after the rules) | 25 | 3 at first (12%), 0 after fixing 3 general rules | 10 | 0 |
| all, now | 62 | 0 (0%) | 44 | 0 |

The 3 first false alarms on the unseen part were general gaps, fixed in the rules and not by changing the pairs: "stopped" (only "stop"
was a negation), "बचें" (avoid) and "दो दो गोली" (two each, one number). All pairs were written by me, so 0% is an optimistic number:
the false-alarm rate on real Azure translations will come from your quick measure set (`call-results.csv` column `checkReasons`).

**Decisions (safer option each time)**
1. Counts of 1 are not compared ("a tablet" = "एक गोली" = "Take the tablet"); a count above 1 on one side only is `count_mismatch`.
2. "Do not stop" and "बंद न करें" both have two "not"s: only an odd number counts as negated, so "Do not stop the tablets" vs "गोलियां बंद
   करें" is caught and "अपने आप गोलियां बंद न करें" is ok.
3. "without food", "बिना खाए", "bina khaye" and "खाली पेट" are an empty stomach, never a "not". "नाक बंद" (blocked nose) is not a "not".
4. A near spelling in the SENTENCE is still confirmed only by a known spelling in the translation (near on both sides = nobody confirmed
   it). A near spelling in the TRANSLATION that is equally near two drugs confirms neither (`drug_unsure`).
5. A sentence about medicine without a dose ("Do not stop the tablets") has its "not" and timing checked too.
6. In the tool, a near spelling the app accepts in a translation counts as that drug, and the row is still listed under "needs a human look".
7. No threshold changed (`DOSE_MIN_CONFIDENCE` 0.8, test).

**Known limits**: negation is found by words, so an unusual phrasing ("refrain from", "रोक दें") is not a negation yet; timing knows only
food, empty stomach, morning and night (not "evening", "afternoon" or "every 8 hours" as a time); Hinglish number words are read only
straight before a unit or "baar".

**Tested here**: all translation unit tests (frontend call unit 773/773), the whole frontend suite 1940/1942 (the same 2 unrelated
failures as before), lint with no new problems, both simulated 60-minute soaks (normal and `--terms`: PASS, every sentence delivered),
`npm run build:prod` (PASS), the CSP test's static parts. **Not tested here**: the CSP test in Chromium, real Azure, the 153 database
tests, the two-browser call tests.

## 13. Added 24 Dec: last known gaps, full test run on a PC, fixes

Base `eeb77987`. Last code commit: `a5f21681` (this section is the commit after it). No Azure call was made; every database was local or
in memory. App code changed in two files only: `frontend/src/features/translation/medicalTerms.js` and `backend/server.js`. Everything after
`51a5c82a` changes tests only, so the long runs on `51a5c82a` still count.

**Results** (one suite at a time)

| suite | commit | passed | failed | skipped | time |
|---|---|---|---|---|---|
| frontend unit | `a5f21681` | 1957 | 0 | 0 | 31 s |
| backend unit | `51a5c82a` | 4401 | 1 (old) | 4 | 416 s |
| backend integration, with database | `51a5c82a` | 116 | 0 | 2 | 569 s |
| build with transcription on | `51a5c82a` | pass | | | 63 s |
| CSP with the real SDK, Chromium | `51a5c82a` | 6 | 0 | 0 | 29 s |
| transcription, two browser tabs | `a5f21681` | 12 | 0 | 0 | 26 s |
| video call, two browsers | `a5f21681` | 10 | 0 | 0 | 98 s |
| `test:calls`: unit and signaling groups | `51a5c82a` | 788 + 365 + 68 | 0 | 0 | in the 4835 s below |
| `test:calls`: two-browser group | `a5f21681` | 40 | 0 | 0 | 640 s |
| `test:calls`: Playwright suite | `51a5c82a` | 182 | 0 | 70 | 4835 s for the whole command |
| simulated soak 60 min, normal and `--terms` | `51a5c82a` | PASS, PASS | | | 8 s each |
| two-browser soak, 10 min | `3106b5ea` | PASS | | | 681 s |
| two-browser soak, 60 min | `51a5c82a` | | FAIL (voice, test bug 6) | | 3680 s |

The 60-minute soak has **not** been repeated since its fix. In the failed run every saved line was delivered (294 of 294 and 300 of 300, none
missing, none extra); only the voice count failed. In the 10-minute run after the fix: voice 47 of 47, and 47 of 48 with the one item that is
stuck on purpose skipped.

A second backend unit run in daytime had 5 failures: the old one, two that depend on the time of day (old, below), and two (`secureLinks`,
`ticketThread`) that pass when run alone (50 of 50) and passed in the run above: seen once, cause not established.

**App fixes**

| # | cause | fix | test |
|---|---|---|---|
| 1 | The dose check let wrong fractions and intervals through and stopped some correct lines | `ae818717`, `1a89fa4c`: fractions, "every N hours" = 24/N a day, "until" and "no need to" are not a lost "not", "refrain from", "रोक दें", "band kar dein". No threshold changed | `transcriptionDosePairs`: 0 of 81 wrong pairs pass; 1 of 115 correct pairs is stopped (0.9%) |
| 2 | `socketInputValidation`: the early room note kept ids in any form | `a8959baa`: only well-formed ids are kept | `socketInputValidation` 8/8 |
| 3 | A refused appointment join was missing from the log | `ed89723a` | `directJoinConfirm` 15/15 |

The one false alarm: "No more than two tablets a day" → "दिन में दो से ज़्यादा गोलियां न लें". It is stopped, never wrongly spoken. I wrote all the
pairs, so 0.9% is an optimistic number; the real rate will come from the Azure measure set.

**Test bugs**

| # | cause | fix |
|---|---|---|
| 4 | `test:soak:sim` did nothing on Windows and still exited 0 | `f0c9023d` |
| 5 | 8 Playwright tests hit the sign-in limit (429) because they shared accounts | `51a5c82a`: own accounts, one sign-in per worker; the limit is unchanged |
| 6 | The browser soak's fake voice was 8 empty bytes, which a real browser cannot decode: 0 of 294 played | `21e80eb8`: a playable sound; the pass marks are unchanged |
| 7 | Two-browser call test: the page load timed out now and then | `a5f21681`. A person waiting alone has an empty remote video, and the browser holds the load event back until the other person joins; the test waited for that event before opening the doctor's page |

For 7, two earlier commits named other causes (Google Fonts in `3106b5ea`, the shared Vite cache in `b89421cb`). Both are real improvements
to the test, but they were not the cause of the timeouts.

`f0c9023d` also adds 12 whole-call scenarios (`transcriptionCallScenarios`): mute right after speaking, repeated mute, a hidden doctor's tab,
socket drop and rejoin, token renewal and 429, a language change mid-call, both speaking at once, leave and rejoin, refresh, recognizer and
voice failure. Each checks subtitle = spoken text = saved line, none lost and none twice.

**Old failures, not caused by this work** (same test run on `currency`, `e53cd1f7`, in a separate worktree)

| test | proof | note |
|---|---|---|
| `searchTaxonomy/applyPreflight`, "plan integrity" | fails there too | the plan must be generated again from live data |
| `liveChatTrash`, 2 tests | the same 2 fail there at the same hour | the test takes the day in UTC, the app in another time zone; fails for some hours of each day |
| `iceRestartGlare`, direct call, both sides restart at the same moment | failed in 2 of 3 runs there; 1 failure in all runs here | one side can stay in `have-local-offer`; needs its own look |
| the browser's load event stays open while a person waits alone (cause of 7) | the same on both | the call page itself was ready in about 3 s; only the tab's loading sign stays |

**The 70 skipped Playwright tests.** None of them covers translation or transcript: no spec in `e2e/tests` mentions either. Those are covered
by the unit, two-tab, scenario and soak tests above.

| reason | tests |
|---|---|
| in-call permission help is off (`VITE_RTC_INCALL_PERMISSION_HELP`) | 40 |
| needs a local TURN server (`E2E_TURN_DIR`) | 13 |
| needs a short access token (`ACCESS_TOKEN_TTL`) | 6 |
| quarantined: offer collision when joining a direct call (3), muted reminder sometimes missing (1) | 4 |
| needs an old client to compare with (`E2E_OLD_CLIENT_URL`) | 3 |
| adaptive video is off (`VITE_RTC_ADAPTIVE_VIDEO`) | 2 |
| recording is opt-in (`RECORDING_E2E_OUT`) | 2 |

Other skips: 4 business-invoice tests, one signal test that Windows cannot run, one that needs the location database.

**Not tested**: real Azure (recognition, translation, voice, language detection); the 60-minute browser soak after fix 6; real phones, iPhone
Safari and mobile networks; calls through a TURN relay. The "doctor waits alone" check looks 2 s after the load event and failed in some
daytime runs while the PC was slow; it passed in the last runs.

**Verdict: ready for the Azure accuracy test: YES.** Before the real call, run the 60-minute browser soak once more
(`npm run test:soak:60`, after 22:00 IST) and look at the Azure results. An appointment call is the safer choice for the real call: the known
offer collision is in direct calls.
