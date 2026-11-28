import { formatAmount, formatPercent } from "../lib/format";

function healthStatus(factor) {
  if (!isFinite(factor)) return { label: "∞", status: "Debt-free", tone: "emerald" };
  if (factor >= 2) return { label: factor.toFixed(2), status: "Safe", tone: "emerald" };
  if (factor >= 1.2) return { label: factor.toFixed(2), status: "Caution", tone: "amber" };
  return { label: factor.toFixed(2), status: "High risk", tone: "rose" };
}

export default function MetricsGrid({ position, metrics }) {
  const health = healthStatus(metrics.healthFactor);
  const maxLtv = Number(position.maxLtvBps);
  const barWidth = Math.min(100, (Number(metrics.ltvBps) / maxLtv) * 100);

  return (
    <section className="metrics-grid">
      <div className="panel metric-card">
        <span className="metric-label">Collateral</span>
        <div className="metric-val">
          {formatAmount(position.collateral)} <span className="metric-unit text-cyan">GCOL</span>
        </div>
        <div className="metric-sub">Worth {formatAmount(metrics.collateralValue)} ETH</div>
      </div>

      <div className="panel metric-card">
        <span className="metric-label">Amount due</span>
        <div className="metric-val">
          {formatAmount(position.due, 6)} <span className="metric-unit text-indigo">ETH</span>
        </div>
        <div className="metric-sub">
          {formatAmount(position.principal)} borrowed + {formatAmount(metrics.interest, 8)} interest
        </div>
      </div>

      <div className="panel metric-card">
        <span className="metric-label">Available to borrow</span>
        <div className="metric-val">
          {formatAmount(metrics.borrowable)} <span className="metric-unit text-emerald">ETH</span>
        </div>
        <div className="metric-sub">
          Limit {formatAmount(position.maxBorrow)} ETH, pool holds {formatAmount(position.poolEth)}{" "}
          ETH
        </div>
      </div>

      <div className="panel metric-card">
        <div className="flex-between">
          <span className="metric-label">Health factor</span>
          <span className={`badge bg-${health.tone}`}>{health.status}</span>
        </div>
        <div className="flex-baseline gap-2 mt-2">
          <span className={`metric-val-large text-${health.tone}`}>{health.label}</span>
          <span className="text-sm">
            LTV {formatPercent(metrics.ltvBps)} of {formatPercent(position.maxLtvBps)}
          </span>
        </div>
        <div className="bar-bg">
          <div className={`bar-fill bar-${health.tone}`} style={{ width: `${barWidth}%` }} />
        </div>
      </div>
    </section>
  );
}
