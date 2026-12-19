import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { StrKey } from "@stellar/stellar-sdk";
import { useDesk, type Tx } from "./useDesk";
import { contract, verify, invoice, type Invoice } from "./chain";
import { validId, format, receiptStatus, validRace, blocked } from "./core";
import { ClearingPress } from "./Press";
import race from "../docs/race.json";
import smoke from "../docs/smoke.json";
import "./style.css";
const base = "https://stellar.expert/explorer/testnet/",
  sections = ["overview", "desk", "proof", "judges"],
  roles = ["Merchant", "Payer A", "Payer B"],
  steps = ["Start", "Create", "Pay", "Test again"];
function Copy({ value, label = "Copy" }: { value: string; label?: string }) {
  const [msg, set] = useState("");
  return (
    <button
      className="copy"
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          set("Copied");
        } catch {
          prompt("Copy this public value:", value);
          set("Manual copy");
        }
        setTimeout(() => set(""), 1800);
      }}
    >
      {msg || label}
    </button>
  );
}
function Ref({ value, path }: { value?: string; path?: "contract" | "tx" }) {
  if (!value) return <>—</>;
  return (
    <span className="ref">
      <code>
        {path ? (
          <a target="_blank" rel="noreferrer" href={base + path + "/" + value}>
            {value} ↗
          </a>
        ) : (
          value
        )}
      </code>
      <Copy value={value} />
    </span>
  );
}
function Transaction({ tx }: { tx?: Tx }) {
  return tx ? (
    <div>
      <small>
        {tx.status === "SUCCESS" ? "Confirmed on Testnet" : tx.status}
        {tx.ledger ? " · Ledger " + tx.ledger : ""}
      </small>
      <Ref value={tx.hash} path={tx.ledger ? "tx" : undefined} />
    </div>
  ) : (
    <>—</>
  );
}
function Receipt({
  r,
  id,
  issued,
  paid,
  checkedUnpaid = false,
  share = false,
}: {
  r?: Invoice | null;
  id: string;
  issued?: Tx;
  paid?: Tx;
  checkedUnpaid?: boolean;
  share?: boolean;
}) {
  return (
    <article>
      <div className="spread">
        <small>ORBITONCE / RECEIPT</small>
        <b className="tag">
          {!r
            ? "—"
            : receiptStatus(
                !!r.paid_by,
                checkedUnpaid ? undefined : paid?.status,
              )}
        </b>
      </div>
      <h3>
        {r ? format(r.amount) + " XLM" : "—"} <small>{r ? id : ""}</small>
      </h3>
      <small>MERCHANT / RECIPIENT</small>
      <Ref value={r?.merchant} />
      <small>PAID BY</small>
      <Ref value={r?.paid_by} />
      <p>
        Ledger time ·{" "}
        {r?.paid_at ? new Date(Number(r.paid_at) * 1000).toISOString() : "—"}
      </p>
      {share && (
        <>
          {r && (
            <Copy
              label="Copy verification link"
              value={
                location.href.split(/[?#]/)[0] +
                "?merchant=" +
                r.merchant +
                "&id=" +
                id
              }
            />
          )}
          {r && (
            <small className="hint">
              Share with a teammate to check this invoice without a wallet. The
              link opens this copy of the app.
            </small>
          )}
          <details>
            <summary>Transaction details</summary>Create{" "}
            <Transaction tx={issued} />
            Payment <Transaction tx={paid} />
          </details>
        </>
      )}
    </article>
  );
}
function Reader() {
  const q = new URLSearchParams(location.search),
    m = q.get("merchant") || "",
    id = q.get("id") || "";
  const [r, set] = useState<Invoice | null>(),
    [status, msg] = useState("Reading contract…"),
    [n, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    set(undefined);
    msg("Reading contract…");
    if (!validId(id) || !StrKey.isValidEd25519PublicKey(m)) {
      msg("Invalid verification link");
      return;
    }
    verify()
      .then(() => invoice(m, id))
      .then((x) => {
        if (active) {
          set(x);
          msg(x ? "Read directly from the contract" : "Invoice not found");
        }
      })
      .catch(() => active && msg("Verification unavailable"));
    return () => {
      active = false;
    };
  }, [n]);
  return (
    <main className="reader">
      <small>ORBITONCE / STELLAR TESTNET · READ ONLY</small>
      <h2>Verify invoice.</h2>
      <p role="status">{status}</p>
      {r && (
        <>
          <Receipt r={r} id={id} />
          <p>
            {r.paid_by
              ? "Already settled through this contract. Match the recipient and invoice ID before reconciling."
              : "No payment recorded through this contract. Direct transfers are not tracked."}
          </p>
        </>
      )}
      <button onClick={() => refresh(n + 1)}>Verify Again</button>
      <p>Contract</p>
      <Ref value={contract} path="contract" />
    </main>
  );
}
function Header() {
  const [active, set] = useState("overview");
  useEffect(() => {
    function scroll() {
      document
        .querySelector("header")
        ?.classList.toggle("compact", scrollY > 28);
      set(
        sections
          .filter(
            (x) =>
              document.getElementById(x)!.getBoundingClientRect().top < 180,
          )
          .pop() || "overview",
      );
    }
    scroll();
    addEventListener("scroll", scroll);
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return () => removeEventListener("scroll", scroll);
  }, []);
  const nav = (
    <nav>
      {sections.map((x, i) => (
        <a
          href={"#" + x}
          key={x}
          aria-current={active === x ? "location" : undefined}
          onClick={() =>
            document.querySelector("header details")?.removeAttribute("open")
          }
        >
          {["Overview", "Live Desk", "Proof", "For Judges"][i]}
        </a>
      ))}
    </nav>
  );
  return (
    <header>
      <div className="strip">Stellar Testnet · Test XLM only</div>
      <div className="wrap spread">
        <a className="brand" href="#overview">
          <svg width="40" height="30" viewBox="0 0 40 30">
            <path
              d="M0 4H9L23 15H40M0 26H9L23 15"
              stroke="currentColor"
              strokeWidth="6"
              fill="none"
            />
          </svg>
          OrbitOnce
        </a>
        {nav}
        <a className="btn" href="#desk">
          Open Live Desk
        </a>
        <details>
          <summary>Menu</summary>
          {nav}
        </details>
      </div>
    </header>
  );
}
function Overview() {
  return (
    <section id="overview" className="wrap">
      <div className="hero grid">
        <div>
          <small>INVOICE SETTLEMENT / STELLAR TESTNET</small>
          <h1>
            Two payers.
            <br />
            One invoice.
            <br />
            <em>One payment.</em>
          </h1>
          <p>
            Two admins can pay the same freelancer by mistake. OrbitOnce checks
            the invoice before moving XLM, so only the first payment goes
            through the contract.
          </p>
          <div className="actions">
            <a className="btn" href="#desk">
              Try the live desk →
            </a>
            <a href="#judges">See the race ↓</a>
          </div>
        </div>
        <ClearingPress mode="illustration" />
      </div>
      <div className="line">
        <small>STELLAR TESTNET　 /　 NATIVE XLM　 /　 CONTRACT</small>
        <Ref value={contract} path="contract" />
      </div>
    </section>
  );
}
type Desk = ReturnType<typeof useDesk>;
function Controls({ d }: { d: Desk }) {
  const { step: i, record: r, busy, pending, confirmed, simulation: sim } = d;
  const locked = busy || pending || confirmed;
  return (
    <div>
      <ol>
        {steps.map((s, j) => (
          <li key={s} aria-current={j === i ? "step" : undefined}>
            {j < i ? "✓" : "0" + (j + 1)} {s}
          </li>
        ))}
      </ol>
      <div className="panel">
        <h3>
          {
            [
              "Set up the three roles",
              "Issue an invoice",
              "Review payment",
              sim?.blocked ? "Review the result" : "Try the other wallet",
            ][i]
          }
        </h3>
        {!i ? (
          <p>
            You play the freelancer and both treasury admins. Friendbot funds
            three disposable accounts with test XLM. No wallet needed.
            Refreshing discards access.
          </p>
        ) : (
          <>
            <small>{roles[i - 1].toUpperCase()}</small>
            <Ref value={d.accounts[i - 1]} />
          </>
        )}
        {!i &&
          d.accounts.map((a, j) => (
            <div key={a}>
              {roles[j]} ·{" "}
              {d.ready[j]
                ? "Ready"
                : d.ready[j] === false
                  ? "Retry needed"
                  : "Waiting"}
              <Ref value={a} />
            </div>
          ))}
        {i === 1 && (
          <>
            <label>
              Invoice ID
              <input
                disabled={locked}
                value={d.id}
                onChange={(e) => d.setId(e.target.value)}
              />
            </label>
            <label>
              Amount · XLM
              <input
                inputMode="decimal"
                disabled={locked}
                value={d.value}
                onChange={(e) => d.setValue(e.target.value)}
              />
            </label>
            <small>Invoice IDs are public. Do not enter personal data.</small>
            <p role="alert">{d.invalid}</p>
          </>
        )}
        {i === 2 && r && (
          <>
            <small>TO MERCHANT</small>
            <Ref value={r.merchant} />
            <p>
              {d.id} · Total to merchant: <b>{format(r.amount)} XLM</b>. Network
              fee separate.
            </p>
          </>
        )}
        {i === 3 && (
          <p>
            <b>
              {d.id} · {r && format(r.amount)} XLM paid by A.
            </b>
            <br />
            {sim?.blocked
              ? "Verify the payer and merchant balance again."
              : "Simulate B’s payment without signing or sending it."}
          </p>
        )}
        <div className="actions">
          <button
            disabled={busy || (i === 1 && !!d.invalid)}
            onClick={() => d.act(!!sim?.blocked)}
          >
            {busy
              ? "Working…"
              : pending
                ? "Check status"
                : confirmed || d.reconcile
                  ? "Verify Again"
                  : [
                      d.accounts.length
                        ? "Retry missing accounts"
                        : "Start Testnet Demo",
                      "Create Invoice",
                      `Pay ${r ? format(r.amount) : ""} XLM as A`,
                      sim?.blocked ? "Verify Again" : "Test Duplicate as B",
                    ][i]}
          </button>
          {!!d.accounts.length && (
            <button className="copy" disabled={busy} onClick={d.reset}>
              New Demo
            </button>
          )}
        </div>
        <div role="status">
          <p>{d.message}</p>
          {d.balances.length === 3 && !d.stale && (
            <div className="delta">
              Merchant balance since payment:{" "}
              <b>{format(d.balances[2] - d.balances[1])} XLM</b>
              {d.balances[2] !== d.balances[1] && " · balance changed"}
            </div>
          )}

          {sim?.blocked && (
            <>
              <strong>AlreadyPaid (#5) · Simulation only</strong>
              <p>No second transaction was submitted.</p>
            </>
          )}
          {i === 3 && <a href="#proof">Inspect session proof ↓</a>}
        </div>
      </div>
    </div>
  );
}
function Proof({ d }: { d: Desk }) {
  const [before, after, last] = d.balances,
    sim = d.simulation;
  const delta = (n: bigint) => `${n > 0n ? "+" : ""}${format(n)} XLM`;
  return (
    <section id="proof">
      <div className="wrap">
        <small>02 / SESSION PROOF</small>
        <h2>Read the receipt.</h2>
        <div className="grid">
          <div>
            <ClearingPress
              mode="live"
              state={
                d.stale
                  ? "unknown"
                  : sim?.blocked
                    ? "duplicateBlocked"
                    : d.record?.paid_by
                      ? "settled"
                      : d.busy
                        ? "submitting"
                        : d.record
                          ? "issued"
                          : "idle"
              }
            />
            {!d.record && <p>Run the demo to populate this record.</p>}
          </div>
          <div>
            {d.stale && <p>Verification unavailable · last read shown</p>}
            {["Create · Merchant", "Pay · A"].map((v, i) => (
              <div key={v} className="row">
                <b>{v}</b>
                <Transaction tx={i ? d.paid : d.issued} />
              </div>
            ))}
            <div className="row">
              <b>Retry · B</b>
              <div>
                {sim ? (
                  <>
                    <strong>
                      {sim.blocked
                        ? "AlreadyPaid · Simulation only"
                        : "Duplicate protection not verified"}
                    </strong>
                    <details>
                      <summary>RPC diagnostics</summary>
                      <code>{sim.detail}</code>
                    </details>
                  </>
                ) : (
                  "—"
                )}
              </div>
            </div>
            <div className="row">
              <b>Verify · RPC</b>
              <div>
                {["After create", "After pay", "Last check"].map((s, i) => (
                  <div className="spread" key={s}>
                    {s}
                    <code>
                      {d.balances[i] != null
                        ? format(d.balances[i]) + " XLM"
                        : "—"}
                    </code>
                  </div>
                ))}
                {after != null && (
                  <p>
                    Received: {delta(after - before)}{" "}
                    {after - before !== d.record?.amount &&
                      "· unexpected delta"}
                    <br />
                    Winner: A · matches receipt
                  </p>
                )}
                {last != null && (
                  <p>
                    Since pay: {delta(last - after)}{" "}
                    {last !== after && "· balance changed"}
                  </p>
                )}
                <small>
                  Balance changes support, but do not prove, settlement.
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
function Judges() {
  const consistent = race.contract === contract && validRace(race);
  const smokeOK =
    smoke.contract === contract &&
    smoke.results.length === 1 &&
    smoke.results[0].source === smoke.a &&
    smoke.results[0].status === "SUCCESS" &&
    smoke.paid.paid_by === smoke.a &&
    smoke.simulation.blocked &&
    blocked(smoke.simulation.detail) &&
    smoke.delta === smoke.amount &&
    smoke.change === "0";
  const winner = race.paid.paid_by === race.a ? "A" : "B";
  const loser = race.results.find((t) => t.status === "FAILED");
  const sameLedger = race.results.every(
    (t) => t.ledger === race.results[0].ledger,
  );

  return (
    <section id="judges" className="wrap">
      <small>03 / FOR JUDGES</small>
      <h2>Verify it from a clean clone.</h2>
      <div className="grid">
        <div>
          <h3>Run locally · Node 24 LTS</h3>
          {["npm ci", "npm run dev", "npm test", "cargo test --workspace"].map(
            (c) => (
              <div className="spread command" key={c}>
                <code>{c}</code>
                <Copy value={c} />
              </div>
            ),
          )}
          <p>
            Run the first two commands. Start the demo, create an invoice, pay
            as A and simulate B. Expect AlreadyPaid and an unchanged winner. The
            last two commands run optional client and Rust tests.
          </p>
          <b>What this does not cover</b>
          <p>
            Direct transfers, new IDs or other contracts. This unaudited demo is
            not ready for mainnet.
          </p>
        </div>
        <div>
          <h3>Recorded runs · not this session</h3>
          <p>
            Both wallets signed while the invoice was unpaid. Unlike the guided
            simulation, this race submitted both transactions to Testnet.
          </p>
          {!consistent ? (
            <p>Recorded race inconclusive. Check the original transactions.</p>
          ) : (
            <div className="race">
              <small>
                RECORDED RACE / {race.id} ·{" "}
                {sameLedger
                  ? `LEDGER ${race.results[0].ledger}`
                  : "STELLAR TESTNET"}
              </small>
              <h3>
                One settlement · {format(BigInt(race.delta))} XLM received
              </h3>
              {race.results.map((t) => (
                <div className="spread" key={t.hash}>
                  <b>Payer {t.source === race.a ? "A" : "B"}</b>
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={base + "tx/" + t.hash}
                  >
                    {t === loser ? "Failed · AlreadyPaid (#5)" : "Confirmed"} ↗
                  </a>
                </div>
              ))}
              {race.contract === contract && (
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={`?merchant=${race.merchant}&id=${race.id}`}
                >
                  Check race receipt ↗
                </a>
              )}
              <small>Stored winner: {winner} · Read only, no faucet</small>
            </div>
          )}
          {!smokeOK && <p>Recorded smoke check inconclusive.</p>}
          {[race, smoke]
            .filter((run) => (run === race ? consistent : smokeOK))
            .map((run) => (
              <details key={run.source}>
                <summary>
                  {run === race
                    ? "Race · two signed transactions"
                    : "Smoke · one payment, one simulation"}
                </summary>
                <code>
                  Stellar Testnet · {run.date}
                  <br />
                  {run.source}
                </code>
                <Ref value={run.contract} path="contract" />
                Invoice creation
                <Transaction tx={run.issued} />
                {run.results.map((t) => (
                  <div key={t.hash}>
                    Payer {run.a === t.source ? "A" : "B"} · {t.status}
                    {t.status === "FAILED" ? " · AlreadyPaid (#5)" : ""}
                    <Transaction tx={t} />
                  </div>
                ))}
                {run === smoke && <p>B: AlreadyPaid (#5) · Simulation only</p>}
                Winner: {run.paid.paid_by === run.a ? "A" : "B"} · Merchant +
                {format(BigInt(run.delta))} XLM
                <Ref value={run.paid.paid_by} />
              </details>
            ))}
          <p>Configured contract</p>
          <Ref value={contract} path="contract" />
        </div>
      </div>
    </section>
  );
}
function App() {
  const d = useDesk();
  return (
    <>
      <Header />
      <main>
        <Overview />
        <section id="desk" className="wrap">
          <small>01 / LIVE DESK</small>
          <h2>Try paying the same invoice twice.</h2>
          <div className="grid">
            <Controls d={d} />
            <div>
              {d.stale && <p>Last read · verification unavailable</p>}
              <Receipt
                r={d.record}
                id={d.id}
                issued={d.issued}
                paid={d.paid}
                checkedUnpaid={
                  d.step === 2 &&
                  !d.stale &&
                  !d.pending &&
                  !d.confirmed &&
                  !d.busy
                }
                share
              />
            </div>
          </div>
        </section>
        <Proof d={d} />
        <Judges />
      </main>
      <footer className="wrap">
        <div className="spread">
          <b>One invoice. At most one settlement.</b>
          <a href="#desk">Back to Live Desk ↑</a>
        </div>
        <div className="word">OrbitOnce</div>
        <p>
          Stellar Testnet only. Test XLM has no real-world value. Unaudited
          demo. Never enter a private key or use real funds.
        </p>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  ["merchant", "id"].some((k) =>
    new URLSearchParams(location.search).has(k),
  ) ? (
    <Reader />
  ) : (
    <App />
  ),
);
