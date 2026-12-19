# OrbitOnce · release checks · 19 December 2026

Baseline `c953e7f` → application `ef8eb94`. Testnet only. No replacement deployment. The earlier report below describes the earlier screenshots and film in Git history, not these captures.

## Reproduction and observations

- Fresh `git clone --no-local`, Node 24.24.0, npm 12.2.2: `npm ci`, `npm test` (8 pass), `npm run build`, `npm run check:records`, `npm run dev -- --port 5175 --strictPort`, `npm run test:layout -- http://localhost:5175/` and `npm run browser:testnet -- http://localhost:5175/` passed. npm blocked esbuild postinstall; native build worked. Workspace and clean production HTML SHA-256 `36f7d350db50241afdbd71ac2140435aa3577d887c508307b12697cd8c2547d2`.
- `cargo test --workspace --locked`: 3/3. `cargo build --release --locked --target wasm32v1-none` matched deployed WASM `3ac71536a12cb5550a5c2097070e4b16c9e8ebb0af4a64f583ff93590fd35e5c`. The Rust code is unchanged. Review: merchant and payer auth, typed persistent merchant/ID, transfer to stored recipient for stored amount, immutable native binding and same-invocation paid marker. Negative tests exercise rollback and retries. No audit or formal proof. A check of one merchant's balance cannot rule out unrelated transfers.
- `npm run verify:testnet` and `npm run check:records`: Testnet passphrase and native SAC match. At ledger 6325251 the instance, WASM and both featured invoice entries were live through 7811642. All six featured transaction statuses matched, including the configured contract's diagnostic #5. `src/network.json` contains the initial deployment snapshot, not a rolling TTL. Transaction history can disappear before state expires.
- In a separate checkout `npm run smoke:testnet`, `npm run race:testnet`, `npm run check:records` passed. [Smoke](replay-smoke.json): A paid, B simulation `HostError: Error(Contract, #5)`. [Race](replay-race.json): A succeeded, B failed #5, ledger 6325237, +100 then 0 XLM. Replay invoice TTLs observed: race 6446195, smoke 6446190. The earlier [featured race](../race.json) had the opposite winner. These are not the same obligation.

| Chromium run | Start to verify | Create / pay hashes |
|---|---:|---|
| Clean Vite | 28.547 s | `bd95f8732682d2ae9d73d2a05a6eafa9492b201f68de1d342bf4750de6d1c093` / `c5ffe128528b77ee61492bdc4d140fbb0d91b8aabf31a5eeb7bb560d26f0b8a9` |
| `INTERRUPT=1` production HTML | 53.6 s | `0bf4dad135d20e965fe2b834902faf66e77bb1fdb6f187db308df755ef380f4b` / `3b1d74b1a47fc0ad359c58899355b05359c7c5e9984d56d7fb5ec7c3ccb1e32a` |
| `READBACK=1` one stroop | 28.068 s | `50908bfe833e910ee5bb604a20667514e5dbe4b4c7fdf4598e6f4f396a08a58b` / `05d419cfdf7eb869e07e51b39976e0186ffb7ade3c191146c032d718bc99ecf1` |
| Edited 90 s walkthrough, clean production HTML | not timed | `43e1d77df901d1e83216d98167c45ac889973913146f0880359c275658221a82` / `87638baa0a8cfab1655c9780097bcedde8daaed950a8671fa3dc9fe67afb35b2` |

Times include scripted checks, not human task measurements. Intentional request aborts produced ERR_FAILED, never synthetic responses. Double clicks still produced two submissions total. Interruption: one funding request aborted, four attempts total; blocked polling recovered via Check status. Readback: after confirmation a blocked read showed VERIFYING instead of UNPAID, Verify Again recovered without resubmission (+0.0000001, then 0 XLM). A disconnected retry was not counted as blocked. Link checks covered unpaid, paid, missing, unavailable and the recorded race winner without extra funding. Reset cleared proof links and both web storage areas were empty. Dropping JS references is not guaranteed memory erasure.

## Six review findings

1. Hierarchy: lead with the freelancer and two admins, not network mechanics. No timed first-impression user study.
2. Press: the stamp previously floated below the housing. Connected the piston, marked the receipt and fixed the reduced-motion A slip. Check the final state after mobile animation.
3. Action: a large valid i128 could strand a demo. Check actual funded balance before issuance with a 2 XLM demo buffer. Fee changes can still affect preparation.
4. Evidence: a closed disclosure hid the strongest result. Show both race outcomes and let the reviewer read the winner independently. Treat ambiguous diagnostics as unverified.
5. Mobile: previously the paid amount fell below 844px. Shorter headings and tighter action spacing expose the amount, payer and simulation result. [Desktop](desktop-duplicate.png) · [Phone](mobile-duplicate.png) · [Proof](mobile-proof-section.png) · [Judges](desktop-judges.png). Session captures are from the interrupted run; overview recaptured after animation.
6. Accessibility: keyboard header activation, copy, focus contrast on the proof band, reduced motion and headline/overflow checks from 320 to 1440px. Chromium only; no physical device or screen reader certification.

## Remaining validation

Ask a treasury operator to open the shared receipt and decide whether to pay. Ask them to identify merchant, amount, winner and whether B was actually submitted. Then show the race and repeat. Record mistakes and time only with consent. No such interview has taken place. Local links require the same reachable app, direct wallet transfers bypass the mechanism, and a real team still needs a shared invoice-ID convention. The demo uses one browser for three roles.

[Event details](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail) and [rules §§2–5, 9](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules) reviewed 19 December. Public open-source repository and owner submission are outstanding. Video optional. Review eligibility and third-party terms before release.

---

# Release checks · 18 December 2026

- Local clean Git clone, Node 24.24.0 / npm 11.21.3, no signing identity or private config: `npm ci`, `npm run dev`, `npm test`, `npm run build` passed. npm warned about esbuild install scripts; the native dependency worked. `npm audit` reported zero known vulnerabilities at check time. This is not a security audit.
- `cargo test --workspace`: 3 Rust tests passed. Settlement and balance, canonical input, cross-merchant keys, duplicate issuance and retries, unauthorized signers, self-payment, missing key, insufficient balance and unchanged state. Five offline client tests passed: exact units, IDs, narrow simulation classification, click/stale guards and timeout/RPC ambiguity.
- `npm run verify:testnet`, `npm run smoke:testnet`, `npm run race:testnet`: passed. Race initially reported inconclusive because SDK diagnostics are structured; now require error on the configured contract with code 5. See [race](../race.json), [smoke](../smoke.json), [TTL](../ttl.json). RPC lookup reconfirmed deployment and all five recorded creation/payment attempts. Explorer routes returned HTTP 200; RPC, not HTTP status, established outcomes.
- Chromium clean-clone browser run: **26.091 seconds** from Start through verification including extra checks. Creation `5188ba2fd0b901da31401fd21d5954c6e929fcb266211a989f4c42c21a6856fc`, payment `259fdc0f74d932a0f15ae88d26fc13c0455f15a1e7579ac73f9d9b1b7db8448f`. This single automated observation does not predict human completion time.
- Separate interrupted run (`INTERRUPT=1 npm run browser:testnet`): 53.696 seconds, four faucet requests including one deliberately aborted, two transaction submissions despite double clicks and blocked polling. Check status reconciled the original hash. Retry B under disconnected RPC was not a success; reconnect, simulate and Verify Again passed. Intentional network failures produce browser ERR_FAILED logs. The screenshots here are from this run, not the CLI race.
- No initial faucet or RPC activity on the main page. Copied verification URL opened in a new tab: UNPAID, unknown ID, unavailable during interruption, PAID after A. No extra faucet request. Confirmed reset returned to Start. Source: [browser.cjs](../../scripts/browser.cjs).

## Six design review findings and changes

1. Hierarchy: condensed words touched at hero size. Increased word spacing and reduced the desktop scale. The headline keeps three lines.
2. Press legibility: scaled technical labels were small on phones. Replaced the narrow view with two vertical inputs and a dedicated receipt; shifted desktop payer B away from the slip.
3. Action clarity: the verification control was below both transaction hashes. Moved it next to the receipt time, above transaction details.
4. Evidence honesty: live results and recorded runs could be confused. Kept CLI evidence under For Judges, required contract-specific diagnostics and exposed simulation details without a fake transaction link.
5. Mobile layout: the last step wrapped; widened that rail cell. Captured 390×844 and 1440×860 at every section with no horizontal overflow. Additional phone section captures preserve below-fold evidence.
6. Accessibility: kept visible text for stamps, status and focus. Verified keyboard anchor activation and reduced motion in Chromium; adjusted proof padding and the inspection link target. No screen-reader certification or physical-device testing.

See `desktop-{overview,paid,proof,judges}.png`, `mobile-{overview,paid,proof,judges}.png` and `mobile-*-section.png` in this directory.
## Additional live checks

Keyboard-only at 390×844 with reduced motion: opened native menu, tabbed to Live Desk, set amount to one stroop, created, paid, tested B and verified. Received +0.0000001 XLM, then 0 XLM. No visible anchor, button or summary below 44px in height at the final step. Payment `3c7bff859396c23136ab0f7469534199fdd77ec2395678c759c85806802fce63`, ledger 6311754.

The captioned recording used the clean-clone production HTML in Chromium. Creation `392453e1d3c41bfad06facb7753c1166045e5d72b25687ba42b8332ee31f8d0e`, payment `af4a53fb131b65c595aa43cd6cd4ca019b3c0b4658f75004082ac8be36b009b5`. It shows the separate recorded race in For Judges. The clean-clone HTML and workspace build had identical SHA-256 hashes.
