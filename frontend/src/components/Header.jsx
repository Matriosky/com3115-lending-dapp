import { useState } from "react";
import { Check, Copy, Layers, LogOut, Wallet } from "lucide-react";
import { CHAIN } from "../constants/contracts";
import { shortAddress } from "../lib/format";

export default function Header({ web3, priceLabel }) {
  const [copied, setCopied] = useState(false);
  const { account, isCorrectNetwork, connect, disconnect } = web3;

  const copyAddress = async () => {
    await navigator.clipboard.writeText(account);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header className="panel header-bar">
      <div className="brand">
        <div className="brand-logo">
          <Layers className="icon-sm text-dark" />
        </div>
        <div>
          <h1 className="brand-title">COM3115 DeFi Protocol</h1>
          <p className="brand-subtitle">Decentralized Loan Management</p>
        </div>
      </div>

      <div className="header-actions">
        <div className="pill">
          <span className={!account || isCorrectNetwork ? "dot dot-green" : "dot dot-amber"} />
          {CHAIN.name}
        </div>
        {priceLabel && <div className="pill">{priceLabel}</div>}
        {account ? (
          <div className="pill">
            <span className="font-mono">{shortAddress(account)}</span>
            <button className="btn-icon" onClick={copyAddress} aria-label="Copy address">
              {copied ? <Check className="icon-xs text-emerald" /> : <Copy className="icon-xs" />}
            </button>
            <button className="btn-icon text-rose" onClick={disconnect} aria-label="Disconnect">
              <LogOut className="icon-xs" />
            </button>
          </div>
        ) : (
          <button className="btn-connect" onClick={connect}>
            <Wallet className="icon-sm" /> Connect
          </button>
        )}
      </div>
    </header>
  );
}
