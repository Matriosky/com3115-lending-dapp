import { useEffect, useRef, useState } from "react";
import { BrowserProvider } from "ethers";
import { AlertTriangle, Wallet } from "lucide-react";
import ActionPanel from "./components/ActionPanel";
import Header from "./components/Header";
import History from "./components/History";
import MetricsGrid from "./components/MetricsGrid";
import ProtocolInfo from "./components/ProtocolInfo";
import Toasts from "./components/Toasts";
import { CHAIN, LENDING_ADDRESS, TOKEN_ADDRESS } from "./constants/contracts";
import { usePosition } from "./hooks/usePosition";
import { useWeb3 } from "./hooks/useWeb3";
import { txErrorMessage } from "./lib/format";
import { deriveMetrics } from "./lib/position";
import "./App.css";

const TOAST_MS = 4500;
const REFRESH_MS = 15000;
const isConfigured = Boolean(LENDING_ADDRESS && TOKEN_ADDRESS);

export default function App() {
  const web3 = useWeb3();
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState("");
  const [toasts, setToasts] = useState([]);
  const [history, setHistory] = useState([]);
  const nextToastId = useRef(0);

  const ready = isConfigured && Boolean(web3.account) && web3.isCorrectNetwork;
  const { position, failed } = usePosition(web3.account, ready, refreshKey);
  const metrics = position ? deriveMetrics(position) : null;

  // Interest accrues over time, so re-read the position while the page is open.
  useEffect(() => {
    if (!ready) return;
    const timer = setInterval(() => setRefreshKey((key) => key + 1), REFRESH_MS);
    return () => clearInterval(timer);
  }, [ready]);

  const pushToast = (type, title, message) => {
    const id = nextToastId.current++;
    setToasts((current) => [...current, { id, type, title, message }]);
    setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), TOAST_MS);
  };

  // Sends one transaction, waits for it, then records it and re-reads the position.
  const runTx = async ({ action, detail, send }) => {
    setBusy(`${action}...`);
    try {
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const tx = await send(signer, setBusy);
      const receipt = await tx.wait();
      setHistory((current) => [
        { hash: tx.hash, action, detail, block: receipt.blockNumber },
        ...current,
      ]);
      pushToast("success", `${action} confirmed`, detail);
      setRefreshKey((key) => key + 1);
      return true;
    } catch (error) {
      console.error(error);
      pushToast("error", `${action} failed`, txErrorMessage(error));
      return false;
    } finally {
      setBusy("");
    }
  };

  const priceLabel = position ? `${position.gcolPerEth.toLocaleString("en-US")} GCOL = 1 ETH` : "";

  return (
    <div className="dashboard-container">
      <Toasts toasts={toasts} />
      <Header web3={web3} priceLabel={priceLabel} />

      {web3.error && (
        <div className="notice notice-error">
          <AlertTriangle className="icon-sm" /> {web3.error}
        </div>
      )}

      {!isConfigured && (
        <div className="notice">
          <AlertTriangle className="icon-sm" /> No contract addresses are set for {CHAIN.name}. Add
          them in <code>src/constants/contracts.js</code> or <code>.env.local</code>.
        </div>
      )}

      {isConfigured && web3.account && !web3.isCorrectNetwork && (
        <div className="notice">
          <AlertTriangle className="icon-sm" /> This dApp runs on {CHAIN.name}. Your wallet is on a
          different network.
          <button className="btn-outline btn-outline-amber" onClick={web3.switchNetwork}>
            Switch to {CHAIN.name}
          </button>
        </div>
      )}

      {failed && (
        <div className="notice notice-error">
          <AlertTriangle className="icon-sm" /> Could not read the contracts. Check the addresses
          and that they are deployed on {CHAIN.name}.
        </div>
      )}

      {position && <MetricsGrid position={position} metrics={metrics} />}

      <section className="main-grid">
        {position ? (
          <ActionPanel position={position} metrics={metrics} busy={busy} runTx={runTx} />
        ) : (
          <div className="panel action-hub empty-state">
            <Wallet className="icon-lg text-amber" />
            {web3.account ? (
              <p>{ready && !failed ? "Loading your position..." : "Nothing to show yet."}</p>
            ) : (
              <>
                <h3>Connect your wallet</h3>
                <p>Connect MetaMask to deposit GCOL as collateral and borrow ETH.</p>
                <button className="btn-connect" onClick={web3.connect}>
                  Connect MetaMask
                </button>
              </>
            )}
          </div>
        )}
        {isConfigured && <ProtocolInfo position={position} />}
      </section>

      <History entries={history} />
    </div>
  );
}
