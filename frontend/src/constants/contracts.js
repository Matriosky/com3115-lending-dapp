// Sepolia deployment. Paste the new addresses here after every redeploy.
const SEPOLIA_TOKEN_ADDRESS = "0xb5e6F5b5f1E50Cc2111A6AeE2257F3Fe4563f41b";
const SEPOLIA_LENDING_ADDRESS = "0xcf9C965EE0224768aF3dBE24A604e7c4Fe707850";

// A .env.local file overrides these for a local Hardhat node (see .env.local.example).
const env = import.meta.env;

export const CHAIN_ID = Number(env.VITE_CHAIN_ID ?? 11155111);
export const CHAIN_ID_HEX = "0x" + CHAIN_ID.toString(16);
export const TOKEN_ADDRESS = env.VITE_TOKEN_ADDRESS ?? SEPOLIA_TOKEN_ADDRESS;
export const LENDING_ADDRESS = env.VITE_LENDING_ADDRESS ?? SEPOLIA_LENDING_ADDRESS;

const CHAINS = {
  11155111: {
    name: "Sepolia",
    rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
    explorer: "https://sepolia.etherscan.io",
  },
  31337: {
    name: "Hardhat local",
    rpcUrl: "http://127.0.0.1:8545",
    explorer: "",
  },
};

export const CHAIN = CHAINS[CHAIN_ID] ?? { name: `Chain ${CHAIN_ID}`, rpcUrl: "", explorer: "" };

export const TOKEN_ABI = [
  "function balanceOf(address) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 value) returns (bool)",
];

export const LENDING_ABI = [
  "function owner() view returns (address)",
  "function GCOL_PER_ETH() view returns (uint256)",
  "function MAX_LTV_BPS() view returns (uint256)",
  "function INTEREST_RATE_BPS() view returns (uint256)",
  "function loans(address) view returns (uint256 collateralAmount, uint256 borrowedETH, uint256 startTime)",
  "function maxBorrow(address) view returns (uint256)",
  "function amountDue(address) view returns (uint256)",
  "function depositCollateral(uint256 amount)",
  "function borrowETH(uint256 amount)",
  "function repayLoan() payable",
  "function withdrawCollateral()",
  "function fundPool() payable",
  "function withdrawLiquidity(uint256 amount)",
];
