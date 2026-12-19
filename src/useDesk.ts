import { useRef, useState } from "react";
import { Keypair } from "@stellar/stellar-sdk";
import {
  Gate,
  parse,
  validId,
  wait,
  canCover,
  demoBuffer,
  format,
} from "./core";
import * as api from "./chain";
export type Tx = { hash: string; ledger?: number; status: string };
type RecordState = {
  accounts: string[];
  ready: boolean[];
  payerBalance?: bigint;
  step: number;
  issued?: Tx;
  paid?: Tx;
  record?: api.Invoice;
  balances: bigint[];
  message: string;
  busy: boolean;
  stale: boolean;
  simulation?: { blocked: boolean; detail: string };
};
const initial = (): RecordState => ({
  accounts: [],
  ready: [],
  step: 0,
  balances: [],
  message: "",
  busy: false,
  stale: false,
});
export function recoveryMessage(status?: string, mismatch = false) {
  if (status === "SUCCESS")
    return mismatch
      ? "Invoice mismatch. Verification unavailable."
      : "Transaction confirmed · verification pending.";
  if (status === "PENDING")
    return "Confirmation pending. Check the original hash; do not resend.";
  return "Contract or RPC unavailable. Check connectivity and deployment.";
}
export function useDesk() {
  const [s, set] = useState(initial),
    [id, setId] = useState("INV-001"),
    [value, setValue] = useState("100"),
    keys = useRef<Keypair[]>([]),
    gate = useRef(new Gate()).current;
  let amount = 0n,
    invalid = "";
  try {
    amount = parse(value);
  } catch {
    invalid = "Enter positive XLM with up to seven decimal places.";
  }
  if (
    s.step === 1 &&
    !invalid &&
    s.payerBalance != null &&
    !canCover(amount, s.payerBalance)
  )
    invalid = `Enter at most ${format(s.payerBalance - demoBuffer)} XLM. This demo leaves 2 XLM for reserves and fees.`;
  if (!validId(id)) invalid = "Use 1–32 uppercase letters, digits or hyphens.";
  const [m, a, b] = s.accounts,
    field = s.step === 1 ? "issued" : "paid",
    tx = s[field],
    pending = tx?.status === "PENDING",
    confirmed = tx?.status === "SUCCESS" && s.step < 3,
    reconcile =
      s.step === 2 &&
      !!tx &&
      !pending &&
      !confirmed &&
      (s.stale || !!s.record?.paid_by);
  function reset() {
    if (
      !confirm("Discard access to these demo accounts? Ledger records remain.")
    )
      return;
    gate.reset();
    keys.current = [];
    set(initial());
    setId("INV-001");
    setValue("100");
  }
  async function act(recheck = false) {
    const token = gate.begin();
    if (!token) return;
    const current = () => gate.current(token);
    function update(partial: Partial<RecordState>) {
      if (current()) set((prev) => ({ ...prev, ...partial }));
    }
    let error = recoveryMessage(tx?.status);
    update({ busy: true, message: "Checking Stellar Testnet and contract…" });
    try {
      await api.verify();
      if (!current()) return;
      if (!s.step) {
        if (!keys.current.length)
          keys.current = Array.from({ length: 3 }, () => Keypair.random());
        const roles = keys.current,
          ready = [...s.ready];
        update({
          accounts: roles.map((k) => k.publicKey()),
          message: "Funding disposable accounts with Friendbot…",
        });
        for (const [i, k] of roles.entries()) {
          if (!current()) return;
          if (ready[i]) continue;
          try {
            await api.fund(k);
            ready[i] = true;
          } catch {
            ready[i] = false;
          }
          update({ ready: [...ready] });
        }
        if (ready.includes(false)) {
          update({
            message:
              "Friendbot or RPC unavailable. Retry missing accounts shortly.",
          });
          await wait(3000);
          return;
        }
        error = "Payer balance unavailable. Retry setup to check again.";
        const payerBalance = await api.balance(roles[1].publicKey());
        update({
          step: 1,
          payerBalance,
          message: "Three Testnet accounts ready.",
        });
        return;
      }
      if (s.step < 3) {
        const issuing = s.step === 1;
        let hash = tx?.hash || "",
          ledger = tx?.ledger;
        async function refreshFailedPayment() {
          error =
            "Payment failed. Invoice status unknown. Verify again before retrying.";
          update({
            stale: true,
            message: "Checking invoice after failed payment…",
          });
          const record = await api.invoice(m, id);
          if (!record || record.amount !== amount) throw Error();
          update({
            record,
            stale: false,
            message: record.paid_by
              ? "Invoice already paid. Check the recorded payer; do not resend."
              : "Payment failed. Invoice verified unpaid. Review before retrying.",
          });
        }
        if (reconcile) return await refreshFailedPayment();
        if (!confirmed) {
          let result;
          if (pending) {
            update({ message: "Checking the original hash…" });
            result = await api.lookup(hash);
          } else {
            error =
              "Preparation failed. Check account balance, invoice terms and RPC access.";
            update({ message: "Preparing and signing locally…" });
            const prepared = await api.prepare(
              keys.current[issuing ? 0 : 1],
              issuing ? api.create(m, id, amount) : api.pay(a, m, id),
            );
            if (!current()) return;
            hash = prepared.hash;
            update({
              [field]: { hash, status: "PENDING" },
              message: "Confirmation pending…",
            });
            error = recoveryMessage("PENDING");
            result = await api.send(prepared);
          }
          if (!current()) return;
          ledger = "ledger" in result ? result.ledger : undefined;
          update({ [field]: { hash, ledger, status: result.status } });
          if (result.status !== "SUCCESS") {
            if (!issuing && result.status !== "PENDING")
              return await refreshFailedPayment();
            update({
              message:
                result.status === "PENDING"
                  ? recoveryMessage(result.status)
                  : `Transaction ${result.status}. Review and retry.`,
            });
            return;
          }
        }
        error = recoveryMessage("SUCCESS");
        update({ message: error });
        const [record, bal] = await Promise.all([
          api.invoice(m, id),
          api.balance(m),
        ]);
        if (
          !record ||
          record.amount !== amount ||
          (issuing ? !!record.paid_by : record.paid_by !== a)
        ) {
          error = recoveryMessage("SUCCESS", true);
          throw Error();
        }
        update({
          record,
          balances: [...s.balances, bal],
          stale: false,
          step: s.step + 1,
          message: issuing
            ? "Invoice confirmed · UNPAID"
            : "Payment confirmed · PAID",
        });
        return;
      }
      if (!recheck) {
        error = "Duplicate protection not verified";
        update({ message: "Simulating B · no broadcast…" });
        const simulation = await api.retry(b, m, id);
        update({ simulation });
        if (!simulation.blocked) {
          update({ message: error });
          return;
        }
      }
      error = "Verification unavailable · last read shown";
      update({ message: "Checking winner and balance…" });
      const [record, latest] = await Promise.all([
        api.invoice(m, id),
        api.balance(m),
      ]);
      if (
        !record ||
        record.amount !== amount ||
        record.paid_by !== a ||
        record.paid_at !== s.record?.paid_at
      )
        throw Error();
      update({
        record,
        balances: [...s.balances.slice(0, 2), latest],
        stale: false,
        message: recheck
          ? "Verified again · winner unchanged"
          : "Duplicate blocked · Simulation only",
      });
    } catch {
      if (s.step === 3 && !recheck && !error.startsWith("Verification")) {
        update({
          simulation: { blocked: false, detail: "RPC or contract unavailable" },
          message: "Duplicate protection not verified",
          stale: true,
        });
      } else
        update({
          message:
            s.step === 3 ? "Verification unavailable · last read shown" : error,
          stale: true,
        });
    } finally {
      if (current()) {
        update({ busy: false });
        gate.reset();
      }
    }
  }
  return {
    ...s,
    act,
    id,
    setId,
    value,
    setValue,
    pending,
    confirmed,
    reconcile,
    invalid,
    reset,
    m,
    a,
    b,
  };
}
