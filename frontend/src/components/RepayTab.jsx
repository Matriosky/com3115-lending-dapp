import { AlertTriangle } from "lucide-react";
import { formatAmount, formatPercent } from "../lib/format";
import { getContracts } from "../lib/position";

export default function RepayTab({ position, metrics, busy, runTx }) {
  const shortOfEth = metrics.hasLoan && position.walletEth < position.due;

  const repay = () =>
    runTx({
      action: "Repay loan",
      detail: `${formatAmount(position.due, 6)} ETH`,
      send: async (signer) => {
        const { lending } = getContracts(signer);
        // Interest keeps accruing until the transaction is mined, so send 0.1% extra.
        // The contract refunds whatever is above the amount due.
        const due = await lending.amountDue(position.account);
        return lending.repayLoan({ value: due + due / 1000n });
      },
    });

  const withdraw = () =>
    runTx({
      action: "Withdraw collateral",
      detail: `${formatAmount(position.collateral)} GCOL`,
      send: (signer) => getContracts(signer).lending.withdrawCollateral(),
    });

  return (
    <div className="tab-content">
      <div className="info-box">
        <div className="flex-between">
          <span>Borrowed</span>
          <strong>{formatAmount(position.principal)} ETH</strong>
        </div>
        <div className="flex-between">
          <span>Interest so far ({formatPercent(position.rateBps)} per year)</span>
          <strong className="text-amber">+{formatAmount(metrics.interest, 8)} ETH</strong>
        </div>
        <div className="flex-between mt-2 pt-2 border-top">
          <span>Amount due</span>
          <strong className="text-cyan">{formatAmount(position.due, 8)} ETH</strong>
        </div>
      </div>
      {shortOfEth && (
        <div className="error-msg">
          <AlertTriangle className="icon-xs" /> The wallet holds less than the amount due
        </div>
      )}
      <button
        className="btn-secondary"
        onClick={repay}
        disabled={Boolean(busy) || !metrics.hasLoan || shortOfEth}
      >
        Repay loan in full
      </button>

      <div className="divider" />

      <div className="flex-between">
        <span>Collateral</span>
        <span className={`badge ${metrics.hasLoan ? "bg-amber" : "bg-emerald"}`}>
          {metrics.hasLoan ? "Locked" : "Unlocked"}
        </span>
      </div>
      <button
        className="btn-outline btn-outline-emerald btn-wide"
        onClick={withdraw}
        disabled={Boolean(busy) || metrics.hasLoan || position.collateral === 0n}
      >
        Withdraw {formatAmount(position.collateral)} GCOL
      </button>
    </div>
  );
}
