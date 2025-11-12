"use client";

import React from "react";

interface WalletConnectionProps {
  onConnect: () => void;
  loading: boolean;
  error: string | null;
}

export default function WalletConnection({
  onConnect,
  loading,
  error,
}: WalletConnectionProps) {
  return (
    <div className="space-y-4">
      <button
        onClick={onConnect}
        disabled={loading}
        className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? "Connecting..." : "Connect MetaMask"}
      </button>
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}
      <p className="text-sm text-gray-500 text-center">
        Make sure you have MetaMask installed and are on the Sepolia testnet
      </p>
    </div>
  );
}

