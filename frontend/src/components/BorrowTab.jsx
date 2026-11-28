import { useState } from "react";
import { formatEther } from "ethers";
import { AlertTriangle } from "lucide-react";
import { formatAmount, formatPercent, parseAmount } from "../lib/format";
import { getContracts } from "../lib/position";
import AmountInput from "./AmountInput";

export default function BorrowTab({ position, metrics, busy, runTx }) {
  const [input, setInput] = useState("");
  const amount = parseAmount(input);
  const exceedsLimit = amount !== null && amount > metrics.borrowable;

  const projectedLtvBps =
    amount !== null && metrics.collateralValue > 0n
      ? (amount * 10_000n) / metrics.collateralValue
      : 0n;

  const borrow = async () => {
    const confirmed = await runTx({
      action: "Borrow ETH",
      detail: `${input} ETH`,
      send: (signer) => getContracts(signer).lending.borrowETH(amount),
    });
    if (confirmed) setInput("");
  };

  if (metrics.hasLoan) {
    return (
      <div className="tab-content">
        <div className="info-box">
          One loan can be open per address. Repay the current loan of{" "}
          {formatAmount(position.principal)} ETH before borrowing again.
        </div>
      </div>
    );
  }

  return (
    <div className="tab-content">
      <AmountInput label="Amount to borrow" unit="ETH" value={input} onChange={setInput} />
      <div className="flex gap-2">
        <button
          className="btn-outline btn-outline-emerald"
          onClick={() => setInput(formatEther(metrics.safeBorrowable))}
        >
          SAFE (50%)
        </button>
        <button
          className="btn-outline btn-outline-amber"
          onClick={() => setInput(formatEther(metrics.borrowable))}
        >
          MAX ({formatPercent(position.maxLtvBps)})
        </button>
      </div>
      {exceedsLimit && (
        <div className="error-msg">
          <AlertTriangle className="icon-xs" /> Above the {formatAmount(metrics.borrowable)} ETH
          available
        </div>
      )}
      <div className="info-box">
        <div className="flex-between">
          <span>Available to borrow</span>
          <strong>{formatAmount(metrics.borrowable)} ETH</strong>
        </div>
        <div className="flex-between">
          <span>LTV after borrowing</span>
          <strong>{formatPercent(projectedLtvBps)}</strong>
        </div>
      </div>
      <button
        className="btn-primary"
        onClick={borrow}
        disabled={Boolean(busy) || amount === null || exceedsLimit}
      >
        Borrow ETH
      </button>
    </div>
  );
}
