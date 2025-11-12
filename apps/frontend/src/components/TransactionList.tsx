"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { TransactionResponse, TransactionType } from "@wallet-tracker/types";
import { API_BASE_URL } from "@wallet-tracker/config";

interface TransactionListProps {
  address: string;
}

export default function TransactionList({ address }: TransactionListProps) {
  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TransactionType>("all");
  const [syncing, setSyncing] = useState(false);

  const fetchTransactions = async (type: TransactionType = "all") => {
    try {
      setLoading(true);
      setError(null);
      
      // Add timeout to prevent hanging
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      const response = await fetch(
        `${API_BASE_URL}/wallet/${address}/transactions?type=${type}&limit=20`,
        { signal: controller.signal }
      );
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error("Failed to fetch transactions");
      }
      const data = await response.json();
      setTransactions(data.transactions || []);
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setError("Request timed out. Please try syncing transactions manually.");
      } else {
        setError(err.message || "Failed to load transactions");
      }
    } finally {
      setLoading(false);
    }
  };

  const syncTransactions = async () => {
    try {
      setSyncing(true);
      setError(null);
      
      // Add timeout to prevent hanging
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout for sync
      
      const response = await fetch(`${API_BASE_URL}/transactions/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          address,
          limit: "20", // Send as string to match backend validation
          type: filter,
        }),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to sync transactions");
      }
      
      const result = await response.json();
      // Refresh transactions after sync
      await fetchTransactions(filter);
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setError("Sync timed out. This may take a while for wallets with many transactions.");
      } else {
        setError(err.message || "Failed to sync transactions");
      }
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (address) {
      fetchTransactions(filter);
    }
  }, [address, filter]);

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const isSent = (tx: TransactionResponse) => {
    return tx.fromAddress.toLowerCase() === address.toLowerCase();
  };

  return (
    <div className="bg-white rounded-lg shadow-xl p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Transactions</h2>
        <button
          onClick={syncTransactions}
          disabled={syncing}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition-colors"
        >
          {syncing ? "Syncing..." : "Sync"}
        </button>
      </div>

      <div className="flex gap-2 mb-6">
        {(["all", "sent", "received"] as TransactionType[]).map((type) => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === type
                ? "bg-blue-600 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </button>
        ))}
      </div>

      {loading && (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading transactions...</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      {!loading && !error && transactions.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <p>No transactions found</p>
          <button
            onClick={syncTransactions}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Sync Transactions
          </button>
        </div>
      )}

      {!loading && !error && transactions.length > 0 && (
        <div className="space-y-4">
          {transactions.map((tx) => (
            <Link
              key={tx.hash}
              href={`/transaction/${tx.hash}`}
              className="block border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        isSent(tx)
                          ? "bg-red-100 text-red-800"
                          : "bg-green-100 text-green-800"
                      }`}
                    >
                      {isSent(tx) ? "Sent" : "Received"}
                    </span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        tx.status === "success"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {tx.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-1">
                    {isSent(tx) ? "To" : "From"}:{" "}
                    <span className="font-mono">
                      {formatAddress(isSent(tx) ? tx.toAddress : tx.fromAddress)}
                    </span>
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatDate(tx.timestamp)}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`text-lg font-bold ${
                      isSent(tx) ? "text-red-600" : "text-green-600"
                    }`}
                  >
                    {isSent(tx) ? "-" : "+"}
                    {parseFloat(tx.amount).toFixed(4)} ETH
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

