import { useState } from "react";
import BorrowTab from "./BorrowTab";
import DepositTab from "./DepositTab";
import PoolTab from "./PoolTab";
import RepayTab from "./RepayTab";

const TABS = [
  { id: "deposit", label: "Supply collateral", Component: DepositTab },
  { id: "borrow", label: "Borrow ETH", Component: BorrowTab },
  { id: "repay", label: "Repay and withdraw", Component: RepayTab },
  { id: "pool", label: "Fund pool", Component: PoolTab },
];

export default function ActionPanel({ position, metrics, busy, runTx }) {
  const [activeId, setActiveId] = useState("deposit");
  const { Component } = TABS.find((tab) => tab.id === activeId);

  return (
    <div className="panel action-hub">
      <div className="tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={tab.id === activeId ? "tab active" : "tab"}
            onClick={() => setActiveId(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <Component position={position} metrics={metrics} busy={busy} runTx={runTx} />
      {busy && <p className="status-line">{busy}</p>}
    </div>
  );
}
