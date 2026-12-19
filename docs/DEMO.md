# OrbitOnce · 90-second walkthrough

Edited Chromium captures, not a latency benchmark. The guided payment and the recorded race use different merchants. Direct transfers are outside this guarantee.

**0–7 s · overview** — Two admins can sign different transfers for one freelancer invoice.

**7–15 s · start** — One reviewer controls three temporary accounts. No wallet required.

**15–21 s · fund** — Friendbot funds the three roles with test XLM.

**21–28 s · create** — The freelancer fixes the recipient, invoice ID and amount.

**28–35 s · unpaid** — A teammate can check this unpaid invoice with a read-only link.

**35–41 s · pay** — A signs locally. The payment is pending until the ledger confirms it.

**41–48 s · paid** — Soroban transferred 100 XLM and recorded A as the payer.

**48–55 s · retry** — B gets AlreadyPaid in simulation. No second transaction was sent.

**55–62 s · verify** — A fresh read confirms the same payer and no further balance change.

**62–70 s · proof** — Two hashes: creation and payment. The simulation has no hash.

**70–78 s · judges** — Separate race: two signed payments reached ledger 6311636. B won.

**78–85 s · race** — The read-only receipt confirms B. A failed with contract error 5.

**85–90 s · close** — At most one settlement per contract, merchant and invoice ID.
