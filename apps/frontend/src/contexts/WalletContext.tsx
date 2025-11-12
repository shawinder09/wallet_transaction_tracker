"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { ethers } from "ethers";
import { API_BASE_URL, RPC_URL, CHAIN_ID } from "@wallet-tracker/config";

interface WalletContextType {
  address: string | null;
  balance: string | null;
  isConnected: boolean;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  refreshBalance: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const checkConnection = async () => {
    if (typeof window !== "undefined" && window.ethereum) {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.listAccounts();
        if (accounts.length > 0) {
          const signer = await provider.getSigner();
          const addr = await signer.getAddress();
          setAddress(addr);
          setIsConnected(true);
          await fetchBalance(addr);
        }
      } catch (error) {
        console.error("Error checking connection:", error);
      }
    }
  };

  useEffect(() => {
    checkConnection();

    // Listen for account changes
    if (typeof window !== "undefined" && window.ethereum) {
      window.ethereum.on("accountsChanged", (accounts: string[]) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else {
          setAddress(accounts[0]);
          fetchBalance(accounts[0]);
        }
      });

      window.ethereum.on("chainChanged", () => {
        window.location.reload();
      });
    }

    return () => {
      if (typeof window !== "undefined" && window.ethereum) {
        window.ethereum.removeAllListeners("accountsChanged");
        window.ethereum.removeAllListeners("chainChanged");
      }
    };
  }, []);

  const fetchBalance = async (addr: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/wallet/${addr}/balance`);
      if (response.ok) {
        const data = await response.json();
        setBalance(data.balance);
      } else {
        throw new Error("Failed to fetch balance");
      }
    } catch (error) {
      console.error("Error fetching balance:", error);
      // Fallback to direct RPC call
      try {
        const provider = new ethers.JsonRpcProvider(RPC_URL);
        const bal = await provider.getBalance(addr);
        setBalance(ethers.formatEther(bal));
      } catch (rpcError) {
        console.error("RPC fallback failed:", rpcError);
      }
    }
  };

  const connectWallet = async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      throw new Error("MetaMask is not installed");
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      
      // Request account access
      await provider.send("eth_requestAccounts", []);

      // Check network
      const network = await provider.getNetwork();
      if (Number(network.chainId) !== CHAIN_ID) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: `0x${CHAIN_ID.toString(16)}` }],
          });
        } catch (switchError: any) {
          if (switchError.code === 4902) {
            throw new Error("Please switch to Sepolia testnet");
          }
          throw switchError;
        }
      }

      const signer = await provider.getSigner();
      const addr = await signer.getAddress();
      setAddress(addr);
      setIsConnected(true);
      await fetchBalance(addr);
    } catch (error: any) {
      if (error.code === 4001) {
        throw new Error("User rejected the request");
      }
      throw error;
    }
  };

  const disconnectWallet = () => {
    setAddress(null);
    setBalance(null);
    setIsConnected(false);
  };

  const refreshBalance = async () => {
    if (address) {
      await fetchBalance(address);
    }
  };

  return (
    <WalletContext.Provider
      value={{
        address,
        balance,
        isConnected,
        connectWallet,
        disconnectWallet,
        refreshBalance,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
}

// Extend Window interface for TypeScript
declare global {
  interface Window {
    ethereum?: any;
  }
}

