import { useState } from "react";
import { formatEther } from "ethers";
import { AlertTriangle } from "lucide-react";
import { formatAmount, parseAmount } from "../lib/format";
import { getContracts } from "../lib/position";
import AmountInput from "./AmountInput";

export default function PoolTab({ position, busy, runTx }) {
  const [fundInput, setFundInput] = useState("");
  const [withdrawInput, setWithdrawInput] = useState("");
  const fundAmount = parseAmount(fundInput);
  const withdrawAmount = parseAmount(withdrawInput);
  const exceedsWallet = fundAmount !== null && fundAmount > position.walletEth;
  const exceedsPool = withdrawAmount !== null && withdrawAmount > position.poolEth;

  const fund = async () => {
    const confirmed = await runTx({
      action: "Fund pool",
      detail: `${fundInput} ETH`,
      send: (signer) => getContracts(signer).lending.fundPool({ value: fundAmount }),
    });
    if (confirmed) setFundInput("");
  };

  const withdraw = async () => {
    const confirmed = await runTx({
      action: "Withdraw liquidity",
      detail: `${withdrawInput} ETH`,
      send: (signer) => getContracts(signer).lending.withdrawLiquidity(withdrawAmount),
    });
    if (confirmed) setWithdrawInput("");
  };

  return (
    <div className="tab-content">
      <div className="info-box">
        <div className="flex-between">
          <span>ETH in the pool</span>
          <strong>{formatAmount(position.poolEth)} ETH</strong>
        </div>
        <div className="flex-between">
          <span>Wallet balance</span>
          <strong>{formatAmount(position.walletEth)} ETH</strong>
        </div>
      </div>

      <AmountInput label="Amount to lend" unit="ETH" value={fundInput} onChange={setFundInput} />
      {exceedsWallet && (
        <div className="error-msg">
          <AlertTriangle className="icon-xs" /> More than the wallet holds
        </div>
      )}
      <button
        className="btn-primary"
        onClick={fund}
        disabled={Boolean(busy) || fundAmount === null || exceedsWallet}
      >
        Fund pool
      </button>

      {position.isOwner && (
        <>
          <div className="divider" />
          <AmountInput
            label="Owner: withdraw idle ETH"
            unit="ETH"
            value={withdrawInput}
            onChange={setWithdrawInput}
            onMax={() => setWithdrawInput(formatEther(position.poolEth))}
          />
          {exceedsPool && (
            <div className="error-msg">
              <AlertTriangle className="icon-xs" /> More than the pool holds
            </div>
          )}
          <button
            className="btn-outline btn-outline-amber btn-wide"
            onClick={withdraw}
            disabled={Boolean(busy) || withdrawAmount === null || exceedsPool}
          >
            Withdraw liquidity
          </button>
        </>
      )}
    </div>
  );
}
