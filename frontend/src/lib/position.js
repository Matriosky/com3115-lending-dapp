import { BrowserProvider, Contract } from "ethers";
import { LENDING_ABI, LENDING_ADDRESS, TOKEN_ABI, TOKEN_ADDRESS } from "../constants/contracts";

const BPS = 10_000n;
const SAFE_LTV_BPS = 5_000n;

export function getContracts(runner) {
  return {
    lending: new Contract(LENDING_ADDRESS, LENDING_ABI, runner),
    token: new Contract(TOKEN_ADDRESS, TOKEN_ABI, runner),
  };
}

// Everything the UI shows comes from these reads. Amounts stay in wei (bigint).
export async function readPosition(account) {
  const provider = new BrowserProvider(window.ethereum);
  const { lending, token } = getContracts(provider);

  const [
    loan,
    due,
    maxBorrow,
    walletGcol,
    walletEth,
    poolEth,
    owner,
    gcolPerEth,
    maxLtvBps,
    rateBps,
  ] = await Promise.all([
    lending.loans(account),
    lending.amountDue(account),
    lending.maxBorrow(account),
    token.balanceOf(account),
    provider.getBalance(account),
    provider.getBalance(LENDING_ADDRESS),
    lending.owner(),
    lending.GCOL_PER_ETH(),
    lending.MAX_LTV_BPS(),
    lending.INTEREST_RATE_BPS(),
  ]);

  return {
    account,
    collateral: loan.collateralAmount,
    principal: loan.borrowedETH,
    due,
    maxBorrow,
    walletGcol,
    walletEth,
    poolEth,
    isOwner: owner.toLowerCase() === account.toLowerCase(),
    gcolPerEth,
    maxLtvBps,
    rateBps,
  };
}

const min = (a, b) => (a < b ? a : b);

export function healthFactor(maxBorrow, due) {
  if (due === 0n) return Infinity;
  return Number((maxBorrow * BPS) / due) / Number(BPS);
}

export function deriveMetrics(position) {
  const { collateral, principal, due, maxBorrow, poolEth, gcolPerEth } = position;
  const collateralValue = collateral / gcolPerEth;
  const hasLoan = principal > 0n;

  return {
    collateralValue,
    hasLoan,
    interest: due - principal,
    ltvBps: collateralValue > 0n ? (due * BPS) / collateralValue : 0n,
    healthFactor: healthFactor(maxBorrow, due),
    // The contract allows one open loan per address and can only lend what the pool holds.
    borrowable: hasLoan ? 0n : min(maxBorrow, poolEth),
    safeBorrowable: hasLoan ? 0n : min((collateralValue * SAFE_LTV_BPS) / BPS, poolEth),
  };
}
