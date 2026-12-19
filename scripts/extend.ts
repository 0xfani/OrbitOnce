import {
  Contract,
  xdr,
  Keypair,
  Operation,
  SorobanDataBuilder,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import {
  verify,
  contract,
  deployment,
  server,
  fund,
  network,
  send,
  hex,
  invoice,
} from "../src/chain";
import { writeFileSync } from "node:fs";
import race from "../docs/race.json";
import smoke from "../docs/smoke.json";
await verify();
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
  if (record.contract !== contract) continue;
  await invoice(record.merchant, record.id);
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
const k = Keypair.random();
await fund(k);
const raw = new TransactionBuilder(await server.getAccount(k.publicKey()), {
  networkPassphrase: network,
  fee: "10000",
})
  .addOperation(Operation.extendFootprintTtl({ extendTo: 1500000 }))
  .setSorobanData(new SorobanDataBuilder().setReadOnly(keys).build())
  .setTimeout(90)
  .build();
const tx = await server.prepareTransaction(raw);
tx.sign(k);
const hash = hex(tx.hash());
console.log(hash);
const result = await send({ hash, tx });
if (result.status !== "SUCCESS") throw Error(result.status);
const read = await server.getLedgerEntries(...keys);
const ttl = read.entries.map((e) => e.liveUntilLedgerSeq);
if (
  ttl.length !== keys.length ||
  ttl.some((n) => !n || n < read.latestLedger + 1400000)
)
  throw Error("TTL not verified");
const report = { contract, hash, ledger: result.ledger, ttl };
console.log(report);
writeFileSync("docs/ttl.json", JSON.stringify(report, null, 2));
