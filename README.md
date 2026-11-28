# COM3115 Lending dApp

A decentralized loan management prototype for the COM3115 group project (Track 1: Blockchain and DeFi). Users lock an ERC-20 token (GCOL) as collateral and borrow ETH from a pool. The frontend is React with Ethers.js and MetaMask.

## How it works

| Part | Location | Role |
| --- | --- | --- |
| `GroupCollateralToken` | `hardhat/contracts` | ERC-20 collateral token, fixed supply of 10,000,000 GCOL |
| `LendingContract` | `hardhat/contracts` | Holds collateral and the ETH pool, issues loans, calculates interest |
| Frontend | `frontend/src` | Reads positions from the contract and sends transactions through MetaMask |

The frontend does no lending maths of its own. The borrow limit (`maxBorrow`), the amount owed (`amountDue`) and the protocol parameters are all read from the contract, so the screen cannot disagree with what a transaction will accept.

A loan runs in four steps:

1. A lender funds the pool with ETH (`fundPool`).
2. A borrower approves and deposits GCOL (`depositCollateral`).
3. The borrower takes ETH up to the limit (`borrowETH`).
4. The borrower repays principal plus interest (`repayLoan`) and takes the collateral back (`withdrawCollateral`).

## Parameters

| Parameter | Value | Where |
| --- | --- | --- |
| Max loan-to-value | 66% | `MAX_LTV_BPS = 6600` |
| Interest | 5% per year, simple, accrued per second | `INTEREST_RATE_BPS = 500` |
| Collateral price | 10,000 GCOL = 1 ETH, fixed | `GCOL_PER_ETH = 10000` |

Metrics shown in the UI:

- Collateral value = collateral / `GCOL_PER_ETH`
- LTV = amount due / collateral value
- Health factor = borrow limit / amount due. Below 1 means the debt has grown past the limit.

## Deployed contracts (Sepolia)

| Contract | Address |
| --- | --- |
| GroupCollateralToken | TODO after deployment |
| LendingContract | TODO after deployment |

## Run it locally

Needs Node.js 22 or newer and MetaMask in Chrome, Firefox or Brave. Nothing here uses real funds.

```shell
# Terminal 1: local blockchain
cd hardhat
npm install
npx hardhat node

# Terminal 2: deploy the contracts to it
cd hardhat
npm run deploy:local

# Terminal 3: frontend
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Open http://localhost:5173, then follow [TESTING.md](TESTING.md) to set up MetaMask and walk through a loan.

## Tests

```shell
cd hardhat
npx hardhat test
```

22 tests cover deposits, the borrow limit, interest after a full and a half year, refunds on overpayment, collateral withdrawal and pool access.

```shell
cd frontend
npm run lint
npm run build
```

## Deploy to Sepolia

```shell
cd hardhat
npx hardhat keystore set SEPOLIA_RPC_URL
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
npx hardhat keystore set ETHERSCAN_API_KEY
npm run deploy:sepolia
```

Use a wallet that only holds test ETH. The keystore is encrypted and lives outside the repo. After deploying:

1. Paste both addresses into `frontend/src/constants/contracts.js` and into the table above.
2. Commit `hardhat/ignition/deployments/chain-11155111`.
3. Fund the pool from the "Fund pool" tab and send GCOL to anyone who needs to test.

## Limitations

- The collateral price is a constant. There is no price oracle.
- There is no liquidation. Interest can push a loan above the 66% limit and nothing forces repayment.
- One open loan per address, repaid in full only.
- Anyone can add ETH to the pool, but only the deployer can take idle ETH out. Lenders do not receive a share of the interest.

## Team

TODO: names and who did what.
