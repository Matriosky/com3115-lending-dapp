import { Activity } from "lucide-react";
import { CHAIN } from "../constants/contracts";

function TxHash({ hash }) {
  const short = `${hash.slice(0, 10)}...${hash.slice(-6)}`;
  if (!CHAIN.explorer) return <span className="font-mono text-muted">{short}</span>;
  return (
    <a className="font-mono" href={`${CHAIN.explorer}/tx/${hash}`} target="_blank" rel="noreferrer">
      {short}
    </a>
  );
}

export default function History({ entries }) {
  return (
    <section className="panel history-panel">
      <h3>
        <Activity className="icon-sm text-cyan" /> Transactions this session
      </h3>
      {entries.length === 0 ? (
        <p className="text-muted">No transactions yet.</p>
      ) : (
        <table className="tx-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Amount</th>
              <th>Hash</th>
              <th>Block</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.hash}>
                <td>{entry.action}</td>
                <td className="text-cyan">{entry.detail}</td>
                <td>
                  <TxHash hash={entry.hash} />
                </td>
                <td>{entry.block}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
