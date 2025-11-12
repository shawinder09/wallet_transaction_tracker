"use client";

import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { WalletProvider, useWallet } from "@/contexts/WalletContext";
import WalletConnection from "@/components/WalletConnection";
import TransactionList from "@/components/TransactionList";
import { API_BASE_URL } from "@wallet-tracker/config";

function WalletApp() {
  const { address, balance, isConnected, connectWallet, disconnectWallet } =
    useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConnect = async () => {
    try {
      setLoading(true);
      setError(null);
      await connectWallet();
    } catch (err: any) {
      setError(err.message || "Failed to connect wallet");
    } finally {
      setLoading(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-md w-full bg-white rounded-lg shadow-xl p-8">
          <h1 className="text-3xl font-bold text-center mb-2 text-gray-800">
            Wallet Tracker
          </h1>
          <p className="text-center text-gray-600 mb-8">
            Connect your Ethereum wallet to view transactions
          </p>
          <WalletConnection
            onConnect={handleConnect}
            loading={loading}
            error={error}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-xl p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-3xl font-bold text-gray-800">
              Wallet Dashboard
            </h1>
            <button
              onClick={disconnectWallet}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
            >
              Disconnect
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">Wallet Address</p>
              <p className="font-mono text-sm break-all text-gray-800">
                {address}
              </p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">Balance</p>
              <p className="text-2xl font-bold text-gray-800">
                {balance ? `${parseFloat(balance).toFixed(4)} ETH` : "Loading..."}
              </p>
            </div>
          </div>
        </div>
        <TransactionList address={address} />
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <WalletProvider>
      <WalletApp />
    </WalletProvider>
  );
}

