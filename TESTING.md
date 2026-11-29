# Testing guide

Two ways to test: on a local chain (free, instant, no faucet) and on Sepolia (needed for the demo). Do the local run first.

## 1. Automated checks

```shell
cd hardhat
npm install
npx hardhat test        # expect: 22 passing

cd ../frontend
npm install
npm run lint            # expect: no errors listed
npm run build           # expect: "built in ..."
```

## 2. Local chain with MetaMask

### Start everything

Three terminals, left running:

```shell
# Terminal 1
cd hardhat
npx hardhat node
```

The node prints 20 test accounts with their private keys. Keep this window visible.

```shell
# Terminal 2
cd hardhat
npm run deploy:local
```

Expect these two addresses. They are the same on every freshly started node:

```text
GroupCollateralToken  0x5FbDB2315678afecb367f032d93F642f64180aa3
LendingContract       0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
```

```shell
# Terminal 3
cd frontend
cp .env.local.example .env.local
npm run dev
```

### Set up MetaMask once

1. In MetaMask choose "Import account" and paste the private key the node printed for **Account #0**. That account deployed the contracts, so it owns the pool and holds all 10,000,000 GCOL. These keys are public; never send real funds to them.
2. Open http://localhost:5173 and click Connect.
3. A banner says the wallet is on a different network. Click "Switch to Hardhat local" and approve. If MetaMask refuses, add the network by hand: RPC URL `http://127.0.0.1:8545`, chain ID `31337`, currency `ETH`.

### Walk through a loan

| Step | Do this | Expect |
| --- | --- | --- |
| 1 | Fund pool tab: lend `5` | Pool liquidity 5.00 ETH |
| 2 | Supply collateral tab: deposit `10000` (two MetaMask prompts: approve, then deposit) | Collateral 10,000.00 GCOL, worth 1.00 ETH. Available to borrow 0.66 ETH |
| 3 | Borrow ETH tab: type `1` | Red warning, button disabled |
| 4 | Borrow ETH tab: click MAX, then Borrow ETH | Amount due 0.66 ETH. Health factor 1.00. The tab now says one loan can be open |
| 5 | Run the command below to move the chain forward one year, wait up to 15 seconds | Amount due 0.693 ETH, interest 0.033 ETH, health factor 0.95 |
| 6 | Repay and withdraw tab: Repay loan in full | Amount due 0.00. MetaMask shows a little over 0.693 ETH sent; the extra is refunded |
| 7 | Same tab: Withdraw 10,000.00 GCOL | Collateral 0.00 |
| 8 | Fund pool tab: MAX, then Withdraw liquidity | Pool liquidity 0.00. The 0.033 ETH interest went to the owner |

Step 5, in a spare terminal:

```shell
cd hardhat
npm run advance-time
```

Optional: import **Account #1** as well, send it some GCOL from Account #0 in MetaMask (token address above), and check that the "Owner: withdraw idle ETH" section is hidden for it.

### After restarting the node

A restarted node is a new, empty chain. Two things are then needed:

1. Run `npm run deploy:local` again.
2. In MetaMask: Settings, Advanced, "Clear activity tab data". Without this MetaMask reuses old transaction numbers and transactions hang.

## 3. Sepolia

One person deploys; everyone else only needs the addresses.

1. Get Sepolia ETH from a faucet into a wallet used only for testing.
2. Deploy as described under "Deploy to Sepolia" in the README. If you have no Etherscan API key yet, run `npx hardhat ignition deploy ignition/modules/Lending.ts --network sepolia` and verify later by running `npm run deploy:sepolia`.
3. Paste both addresses into `frontend/src/constants/contracts.js`.
4. Delete `frontend/.env.local` (or rename it) so the frontend points at Sepolia again, and restart `npm run dev`.
5. Repeat the loan walk-through with small amounts, for example fund `0.05` ETH, deposit `100` GCOL, borrow `0.0066` ETH. Skip step 5: time cannot be moved on Sepolia, so interest will be a tiny number.
6. Send GCOL from the deployer wallet to each teammate so they can test with their own wallets.

## Problems

| Symptom | Cause | Fix |
| --- | --- | --- |
| "No contract addresses are set" | Sepolia addresses are empty and there is no `.env.local` | Local: copy `.env.local.example`. Sepolia: fill in `contracts.js` |
| "Could not read the contracts" | Node restarted without redeploying, or wrong addresses | `npm run deploy:local`, then reload |
| Transaction stays pending on the local chain | Stale MetaMask history after a node restart | Clear activity tab data |
| `npx hardhat test` cannot download the compiler | No internet on first run | Connect once; the compiler is cached afterwards |
| Changes to `.env.local` have no effect | Vite reads env files at start | Stop and rerun `npm run dev` |

## Second wallet results 
Works just as fine as first wallet