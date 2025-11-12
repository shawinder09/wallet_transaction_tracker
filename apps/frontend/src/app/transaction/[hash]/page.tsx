"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { TransactionDetailResponse } from "@wallet-tracker/types";
import { API_BASE_URL } from "@wallet-tracker/config";

export default function TransactionDetailPage() {
  const params = useParams();
  const hash = params.hash as string;
  const [transaction, setTransaction] = useState<TransactionDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTransaction = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`${API_BASE_URL}/transaction/${hash}`);
        if (!response.ok) {
          throw new Error("Failed to fetch transaction");
        }
        const data = await response.json();
        setTransaction(data);
      } catch (err: any) {
        setError(err.message || "Failed to load transaction");
      } finally {
        setLoading(false);
      }
    };

    if (hash) {
      fetchTransaction();
    }
  }, [hash]);

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 10)}...${addr.slice(-8)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading transaction...</p>
        </div>
      </div>
    );
  }

  if (error || !transaction) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-md w-full bg-white rounded-lg shadow-xl p-8 text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-600 mb-6">{error || "Transaction not found"}</p>
          <Link
            href="/"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center text-blue-600 hover:text-blue-800"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-xl p-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-6">
            Transaction Details
          </h1>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">Transaction Hash</p>
                <p className="font-mono text-sm break-all text-gray-800">
                  {transaction.hash}
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">Status</p>
                <span
                  className={`px-3 py-1 rounded text-sm font-semibold ${
                    transaction.status === "success"
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {transaction.status}
                </span>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">From Address</p>
                <p className="font-mono text-sm break-all text-gray-800">
                  {transaction.fromAddress}
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">To Address</p>
                <p className="font-mono text-sm break-all text-gray-800">
                  {transaction.toAddress || "Contract Creation"}
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">Amount</p>
                <p className="text-xl font-bold text-gray-800">
                  {parseFloat(transaction.amount).toFixed(6)} ETH
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">Timestamp</p>
                <p className="text-gray-800">{formatDate(transaction.timestamp)}</p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">Block Number</p>
                <p className="font-mono text-gray-800">{transaction.blockNumber}</p>
              </div>

              {transaction.blockHash && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1">Block Hash</p>
                  <p className="font-mono text-sm break-all text-gray-800">
                    {transaction.blockHash}
                  </p>
                </div>
              )}

              {transaction.gasUsed && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1">Gas Used</p>
                  <p className="font-mono text-gray-800">{transaction.gasUsed}</p>
                </div>
              )}

              {transaction.gasPrice && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1">Gas Price</p>
                  <p className="font-mono text-gray-800">
                    {transaction.gasPrice} wei
                  </p>
                </div>
              )}

              {transaction.nonce !== undefined && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1">Nonce</p>
                  <p className="font-mono text-gray-800">{transaction.nonce}</p>
                </div>
              )}

              {transaction.transactionIndex !== undefined && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1">Transaction Index</p>
                  <p className="font-mono text-gray-800">
                    {transaction.transactionIndex}
                  </p>
                </div>
              )}

              {transaction.confirmations !== undefined && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1">Confirmations</p>
                  <p className="font-mono text-gray-800">
                    {transaction.confirmations}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

