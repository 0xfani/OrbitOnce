import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { Keypair, rpc } from "@stellar/stellar-sdk";
import {
  balance,
  contract,
  create,
  fund,
  invoice,
  network,
  pay,
  prepare,
  retry,
  send,
  verify,
} from "../src/chain";
import { parse } from "../src/core";
const mode = process.argv[2],
  stringify = (x: unknown) =>
    JSON.stringify(x, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2);
async function run() {
  assert(["verify", "race", "smoke"].includes(mode));
  const ttl = await verify();
  console.log({ network, contract, ...ttl });
  if (mode === "verify") return;
  const keys = [Keypair.random(), Keypair.random(), Keypair.random()],
    [merchant, a, b] = keys.map((k) => k.publicKey());
  for (const k of keys) await fund(k);
  const id = "INV-001",
    amount = parse("100");
  async function submit(
    p: Awaited<ReturnType<typeof prepare>>,
    source: string,
  ) {
    console.log({ source, hash: p.hash });
    const r = await send(p);
    const events =
      r.status === "FAILED"
        ? rpc.inspectDiagnosticEvents(r).filter((e) => e.topics[0] === "error")
        : [];
    const outcome = {
      source,
      hash: p.hash,
      status: r.status,
      ledger: "ledger" in r ? r.ledger : undefined,
      reason: "reason" in r ? r.reason : undefined,
      events,
    };
    console.log(stringify(outcome));
    return outcome;
  }
  const issued = await submit(
    await prepare(keys[0], create(merchant, id, amount)),
    merchant,
  );
  assert.equal(issued.status, "SUCCESS");
  const initial = await invoice(merchant, id);
  assert(initial && initial.amount === amount && !initial.paid_by);
  const before = await balance(merchant);
  const ready = await Promise.all(
    keys
      .slice(1, mode === "race" ? 3 : 2)
      .map((k) => prepare(k, pay(k.publicKey(), merchant, id))),
  );
  assert(!(await invoice(merchant, id))?.paid_by);
  const results = await Promise.all(
    ready.map((p, i) => submit(p, keys[i + 1].publicKey())),
  );
  const after = await balance(merchant),
    paid = await invoice(merchant, id);
  const simulation =
    mode === "smoke" ? await retry(b, merchant, id) : undefined;
  const final = await invoice(merchant, id),
    checked = await balance(merchant);
  const record = {
    network,
    contract,
    date: new Date().toISOString(),
    source: "npm run " + mode + ":testnet",
    merchant,
    a,
    b,
    id,
    amount,
    issued,
    initial,
    results,
    paid,
    simulation,
    final,
    before,
    after,
    checked,
    delta: after - before,
    change: checked - after,
  };
  console.log(stringify(record));
  const winners = results.filter((r) => r.status === "SUCCESS");
  assert.equal(winners.length, 1);
  assert.equal(paid?.paid_by, winners[0].source);
  assert.equal(paid?.amount, amount);
  assert.deepEqual(paid, final);
  assert.equal(after - before, amount);
  assert.equal(checked, after);
  if (mode === "race") {
    const loser = results.find((r) => r.status === "FAILED");
    assert(
      loser &&
        loser.events.some(
          (e) =>
            e.contractId === contract &&
            e.topics[0] === "error" &&
            JSON.stringify(e.topics[1]) ===
              JSON.stringify({ type: "contract", code: 5 }),
        ),
      "No verified AlreadyPaid in losing execution",
    );
  } else assert(simulation?.blocked);
  writeFileSync("docs/" + mode + ".json", stringify(record) + "\n");
}
run().catch((e) => {
  console.error("INCONCLUSIVE / NOT PASSED:", String(e).slice(0, 300));
  process.exitCode = 1;
});
