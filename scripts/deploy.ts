import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  Address,
  Keypair,
  Operation,
  scValToNative,
} from "@stellar/stellar-sdk";
import {
  addr,
  checkNetwork,
  fund,
  prepare,
  send,
  verify,
  sac,
} from "../src/chain";
async function deploy() {
  const bytes = readFileSync("target/wasm32v1-none/release/orbitonce.wasm");
  const wasmHash = createHash("sha256").update(bytes).digest();
  await checkNetwork();
  const k = Keypair.random(),
    source = k.publicKey();
  await fund(k);
  async function submit(op: ReturnType<typeof Operation.uploadContractWasm>) {
    const prepared = await prepare(k, op);
    console.log("Local hash", prepared.hash);
    const result = await send(prepared);
    if (result.status !== "SUCCESS") throw Error(result.status);
    console.log(result.status, result.ledger);
    return {
      hash: prepared.hash,
      value: result.returnValue && scValToNative(result.returnValue),
    };
  }
  const upload = await submit(Operation.uploadContractWasm({ wasm: bytes }));
  const d = await submit(
    Operation.createCustomContract({
      address: new Address(source),
      wasmHash,
      constructorArgs: [addr(sac)],
    }),
  );
  const contract = String(d.value);
  console.log({ contract, sac });
  const ttl = await verify(contract, sac);
  const publicData = {
    contract,
    sac,
    source,
    hash: d.hash,
    upload: upload.hash,
    wasm: wasmHash.toString("hex"),
    date: new Date().toISOString(),
    ...ttl,
  };
  console.log(publicData);
  writeFileSync("src/network.json", JSON.stringify(publicData, null, 2) + "\n");
}
deploy().catch((e) => {
  console.error(String(e).slice(0, 250));
  process.exitCode = 1;
});
