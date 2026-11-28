import { useEffect, useState } from "react";
import { CHAIN, CHAIN_ID, CHAIN_ID_HEX } from "../constants/contracts";

const USER_REJECTED = 4001;
const UNKNOWN_CHAIN = 4902;

export function useWeb3() {
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const eth = window.ethereum;
    if (!eth) return;

    const onAccountsChanged = (accounts) => setAccount(accounts[0] ?? "");
    const onChainChanged = (hex) => setChainId(Number(hex));

    eth.on("accountsChanged", onAccountsChanged);
    eth.on("chainChanged", onChainChanged);
    return () => {
      eth.removeListener("accountsChanged", onAccountsChanged);
      eth.removeListener("chainChanged", onChainChanged);
    };
  }, []);

  const connect = async () => {
    const eth = window.ethereum;
    if (!eth) {
      setError("MetaMask is not installed.");
      return;
    }
    try {
      const accounts = await eth.request({ method: "eth_requestAccounts" });
      const hex = await eth.request({ method: "eth_chainId" });
      setAccount(accounts[0] ?? "");
      setChainId(Number(hex));
      setError("");
    } catch (err) {
      setError(
        err?.code === USER_REJECTED
          ? "Connection rejected in the wallet."
          : "Could not connect to the wallet.",
      );
    }
  };

  const switchNetwork = async () => {
    const eth = window.ethereum;
    if (!eth) return;
    try {
      await eth.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: CHAIN_ID_HEX }],
      });
      setError("");
    } catch (err) {
      if (err?.code === UNKNOWN_CHAIN && CHAIN.rpcUrl) {
        await addNetwork(eth).catch(() => setError(`Add ${CHAIN.name} to MetaMask manually.`));
      } else if (err?.code === USER_REJECTED) {
        setError(`This dApp only works on ${CHAIN.name}.`);
      } else {
        setError(`Could not switch network. Select ${CHAIN.name} in MetaMask.`);
      }
    }
  };

  return {
    account,
    chainId,
    isCorrectNetwork: chainId === CHAIN_ID,
    error,
    connect,
    disconnect: () => setAccount(""),
    switchNetwork,
  };
}

function addNetwork(eth) {
  const params = {
    chainId: CHAIN_ID_HEX,
    chainName: CHAIN.name,
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: [CHAIN.rpcUrl],
  };
  if (CHAIN.explorer) params.blockExplorerUrls = [CHAIN.explorer];
  return eth.request({ method: "wallet_addEthereumChain", params: [params] });
}
