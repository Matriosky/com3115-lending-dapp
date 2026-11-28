import { CHAIN, LENDING_ADDRESS, TOKEN_ADDRESS } from "../constants/contracts";
import { formatAmount, formatPercent, shortAddress } from "../lib/format";

function ContractLink({ address }) {
  if (!CHAIN.explorer) return <code>{shortAddress(address)}</code>;
  return (
    <a href={`${CHAIN.explorer}/address/${address}`} target="_blank" rel="noreferrer">
      <code>{shortAddress(address)}</code>
    </a>
  );
}

export default function ProtocolInfo({ position }) {
  return (
    <div className="panel info-panel">
      <h3>Protocol parameters</h3>
      {position && (
        <>
          <div className="param-row">
            <span>Max LTV</span>
            <strong className="text-cyan">{formatPercent(position.maxLtvBps)}</strong>
          </div>
          <div className="param-row">
            <span>Interest</span>
            <strong className="text-indigo">
              {formatPercent(position.rateBps)} per year, simple
            </strong>
          </div>
          <div className="param-row">
            <span>Collateral price</span>
            <strong>{position.gcolPerEth.toLocaleString("en-US")} GCOL = 1 ETH</strong>
          </div>
          <div className="param-row">
            <span>Pool liquidity</span>
            <strong>{formatAmount(position.poolEth)} ETH</strong>
          </div>
        </>
      )}
      <div className="param-row">
        <span>Lending contract</span>
        <ContractLink address={LENDING_ADDRESS} />
      </div>
      <div className="param-row">
        <span>Token contract</span>
        <ContractLink address={TOKEN_ADDRESS} />
      </div>
    </div>
  );
}
