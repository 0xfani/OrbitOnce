export const validId = (id: string) => /^[A-Z0-9-]{1,32}$/.test(id);
const unit = 10000000n;
export function parse(value: string) {
  if (!/^\d{1,32}(\.\d{1,7})?$/.test(value))
    throw Error("Use a positive decimal with up to seven fractional digits.");
  const [n, d = ""] = value.split(".");
  const a = BigInt(n) * unit + BigInt(d.padEnd(7, "0"));
  if (a <= 0n || a >= 2n ** 127n)
    throw Error("Amount outside positive i128 range.");
  return a;
}
export function format(a: bigint): string {
  if (a < 0n) return "-" + format(-a);
  return `${a / unit}.${String(a % unit).padStart(7, "0")}`.replace(
    /\.?0+$/,
    "",
  );
}
export const blocked = (s: string) =>
  s.trim() === "HostError: Error(Contract, #5)";
export class Gate {
  private token?: symbol;
  begin() {
    if (!this.token) return (this.token = Symbol());
  }
  current(t: symbol) {
    return t === this.token;
  }
  reset() {
    this.token = undefined;
  }
}
export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function resolveTx<T extends { status: string }>(
  read: () => Promise<T>,
  attempts = 12,
) {
  const deadline = Date.now() + 35000;
  for (let i = 0; i < attempts && Date.now() < deadline; i++) {
    try {
      const r = await read();
      if (r.status === "SUCCESS" || r.status === "FAILED") return r;
    } catch {
      /* keep the locally computed hash */
    }
    if (i + 1 < attempts) await wait(Math.min(3000, 700 + i * 400));
  }
  return { status: "PENDING" } as const;
}
export function receiptStatus(paid: boolean, payment?: string) {
  if (paid) return "PAID";
  if (payment === "SUCCESS") return "VERIFYING";
  if (payment === "PENDING") return "PENDING";
  return payment ? "UNKNOWN" : "UNPAID";
}
// Demo policy, not a network reserve quote. Leave room for fees and reserves.
export const demoBuffer = 2n * unit;
export const canCover = (amount: bigint, balance: bigint) =>
  amount > 0n && amount + demoBuffer <= balance;

// Reject inconsistent recorded runs rather than inferring the other payer won.
export function validRace(run: typeof import("../docs/race.json")) {
  const { a, b, results, paid, contract } = run;
  const win = results.find((t) => t.status === "SUCCESS");
  const loss = results.find((t) => t.status === "FAILED");
  return (
    results.length === 2 &&
    !!win &&
    !!loss &&
    a !== b &&
    win.hash !== loss.hash &&
    win.source === paid.paid_by &&
    ((win.source === a && loss.source === b) ||
      (win.source === b && loss.source === a)) &&
    paid.merchant === run.merchant &&
    paid.amount === run.amount &&
    run.final.paid_by === paid.paid_by &&
    run.delta === run.amount &&
    run.change === "0" &&
    loss.events.some((e) => {
      const topic = e.topics[1];
      return (
        e.contractId === contract &&
        e.topics[0] === "error" &&
        typeof topic === "object" &&
        topic?.type === "contract" &&
        topic.code === 5
      );
    })
  );
}
