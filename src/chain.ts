import {
  StrKey,
  Account,
  Address,
  Asset,
  Contract,
  Keypair,
  Networks,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
  type Transaction,
} from "@stellar/stellar-sdk";
import { blocked, resolveTx, wait, validId } from "./core";
import config from "./network.json";
export const network = Networks.TESTNET,
  sac = Asset.native().contractId(network),
  server = new rpc.Server("https://soroban-testnet.stellar.org", {
    timeout: 12000,
  }),
  deployment = config as Partial<{
    contract: string;
    sac: string;
    hash: string;
    upload: string;
    wasm: string;
    source: string;
    date: string;
  }>,
  contract = deployment.contract || "";
export const addr = (a: string) => new Address(a).toScVal(),
  hex = (v: Uint8Array) =>
    Array.from(v, (n) => n.toString(16).padStart(2, "0")).join("");
export async function checkNetwork() {
  if ((await server.getNetwork()).passphrase !== network)
    throw Error("Wrong network");
}
export async function fund(k: Keypair) {
  const a = k.publicKey();
  const key = xdr.LedgerKey.account(
    new xdr.LedgerKeyAccount({ accountId: k.xdrPublicKey() }),
  );
  if (!(await server.getLedgerEntries(key)).entries.length) {
    const response = await fetch("https://friendbot.stellar.org/?addr=" + a, {
      signal: AbortSignal.timeout(24000),
    });
    if (!response.ok) throw Error("Friendbot " + response.status);
  }
  for (let i = 0; i < 6; i++) {
    try {
      await server.getAccount(a);
      return;
    } catch {
      await wait(1200);
    }
  }
  throw Error("Account unavailable");
}
export const balance = async (a: string) =>
  BigInt((await server.getAccountEntry(a)).balance.toString());
type Op = ReturnType<Contract["call"]>;
function build(source: Account, op: Op) {
  return new TransactionBuilder(source, {
    networkPassphrase: network,
    fee: "10000",
  })
    .addOperation(op)
    .setTimeout(90)
    .build();
}
export async function prepare(k: Keypair, op: Op) {
  const tx = await server.prepareTransaction(
    build(await server.getAccount(k.publicKey()), op),
  );
  tx.sign(k);
  return { tx, hash: hex(tx.hash()) };
}
export const lookup = (hash: string) =>
  resolveTx(() => server.getTransaction(hash));
export async function send({ tx, hash }: { tx: Transaction; hash: string }) {
  try {
    const s = await server.sendTransaction(tx);
    if (s.status === "ERROR")
      return {
        status: "REJECTED",
        reason: s.errorResult?.result.type,
      } as const;
    if (s.status === "TRY_AGAIN_LATER") return { status: "BUSY" } as const;
  } catch {
    /* reconcile ambiguous transport failure by hash */
  }
  return lookup(hash);
}
const key = (m: string, id: string) => {
  if (!validId(id)) throw Error("Invalid ID");
  return [addr(m), nativeToScVal(id, { type: "string" })];
};
export const create = (m: string, id: string, amount: bigint) =>
  new Contract(contract).call(
    "create_invoice",
    ...key(m, id),
    nativeToScVal(amount, { type: "i128" }),
  );
export const pay = (payer: string, m: string, id: string) =>
  new Contract(contract).call("pay_invoice", addr(payer), ...key(m, id));
async function read(op: Op) {
  const result = await server.simulateTransaction(
    build(
      new Account(StrKey.encodeEd25519PublicKey(new Uint8Array(32)), "0"),
      op,
    ),
  );
  if (
    !rpc.Api.isSimulationSuccess(result) ||
    !result.result ||
    rpc.Api.isSimulationRestore(result)
  )
    throw Error("Read unavailable or archived");
  return scValToNative(result.result.retval);
}
export async function verify(target = contract, expected = deployment.sac) {
  await checkNetwork();
  if (
    !target ||
    sac !== expected ||
    (await read(new Contract(target).call("native"))) !== sac
  )
    throw Error("Deployment or native SAC mismatch");
  const r = await server.getLedgerEntries(new Contract(target).getFootprint());
  if (!r.entries.length) throw Error("Missing deployment");
  const entry = r.entries[0].val;
  if (
    entry.type !== "contractData" ||
    entry.value.val.type !== "scvContractInstance"
  )
    throw Error("Invalid instance");
  const executable = entry.value.val.instance.executable;
  if (
    executable.type !== "contractExecutableWasm" ||
    (target === contract && hex(executable.wasmHash.value) !== deployment.wasm)
  )
    throw Error("Unexpected WASM");
  return { ledger: r.latestLedger, liveUntil: r.entries[0].liveUntilLedgerSeq };
}
export type Invoice = {
  merchant: string;
  amount: bigint;
  paid_by?: string;
  paid_at?: bigint;
};
export async function invoice(m: string, id: string): Promise<Invoice | null> {
  const x = await read(
    new Contract(contract).call("get_invoice", ...key(m, id)),
  );
  if (x == null) return null;
  if (
    x.merchant !== m ||
    typeof x.amount !== "bigint" ||
    x.amount <= 0n ||
    !!x.paid_by !== (typeof x.paid_at === "bigint")
  )
    throw Error("Invalid invoice");
  return x;
}
export async function retry(b: string, m: string, id: string) {
  const r = await server.simulateTransaction(
    build(await server.getAccount(b), pay(b, m, id)),
  );
  const detail = rpc.Api.isSimulationError(r)
    ? r.error
    : "Unexpected simulation response";
  return { blocked: blocked(detail), detail: detail.slice(0, 300) };
}
