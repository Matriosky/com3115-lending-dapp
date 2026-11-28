import { useEffect, useState } from "react";
import { readPosition } from "../lib/position";

// Loads the connected account's position. Bump refreshKey to read it again.
export function usePosition(account, enabled, refreshKey) {
  const [position, setPosition] = useState(null);
  const [failedFor, setFailedFor] = useState("");

  useEffect(() => {
    if (!account || !enabled) return;
    let cancelled = false;

    readPosition(account)
      .then((next) => {
        if (cancelled) return;
        setPosition(next);
        setFailedFor("");
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Could not read the contracts:", error);
        setFailedFor(account);
      });

    return () => {
      cancelled = true;
    };
  }, [account, enabled, refreshKey]);

  const current = enabled && position?.account === account ? position : null;
  return { position: current, failed: enabled && failedFor === account && !current };
}
