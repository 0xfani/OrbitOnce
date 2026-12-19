import assert from "node:assert/strict";
import {
  Address,
  Contract,
  Transaction,
  scValToNative,
  xdr,
  rpc,
} from "@stellar/stellar-sdk";
import {
  server,
  contract,
  deployment,
  verify,
  invoice,
  network,
} from "../src/chain";
import race from "../docs/race.json";
import smoke from "../docs/smoke.json";
console.log(await verify());
const c = new Contract(contract);
const keys = [
  c.getFootprint(),
  xdr.LedgerKey.contractCode(
    new xdr.LedgerKeyContractCode({
      hash: new xdr.Hash(Buffer.from(deployment.wasm!, "hex")),
    }),
  ),
];
for (const record of [race, smoke]) {
  assert.equal(record.contract, contract);
  const paid = await invoice(record.merchant, record.id);
  assert(paid);
  assert.equal(paid.paid_by, record.paid.paid_by);
  assert.equal(paid.amount, BigInt(record.amount));
  assert.equal(paid.paid_at, BigInt(record.paid.paid_at));
  console.log(record.source, paid.paid_by);
  const { addr } = await import("../src/chain");
  const { nativeToScVal } = await import("@stellar/stellar-sdk");
  const entry = await server.getContractData(
    contract,
    xdr.ScVal.scvVec([
      addr(record.merchant),
      nativeToScVal(record.id, { type: "string" }),
    ]),
  );
  keys.push(entry.key);
}

const live = await server.getLedgerEntries(...keys);
assert.equal(live.entries.length, keys.length);
for (const e of live.entries) {
  console.log(e.liveUntilLedgerSeq);
  assert(e.liveUntilLedgerSeq && e.liveUntilLedgerSeq > live.latestLedger);
}
for (const t of [
  { hash: deployment.hash!, status: "SUCCESS", source: deployment.source },
  race.issued,
  ...race.results,
  smoke.issued,
  ...smoke.results,
]) {
  const found = await server.getTransaction(t.hash);
  console.log(
    t.hash,
    found.status,
    "ledger" in found ? found.ledger : "unresolved or outside RPC history",
  );
  if (found.status === "NOT_FOUND") {
    process.exitCode = 1;
    continue;
  }
  assert.equal(found.status, t.status);
  const tx = new Transaction(found.envelopeXdr, network);
  assert.equal(Buffer.from(tx.hash()).toString("hex"), t.hash);
  assert.equal(tx.source, t.source, "Source mismatch");
  if ("ledger" in t) {
    const record =
      t === race.issued || race.results.some((r) => r === t) ? race : smoke;
    const create = t === record.issued;
    assert.equal(tx.operations.length, 1);
    const op = tx.operations[0];
    assert(
      op.type === "invokeHostFunction" &&
        op.func.type === "hostFunctionTypeInvokeContract",
    );
    assert.equal(op.source ?? tx.source, t.source);
    const call = op.func.invokeContract;
    assert.equal(
      Address.fromScAddress(call.contractAddress).toString(),
      contract,
    );
    assert.equal(
      Buffer.from(call.functionName.bytes).toString(),
      create ? "create_invoice" : "pay_invoice",
    );
    assert.deepEqual(
      call.args.map((v) => scValToNative(v)),
      create
        ? [record.merchant, record.id, BigInt(record.amount)]
        : [t.source, record.merchant, record.id],
    );
  }
  if ("ledger" in t) assert.equal(found.ledger, t.ledger);
  if (found.status === "FAILED")
    assert(
      rpc
        .inspectDiagnosticEvents(found)
        .some(
          (e) =>
            e.contractId === contract &&
            e.topics[0] === "error" &&
            JSON.stringify(e.topics[1]) ===
              JSON.stringify({ type: "contract", code: 5 }),
        ),
    );
}
