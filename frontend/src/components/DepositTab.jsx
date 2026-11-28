import { useState } from "react";
import { formatEther } from "ethers";
import { AlertTriangle } from "lucide-react";
import { LENDING_ADDRESS } from "../constants/contracts";
import { formatAmount, parseAmount } from "../lib/format";
import { getContracts, healthFactor } from "../lib/position";
import AmountInput from "./AmountInput";

export default function DepositTab({ position, busy, runTx }) {
  const [input, setInput] = useState("");
  const amount = parseAmount(input);
  const exceedsBalance = amount !== null && amount > position.walletGcol;

  // Health factor if this deposit goes through: the borrow limit scales with collateral.
  const projectedLimit =
    position.collateral > 0n && amount !== null
      ? (position.maxBorrow * (position.collateral + amount)) / position.collateral
      : position.maxBorrow;
  const projected = healthFactor(projectedLimit, position.due);

  const deposit = async () => {
    const confirmed = await runTx({
      action: "Deposit collateral",
      detail: `${input} GCOL`,
      send: async (signer, setLabel) => {
        const { lending, token } = getContracts(signer);
        const allowance = await token.allowance(position.account, LENDING_ADDRESS);
        if (allowance < amount) {
          setLabel("Step 1 of 2: approving GCOL...");
          const approval = await token.approve(LENDING_ADDRESS, amount);
          await approval.wait();
        }
        setLabel("Depositing collateral...");
        return lending.depositCollateral(amount);
      },
    });
    if (confirmed) setInput("");
  };

  return (
    <div className="tab-content">
      <AmountInput
        label="Amount to deposit"
        unit="GCOL"
        value={input}
        onChange={setInput}
        onMax={() => setInput(formatEther(position.walletGcol))}
      />
      {exceedsBalance && (
        <div className="error-msg">
          <AlertTriangle className="icon-xs" /> More than the wallet holds
        </div>
      )}
      <div className="info-box">
        <div className="flex-between">
          <span>Wallet balance</span>
          <strong>{formatAmount(position.walletGcol)} GCOL</strong>
        </div>
        <div className="flex-between">
          <span>Health factor after deposit</span>
          <strong className="text-emerald">
            {isFinite(projected) ? projected.toFixed(2) : "∞"}
          </strong>
        </div>
      </div>
      <button
        className="btn-primary"
        onClick={deposit}
        disabled={Boolean(busy) || amount === null || exceedsBalance}
      >
        Approve and deposit GCOL
      </button>
    </div>
  );
}
