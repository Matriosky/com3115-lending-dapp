// Moves the local Hardhat node forward in time so interest can be checked.
// Usage: npm run advance-time          (365 days)
//        npm run advance-time -- 30    (30 days)
const RPC_URL = "http://127.0.0.1:8545";
const days = Number(process.argv[2] ?? 365);

async function rpc(method, params = []) {
  const response = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const { error, result } = await response.json();
  if (error) throw new Error(error.message);
  return result;
}

await rpc("evm_increaseTime", [days * 24 * 60 * 60]);
await rpc("evm_mine");
console.log(`Local chain moved forward ${days} days.`);
