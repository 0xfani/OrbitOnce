# OrbitOnce — Two payers. One invoice. One payment.

**Category:** Payments · Stellar Testnet · Soroban

A freelancer posts an invoice to a treasury chat. Two admins open it before either sees a receipt. Both wallets can sign valid transfers, each with a different hash. Who checks whether the obligation has already been settled?

OrbitOnce puts that check in the contract moving the money. The merchant fixes the amount and invoice ID. A payer authorizes settlement, not a new destination or amount. The first successful call transfers native XLM directly to the merchant and records the winner and ledger time. A read-only link lets another operator inspect the invoice without a wallet.

**Try it:** Node 24 LTS, `npm ci`, then `npm run dev`. Create, pay as A, simulate B and inspect the receipt. B is not broadcast in this guided flow. For a real collision, run `npm run race:testnet`. In the recorded race, both signed calls landed in ledger 6311636. B succeeded; A failed with AlreadyPaid. The recipient gained 100 test XLM for one 100 XLM invoice.

**Check without funding an account:** select See the race → Check race receipt. Compare the winner on the live read-only receipt with the successful transaction source. In a [second independent race](qa/replay-race.json), the outcome reversed: [A settled](https://stellar.expert/explorer/testnet/tx/ed6f98bc59edecdf1e1b88b70532a319c1dcdd7b7295707d3289fcc2e0fa8b1d) and [B failed #5](https://stellar.expert/explorer/testnet/tx/c50a41a929c935ebd22d79d2b7c8ae5e2a32e16c67dbf05e762c9baaa0250fde) in ledger 6325237. One 100 XLM receipt again. Neither wallet has priority.

A freelancer can share one receipt instead of collecting screenshots from two admins. An organization would need a consistent invoice-ID policy and an agreed payment route: a new ID or a direct transfer bypasses the check. This is a workflow hypothesis, not a claim of adoption.

Contract: `CDCAPWV7OGR5JWRCWV6FEASTUPXRVVWTCTHFUKNMR7VEB6S3PBDCBBDJ`

| Recorded operation | Testnet hash |
|---|---|
| Deploy · SUCCESS | [38a3d30cb55e3f6d04e279ecc8259dbf86cd656dcb30ea513a2e75fc2588568d](https://stellar.expert/explorer/testnet/tx/38a3d30cb55e3f6d04e279ecc8259dbf86cd656dcb30ea513a2e75fc2588568d) |
| Smoke create · SUCCESS | [73cc23362ec312160c65cfe8e8d17e54ce845c7235e75247b21e54746c588b3a](https://stellar.expert/explorer/testnet/tx/73cc23362ec312160c65cfe8e8d17e54ce845c7235e75247b21e54746c588b3a) |
| Smoke A · SUCCESS | [07dc159dff96b917c0ca101eb0aade5054dd0de7f07b8a93e29705504ee4fdda](https://stellar.expert/explorer/testnet/tx/07dc159dff96b917c0ca101eb0aade5054dd0de7f07b8a93e29705504ee4fdda) |
| Race create · SUCCESS | [c1cd496798f4df95f449ff2a94f5e8615671e1b66a5514a8516bc8411d3dc318](https://stellar.expert/explorer/testnet/tx/c1cd496798f4df95f449ff2a94f5e8615671e1b66a5514a8516bc8411d3dc318) |
| Race A · FAILED (#5) | [efa80379620c5147df61766d75d41ee0e5313a8ded30a087ec7563acbf338930](https://stellar.expert/explorer/testnet/tx/efa80379620c5147df61766d75d41ee0e5313a8ded30a087ec7563acbf338930) |
| Race B · SUCCESS | [72059b65491ea7b027cad7825ee7268f4fd32984ec390dce9bf0ca0ccf2a4f75](https://stellar.expert/explorer/testnet/tx/72059b65491ea7b027cad7825ee7268f4fd32984ec390dce9bf0ca0ccf2a4f75) |

**Scope:** At most one successful settlement per contract + merchant + invoice ID. Direct transfers and new IDs bypass this scope. One reviewer controls three disposable roles. No production wallet, audits or adoption claims. Next validation: ask a treasury operator to identify the recipient, winner and failed attempt without guidance.

**Reviewing without disturbing evidence:** `npm ci`, `npm test` (offline) and `npm run verify:testnet` (Testnet RPC reads) change nothing recorded. `npm run smoke:testnet`, `race:testnet`, `browser:testnet` and `extend:testnet` replace the JSON records or screenshots with fresh runs, and `deploy:testnet` replaces the pinned contract; run those in a copy. `npm run build` rewrites `dist/index.html`, the standalone file that opens without a server. [The README](../README.md) lists every command with its effect.

**License:** [MIT](../LICENSE). See [notices](NOTICES.md) for third-party terms.

**Implementation:** Rust/Soroban, native XLM SAC, React, TypeScript, Vite, Stellar JS SDK. Built with AI assistance; all linked results are from recorded Testnet runs.