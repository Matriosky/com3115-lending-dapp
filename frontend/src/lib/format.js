import { formatEther, parseEther } from "ethers";

// GCOL and ETH both use 18 decimals, so one formatter covers both.
export function formatAmount(wei, maxDecimals = 4) {
  return Number(formatEther(wei)).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: maxDecimals,
  });
}

export function formatPercent(bps) {
  return (Number(bps) / 100).toFixed(2) + "%";
}

export function shortAddress(address) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

// Returns the amount in wei, or null when the text is not a positive number.
export function parseAmount(text) {
  try {
    const wei = parseEther(text.trim());
    return wei > 0n ? wei : null;
  } catch {
    return null;
  }
}

export function txErrorMessage(error) {
  if (error?.code === "ACTION_REJECTED" || error?.code === 4001) {
    return "Rejected in the wallet.";
  }
  return error?.reason ?? error?.shortMessage ?? "Transaction failed.";
}
