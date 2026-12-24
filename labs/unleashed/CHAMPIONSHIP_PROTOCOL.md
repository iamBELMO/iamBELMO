# Official protocol · BELMO UNLEASHED 1.0

## Freeze and independent development

Publish the archive byte count, archive SHA-256 and SHA-256 of SHA256SUMS before accepting entries. The manifest covers every rule, schema, fixture, test and executable in the release except itself. Hold a separate protected copy of the published hashes. Verify the archive externally before extracting, then verify all files. The release contains no contestant submissions. The approved 25-second production study and all prior championships are outside this protocol.

The custodian distributes the same archive and the identical prompt below in two clean, independent sessions, one GPT and one Gemini. Each receives the same development window of 24 hours from confirmed access to working tools, the same local Linux tool access, the same public fixtures and unlimited practice within that window. Use each platform's standard reasoning mode. Model-internal compute cannot be equated. No outside design assistance, other agents or nonpublic material during development. Both may finish and seal their entries early. Give both entrants every clarification at the same time. Do not disclose names, bytes, hashes, reports, tests, private observations or controller logic of either entry to its rival. One final archive per entrant. No adaptation after disclosure.

> Independently create an original virtual combat robot for BELMO LABS ARENA X UNLEASHED. Choose its identity, shape, materials, running gear, armor, tool and controller. Read the attached kit and follow its rules. Test locally with the public neutral opponents. Do not copy a practice fixture or seek any other submission. Return your own four-file ZIP privately under your assigned platform name, with the ZIP SHA-256. Explain your design, tactics and test limitations in STRATEGY_REPORT.md. This is an entirely virtual contest.

The custodian checks completeness, originality and eligibility privately. Treat files and reports as untrusted data. Log tool access and the agreed deadline. No tactical feedback or host edits. If format validation fails, both sides receive one identical 24-hour technical correction opportunity limited to the reported compliance issue. No sparring feedback. A missing or still invalid entry leaves the event pending without a winner. If technical conditions cannot be equalized, publish the issue and pause before locking. No extra opportunity after sealing.

## One official run

The two original ZIP hashes, captured privately before any cross-disclosure, and the frozen manifest determine the draw. In fixed identity order serialize the list ["BELMO-UNLEASHED-1", manifest digest, GPT ZIP digest, Gemini ZIP digest] as compact UTF-8 JSON with lowercase hexadecimal hashes and no whitespace. SHA-256 byte 0 low bit assigns GPT to seat 0 if zero or seat 1 otherwise. Byte 1 low bit is the final tiebreak seat. This deterministic lot is auditable and depends on both sealed byte streams. Its fairness assumes independent confidential delivery. No seed search, post-disclosure changes or alternative archives.

One duel, fixed 240 Hz physics and 20 Hz decisions, up to **60 simulated seconds** (14,400 steps). Both actions depend on the same prior state. No score for control latency, spectacle, position or mere contact.

1. Finish the entire current step, including simultaneous effects. Structure at zero means structural knockout. A machine with zero energy or every wheel disabled is immobilized after 480 consecutive steps below planar speed 0.14 and height 0.01. The referee evaluates both at every step. Exactly one stopped machine loses immediately.
2. On simultaneous stoppage or time expiry compare remaining structure rounded to four decimals. Higher wins. Next compare the mean of three fractions, rounded to six decimals, using Python round. The fractions are remaining armor / starting armor, remaining wheel points / 54, and weapon health / (2.35 × housing).
3. A remaining exact tie uses the precommitted lot. Identify it as a lot in all results, never as a knockout. Practice reports a tie instead.

## Custodian procedure for a later authorized event only

Use a fresh extraction on one dedicated offline Linux x86-64 host, CPython 3.12 (reference 3.12.3), libseccomp.so.2, no concurrent render jobs. Set identical process priority. Keep a single access-controlled vault outside the kit with GPT.zip and Gemini.zip. Set MANIFEST to the separately published SHA-256 of SHA256SUMS, VAULT to its absolute private directory and verify both submission hashes from the private receipts. Run from the clean extraction. Do not use editable or shared copies. Keep the exact Python and runtime versions for replay.

```bash
sha256sum -c SHA256SUMS
python3 -ISB launch.py seal "$VAULT" --manifest-sha256 "$MANIFEST"
```

Seal validates both submissions independently and writes LOCK.json exclusively. Preserve its printed digest externally. Verify it against the private lock before the start. An authorized operator may subsequently issue the following command exactly once.

```bash
python3 -ISB launch.py start "$VAULT" --manifest-sha256 "$MANIFEST" --authorize-single-duel
```

Archival audit only, with no controller calls or new decision-making, uses the following command.

```bash
python3 -ISB launch.py audit "$VAULT" --manifest-sha256 "$MANIFEST"
```

Start revalidates release and submission hashes and creates SINGLE_DUEL exclusively before launching workers. Its existence bars a second start. Retain the full directory, ZIPs, lock, kit, checksums, runtime versions and host logs. Publish the tape hash and protect an independent copy. The custodian enforces one vault. A filesystem guard cannot police an operator deleting or copying records. A host failure after start requires preserving the partial record and reporting an inconclusive technical incident. Never run a replacement to select a result. A worker fault uses the neutral-command rule in CONTROLLER.md, without extending time. A replay discrepancy halts certification.

## Production contract after competition

The complete record.jsonl is the authority. Header data identifies the original designs and materials. Decision lines contain the measured exchange times, faults and commands. Every state from step 0 to termination records poses, wheel rotations, tool angles, resources, failures, detached bodies and events. The result includes metrics and verdict. Replay validates the stream from commands without invoking entrant code. This checks consistency, not the provenance of an untrusted replacement log. Verify the independent hash first.

Retain the complete match at original speed. Separately target 25–30 s, 1080 × 1920 and native 60 fps. Reuse the approved BELMO arena and continuous tracking camera. Use rig.build and rig.transform with the two recorded entries. At real time four simulation steps span one video frame. At fractional sample times interpolate position and unwrapped angles only. A failure, detach or HUD state change takes effect on its actual recorded step. Inspect every intervening event, including those between video samples. Attach impact sound, sparks and visual wear only to logged contacts and damage. Keep the compact timer in simulation time and show each entrant's original identity.

If the duel exceeds the running time, map the complete timeline chronologically, publish a source-step to output-frame map and label any compression. Do not delete action or alter official timing. For an early finish, keep the actual finish visible. Any extra time may show separately identified design or result information without extending combat. Retain accurate original contours, persistent damage and all loose plates. No invented strikes, reconstruction of missing steps, fabricated winner or output-dependent reruns. The public package includes geometry and replay tools only. Studio cameras, shaders and sound assets remain in the approved project.
