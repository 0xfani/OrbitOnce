# OrbitOnce

Two treasury admins can sign different transfers for the same freelancer invoice. OrbitOnce lets the first successful call settle it in native XLM. The second wallet encounters the same paid record, not a disabled button. This is a working Stellar Testnet demo, not a production wallet.

**The test that matters:** two distinct transaction hashes, one invoice key. In [one race](docs/race.json) B settled it. In a [fresh run](docs/qa/replay-race.json) A did. In each case the merchant received 100 test XLM once. No fixed payer priority.

## How to run

Use Node 24 LTS, npm and an internet connection. From the repository root:

```sh
npm ci
npm run dev
```

Open the printed URL. No `.env`, developer credentials, wallet, CLI, Rust or backend needed. Public settings: [network.json](src/network.json), Testnet RPC and Friendbot in [chain.ts](src/chain.ts). No automatic signing or funding on load.

**No faucet required to inspect evidence:** choose **See the race → Check race receipt**. Compare the stored payer with the successful source under **Race · two signed transactions**. The link reads current Testnet state, not the bundled JSON. Each run is a separate invoice even when the human-readable ID matches. If the RPC or invoice is unavailable, do not infer a payment status.

1. **Live Desk → Start Testnet Demo**. One reviewer controls three temporary accounts in memory. Refresh or reset discards access. Never enter keys or use real funds.
2. **Create Invoice** with `INV-001` and `100` XLM. Wait for UNPAID. **Copy verification link** into another tab. Only public merchant and ID travel in the URL; the reader uses the configured deployment. Localhost links require the same app at that origin. No hashes are inferred.
3. **Pay 100 XLM as A**. Check PAID, winner, time and **Transaction details** for the ledger; refresh the other tab. **Test Duplicate as B** should return `AlreadyPaid` (#5) by RPC simulation only. No second payment submitted here.
4. **Verify Again → Inspect session proof**. Expect the same winner, +100 XLM from the post-create baseline and 0 XLM change after simulation, absent other activity. Balances support, but do not prove, settlement. **New Demo** cannot delete ledger data.

**Verified Testnet contract** [CDCAPWV7OGR5JWRCWV6FEASTUPXRVVWTCTHFUKNMR7VEB6S3PBDCBBDJ](https://stellar.expert/explorer/testnet/contract/CDCAPWV7OGR5JWRCWV6FEASTUPXRVVWTCTHFUKNMR7VEB6S3PBDCBBDJ). Native SAC `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`. The client checks network, instance WASM hash and native binding. [Smoke](docs/smoke.json) · [Race](docs/race.json) · [QA](docs/qa/REPORT.md) · [Demo](docs/DEMO.md).

| Operation | Transaction |
|---|---|
| Deploy · SUCCESS | [38a3d30cb55e3f6d04e279ecc8259dbf86cd656dcb30ea513a2e75fc2588568d](https://stellar.expert/explorer/testnet/tx/38a3d30cb55e3f6d04e279ecc8259dbf86cd656dcb30ea513a2e75fc2588568d) |
| Smoke create · SUCCESS | [73cc23362ec312160c65cfe8e8d17e54ce845c7235e75247b21e54746c588b3a](https://stellar.expert/explorer/testnet/tx/73cc23362ec312160c65cfe8e8d17e54ce845c7235e75247b21e54746c588b3a) |
| Smoke A · SUCCESS | [07dc159dff96b917c0ca101eb0aade5054dd0de7f07b8a93e29705504ee4fdda](https://stellar.expert/explorer/testnet/tx/07dc159dff96b917c0ca101eb0aade5054dd0de7f07b8a93e29705504ee4fdda) |
| Race create · SUCCESS | [c1cd496798f4df95f449ff2a94f5e8615671e1b66a5514a8516bc8411d3dc318](https://stellar.expert/explorer/testnet/tx/c1cd496798f4df95f449ff2a94f5e8615671e1b66a5514a8516bc8411d3dc318) |
| Race A · FAILED (#5) | [efa80379620c5147df61766d75d41ee0e5313a8ded30a087ec7563acbf338930](https://stellar.expert/explorer/testnet/tx/efa80379620c5147df61766d75d41ee0e5313a8ded30a087ec7563acbf338930) |
| Race B · SUCCESS | [72059b65491ea7b027cad7825ee7268f4fd32984ec390dce9bf0ca0ccf2a4f75](https://stellar.expert/explorer/testnet/tx/72059b65491ea7b027cad7825ee7268f4fd32984ec390dce9bf0ca0ccf2a4f75) |

Smoke 2026-12-17T01:30:25.098Z: `HostError: Error(Contract, #5)` in B's simulation. Race 2026-12-18T08:17:16.743Z: both payments were prepared and signed while unpaid; both landed in ledger 6311636. B won, A failed with this contract's diagnostic #5. Merchant `GDNBZSSYWMZDYOTURRC5R2UHBKKSMAFGT45SIN4U6IUR3LWTPUJSFNVK`, ID `INV-001`, stored winner `GDWR3LW3JIRT2UXE5P6MUGL2LVDTYGQKAVEAQLJVRJPW2C6N6ND3Q2AW`. Delta +100 XLM. These are separate developer runs with different merchants, not your session.

### Independent replay · 19 December 2026

[Smoke](docs/qa/replay-smoke.json): [create](https://stellar.expert/explorer/testnet/tx/34e52d639e6e421c9eaf5c207d102210d46ca9dd470616f034805f4b2c0d6fe3), [payment](https://stellar.expert/explorer/testnet/tx/73fe226245763abeaa0c23882ae6128504662d758eb5f928cda40e1979bdc807), B simulation #5, +100 then 0 XLM. [Race](docs/qa/replay-race.json): ledger 6325237, [A succeeded](https://stellar.expert/explorer/testnet/tx/ed6f98bc59edecdf1e1b88b70532a319c1dcdd7b7295707d3289fcc2e0fa8b1d), [B failed #5](https://stellar.expert/explorer/testnet/tx/c50a41a929c935ebd22d79d2b7c8ae5e2a32e16c67dbf05e762c9baaa0250fde). The UI and video deliberately show the earlier extended record, not this replay.

## Settlement boundary

Browser → Stellar SDK → Testnet RPC → Soroban → native Stellar Asset Contract → merchant. No contract custody. The merchant authorizes creation. A persistent typed (merchant, ID) key stores immutable positive i128 stroops. IDs match `[A-Z0-9-]{1,32}`; do not use personal data. XLM inputs use BigInt without rounding. The payer authorizes the call; only storage supplies the destination and amount. Transfer, `paid_by` and ledger `paid_at` commit together or roll back. No upgrade, reopen or deletion function.

**At most one successful settlement per contract, merchant and ID.** Zero is possible. Direct transfers, other IDs and other contracts are outside this guarantee. No external wallet, multisig, refunds, partial payments or identity verification. Unaudited, Testnet only. No mocked settlement. Treasury usability remains a hypothesis, not measured adoption.

Errors: 1 InvalidId, 2 InvalidAmount, 3 InvoiceExists, 4 NotFound, 5 AlreadyPaid, 6 SelfPayment. Auth and token failures propagate. Unknown diagnostics and transport errors are not proof of protection.

## Development

```sh
npm test                     # offline client tests
npm run build                # strict TypeScript + Vite → dist/index.html
cargo test --workspace       # Rust tests; no network transactions
npm run verify:testnet       # read-only network, SAC and instance check
npm run check:records        # read-only: pinned invoices, TTLs and transaction outcomes
npx playwright install chromium --only-shell
node scripts/layout-file.cjs # standalone layout; no server
node scripts/receipts.cjs    # read-only Testnet check including separate QA runs
```

Use `npm run browser:testnet -- http://localhost:5174/` for a different port. Set `INTERRUPT=1` to abort the first faucet request and payment polling, then recover. Use `READBACK=1` separately to pay one stroop and interrupt the post-confirmation read. Expect VERIFYING, then Verify Again, not a second submission. The test never supplies synthetic ledger responses. The demo leaves 2 XLM of the observed payer balance for fees and reserves; this is a UI policy, not a network quote or contract constraint. `check:records` checks the current docs/race.json and docs/smoke.json. NOT_FOUND is inconclusive, including when RPC history expires. Run write tests in another checkout to preserve the featured evidence. An unresolved or unrelated race failure is inconclusive. Check timestamps: prior evidence survives failed runs.

### Handoff: which commands are safe to run

Reads are safe; writes replace evidence. Six of the commands below rewrite a recorded result, the standalone build or the deployment, so run them in a separate copy unless you intend to re-record and refresh every linked hash, screenshot and timestamp together.

| Command | Effect | Class |
|---|---|---|
| `npm test` | offline client tests | safe |
| `npm run dev` | serves the app; no faucet, signing or funding on load | safe |
| `npm run verify:testnet` | RPC reads: network, SAC, instance WASM hash | read-only network |
| `npm run check:records` | RPC reads: pinned invoices, TTLs, transaction outcomes | read-only network |
| `npm run test:layout` | layout sweep against a running dev server | read-only |
| `npm run build` | overwrites `dist/index.html` | replaces the standalone artifact |
| `npm run smoke:testnet` | rewrites `docs/smoke.json`, spends test XLM | evidence-mutating |
| `npm run race:testnet` | rewrites `docs/race.json`, spends test XLM | evidence-mutating |
| `npm run browser:testnet` | rewrites `docs/qa/*.png`, live Testnet writes | evidence-mutating |
| `npm run extend:testnet` | rewrites `docs/ttl.json`, extends on-chain TTL | evidence-mutating |
| `npm run deploy:testnet` | rewrites `src/network.json`, deploys a new contract | replaces the deployment |

`npm run build` needs its own warning: `dist/index.html` after building is the standalone single-file build a reviewer can open without a server. A rebuild replaces it, so test the build in a scratch copy if the packaged artifact must stay identical.

`npm run test:layout` and `npm run browser:testnet` require a dev server on `localhost:5173` first, or the origin passed as the first argument. `INTERRUPT=1` and `READBACK=1` are alternatives, not a pair: the browser script rejects both at once.

### Reproduce the featured WASM without deploying

`rust-toolchain.toml` pins Rust 1.91.1. Cargo embeds SDK source paths in the binary. For an ordinary Linux crates.io cache, map your actual Cargo home to the original build path (no need to create that directory):

```sh
export CARGO_TARGET_WASM32V1_NONE_RUSTFLAGS="--remap-path-prefix=${CARGO_HOME:-$HOME/.cargo}=/opt/data/.cargo"
cargo build --locked --release --target wasm32v1-none
sha256sum "${CARGO_TARGET_DIR:-target}/wasm32v1-none/release/orbitonce.wasm"
```

Expected SHA-256: `3ac71536a12cb5550a5c2097070e4b16c9e8ebb0af4a64f583ff93590fd35e5c`. A mismatch requires investigation, not a new deployment.

### Replacement only with explicit owner approval (not part of verification)

Built using rustc 1.91.1, Soroban SDK 25.3.2 and JS SDK 17.5.0. The SDK deploys with a fresh disposable Testnet source.

```sh
rustup toolchain install 1.91.1 --profile minimal --target wasm32v1-none
cargo +1.91.1 build --locked --release --target wasm32v1-none
npm run deploy:testnet
npm run verify:testnet
npm run smoke:testnet
npm run race:testnet
npm run extend:testnet
```


Deployment replaces public config after readback. Refresh README, evidence, screenshots and build together. Extension targets instance, code and recorded keys. [Readback](docs/ttl.json): all four live through ledger 7811642, not a calendar guarantee. Other invoices have independent TTLs. Recheck before judging. Archived persistent data requires restoration, not recreation; the app does not restore it. Testnet resets can erase data. RPC history is finite; rerun tests when evidence ages out.

Retry only missing accounts after cooldown. For uncertain submission, keep the tab and use **Check status** on the original hash. Never resend an ambiguous transaction. Confirmed but unreadable results need verification, not another payment. On RPC outage the last receipt may be stale. Restore connectivity and check config. No mock fallback.

### Dependencies and license

React, Vite, TypeScript, Stellar SDK, Soroban SDK, Archivo and IBM Plex Mono via Fontsource; Playwright for QA. See [npm manifest](package.json), [Rust manifest](contracts/orbitonce/Cargo.toml), lockfiles and [notices](docs/NOTICES.md).

[MIT License](LICENSE) © 2026 0xfani. Third-party terms apply separately. Built with AI assistance.

[Watch the 48-second annotated Testnet walkthrough](docs/OrbitOnce-Demo.mp4). Archived QA captures with an animated pointer and a read-only receipt, not a live recording.
