import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ethers } from "ethers";

@Injectable()
export class EthereumService {
  private readonly logger = new Logger(EthereumService.name);
  private provider: ethers.JsonRpcProvider;
  private alchemyApiKey: string | null = null;
  private alchemyBaseUrl: string;

  constructor(private configService: ConfigService) {
    const rpcUrl = this.configService.get<string>("ETHEREUM_RPC_URL");
    if (!rpcUrl) {
      throw new Error("ETHEREUM_RPC_URL is not configured");
    }
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    
    // Extract Alchemy API key from RPC URL if it's an Alchemy URL
    const alchemyMatch = rpcUrl.match(/alchemy\.com\/v2\/([^\/\?]+)/);
    if (alchemyMatch) {
      this.alchemyApiKey = alchemyMatch[1];
      // Use the same base URL as the RPC endpoint for API calls
      // Extract the base URL (everything before /v2/)
      const baseMatch = rpcUrl.match(/(https?:\/\/[^\/]+)/);
      if (baseMatch) {
        this.alchemyBaseUrl = baseMatch[1] + '/v2/' + this.alchemyApiKey;
        this.logger.log(`Alchemy API detected: ${this.alchemyBaseUrl}, will use Enhanced APIs for transaction fetching`);
      }
    }
  }

  async getBalance(address: string, retries: number = 3): Promise<string> {
    for (let i = 0; i < retries; i++) {
      try {
        const balance = await this.provider.getBalance(address);
        return ethers.formatEther(balance);
      } catch (error) {
        if (i === retries - 1) {
          this.logger.error(`Error fetching balance for ${address}:`, error);
          throw new Error(`Failed to fetch balance: ${error.message}`);
        }
        await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
      }
    }
    throw new Error("Failed to fetch balance after retries");
  }

  async getTransactionHistory(
    address: string,
    limit: number = 20
  ): Promise<any[]> {
    try {
      this.logger.log(`Fetching transaction history for ${address}, limit: ${limit}`);
      
      // Try to use Alchemy Enhanced API first if available
      if (this.alchemyApiKey) {
        try {
          return await this.getTransactionHistoryFromAlchemy(address, limit);
        } catch (alchemyError) {
          this.logger.warn(`Alchemy API failed, falling back to block scanning:`, alchemyError);
          // Fall through to block scanning method
        }
      }
      
      // Fallback to block scanning method
      return await this.getTransactionHistoryFromBlocks(address, limit);
    } catch (error) {
      this.logger.error(`Error fetching transaction history for ${address}:`, error);
      throw new Error(`Failed to fetch transaction history: ${error.message}`);
    }
  }

  private async getTransactionHistoryFromAlchemy(
    address: string,
    limit: number
  ): Promise<any[]> {
    const startTime = Date.now();
    this.logger.log(`Using Alchemy Enhanced API to fetch transactions for ${address}`);
    
    try {
      // Use Alchemy's getAssetTransfers API
      const response = await fetch(`${this.alchemyBaseUrl}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: 1,
          jsonrpc: '2.0',
          method: 'alchemy_getAssetTransfers',
          params: [
            {
              fromBlock: '0x0',
              toBlock: 'latest',
              fromAddress: address,
              category: ['external'],
              maxCount: `0x${(limit * 2).toString(16)}`, // Convert to hex
              excludeZeroValue: false,
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`Alchemy API returned ${response.status}`);
      }

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error.message || 'Alchemy API error');
      }

      const transfers = data.result?.transfers || [];
      this.logger.log(`Alchemy API returned ${transfers.length} transfers`);

      // Also get transactions where address is the recipient
      const toResponse = await fetch(`${this.alchemyBaseUrl}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: 2,
          jsonrpc: '2.0',
          method: 'alchemy_getAssetTransfers',
          params: [
            {
              fromBlock: '0x0',
              toBlock: 'latest',
              toAddress: address,
              category: ['external'],
              maxCount: `0x${(limit * 2).toString(16)}`, // Convert to hex
              excludeZeroValue: false,
            },
          ],
        }),
      });

      let toTransfers: any[] = [];
      if (toResponse.ok) {
        const toData = await toResponse.json();
        if (toData.error) {
          this.logger.warn(`Alchemy API error for toAddress:`, toData.error);
        } else {
          toTransfers = toData.result?.transfers || [];
          this.logger.log(`Alchemy API returned ${toTransfers.length} transfers for toAddress`);
        }
      } else {
        this.logger.warn(`Failed to fetch toAddress transfers: ${toResponse.status}`);
      }

      // Combine and deduplicate transfers
      const allTransfers = [...transfers, ...toTransfers];
      const uniqueTransfers = Array.from(
        new Map(allTransfers.map(t => [t.hash, t])).values()
      );

      // Convert to our format and sort by block number
      const transactions = uniqueTransfers
        .slice(0, limit)
        .map(async (transfer: any) => {
          // Handle value - Alchemy returns value as ETH (decimal) for external transfers
          let value = '0';
          if (transfer.value !== undefined && transfer.value !== null) {
            if (transfer.category === 'external') {
              // For external transfers, value is already in ETH
              value = transfer.value.toString();
            } else if (transfer.rawContract?.value) {
              // For token transfers, use rawContract.value (hex string)
              const rawValue = BigInt(transfer.rawContract.value);
              const decimals = transfer.rawContract.decimal 
                ? parseInt(transfer.rawContract.decimal, 16) 
                : 18;
              value = ethers.formatUnits(rawValue, decimals);
            }
          }
          
          // Parse block number
          const blockNum = typeof transfer.blockNum === 'string'
            ? parseInt(transfer.blockNum, 16)
            : transfer.blockNum;
          
          // Get block timestamp by fetching the block
          let timestamp = new Date();
          try {
            const block = await this.provider.getBlock(blockNum);
            if (block && block.timestamp) {
              timestamp = new Date(block.timestamp * 1000);
            }
          } catch (blockError) {
            this.logger.warn(`Failed to fetch block ${blockNum} for timestamp:`, blockError);
          }
          
          return {
            hash: transfer.hash,
            from: transfer.from || '',
            to: transfer.to || '',
            value: value,
            blockNumber: BigInt(blockNum || 0),
            gasUsed: null,
            gasPrice: null,
            timestamp: timestamp,
            status: 'success', // Alchemy only returns confirmed transfers
          };
        });
      
      // Wait for all block fetches to complete
      const resolvedTransactions = await Promise.all(transactions);
      
      // Sort by block number (newest first)
      resolvedTransactions.sort((a, b) => {
        if (a.blockNumber > b.blockNumber) return -1;
        if (a.blockNumber < b.blockNumber) return 1;
        return 0;
      });

      const elapsed = Date.now() - startTime;
      this.logger.log(`Fetched ${resolvedTransactions.length} transactions via Alchemy in ${elapsed}ms`);
      
      return resolvedTransactions;
    } catch (error) {
      this.logger.error(`Alchemy API error:`, error);
      throw error;
    }
  }

  private async getTransactionHistoryFromBlocks(
    address: string,
    limit: number
  ): Promise<any[]> {
    this.logger.log(`Using block scanning method (fallback)`);
    
    // Get the latest block number
    const latestBlock = await this.provider.getBlockNumber();
    this.logger.log(`Latest block: ${latestBlock}`);
    
    // Use a more reasonable search range - last 10000 blocks
    const startBlock = Math.max(0, latestBlock - 10000);
    const transactions: any[] = [];
    let blocksChecked = 0;
    const startTime = Date.now();
    const maxTime = 60000; // 60 second timeout
    const addressLower = address.toLowerCase();
    
    this.logger.log(`Searching blocks ${startBlock} to ${latestBlock} (${latestBlock - startBlock} blocks)`);

    // Fetch blocks in batches for better performance
    const batchSize = 50;
    let currentBlock = latestBlock;
    
    while (currentBlock >= startBlock && transactions.length < limit && (Date.now() - startTime) < maxTime) {
      const batchEnd = Math.max(startBlock, currentBlock - batchSize + 1);
      const blockPromises: Promise<any>[] = [];
      
      // Create batch of block requests
      for (let i = currentBlock; i >= batchEnd && transactions.length < limit; i--) {
        blockPromises.push(
          this.provider.getBlock(i, true).catch(err => {
            this.logger.warn(`Error fetching block ${i}:`, err.message);
            return null;
          })
        );
      }
      
      // Wait for batch to complete
      const blocks = await Promise.all(blockPromises);
      blocksChecked += blocks.length;
      
      // Process blocks
      for (const block of blocks) {
        if (!block || !block.transactions) continue;
        
        for (const tx of block.transactions) {
          if (transactions.length >= limit) break;
          
          if (typeof tx === "object" && tx !== null) {
            const txObj = tx as ethers.TransactionResponse;
            const fromMatch = txObj.from?.toLowerCase() === addressLower;
            const toMatch = txObj.to?.toLowerCase() === addressLower;
            
            if (fromMatch || toMatch) {
              try {
                // Try to get receipt, but don't wait too long
                const receipt = await Promise.race([
                  this.provider.getTransactionReceipt(txObj.hash),
                  new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000))
                ]) as any;
                
                transactions.push({
                  hash: txObj.hash,
                  from: txObj.from,
                  to: txObj.to || "",
                  value: ethers.formatEther(txObj.value || 0),
                  blockNumber: BigInt(txObj.blockNumber || 0),
                  gasUsed: receipt ? BigInt(receipt.gasUsed.toString()) : null,
                  gasPrice: txObj.gasPrice ? BigInt(txObj.gasPrice.toString()) : null,
                  timestamp: block.timestamp ? new Date(block.timestamp * 1000) : new Date(),
                  status: receipt?.status === 1 ? "success" : receipt?.status === 0 ? "failed" : "unknown",
                });
              } catch (txError) {
                // If receipt fetch fails, still add transaction with basic info
                transactions.push({
                  hash: txObj.hash,
                  from: txObj.from,
                  to: txObj.to || "",
                  value: ethers.formatEther(txObj.value || 0),
                  blockNumber: BigInt(txObj.blockNumber || 0),
                  gasUsed: null,
                  gasPrice: txObj.gasPrice ? BigInt(txObj.gasPrice.toString()) : null,
                  timestamp: block.timestamp ? new Date(block.timestamp * 1000) : new Date(),
                  status: "unknown",
                });
              }
            }
          }
        }
      }
      
      // Log progress
      if (blocksChecked % 500 === 0) {
        this.logger.log(`Checked ${blocksChecked} blocks, found ${transactions.length} transactions so far`);
      }
      
      currentBlock = batchEnd - 1;
    }

    const elapsed = Date.now() - startTime;
    this.logger.log(`Fetched ${transactions.length} transactions in ${elapsed}ms (checked ${blocksChecked} blocks)`);
    
    if (transactions.length === 0) {
      this.logger.warn(`No transactions found for ${address} in the last ${blocksChecked} blocks.`);
    }
    
    return transactions.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async getTransactionByHash(hash: string, retries: number = 3): Promise<any> {
    for (let i = 0; i < retries; i++) {
      try {
        const [tx, receipt] = await Promise.all([
          this.provider.getTransaction(hash),
          this.provider.getTransactionReceipt(hash).catch(() => null),
        ]);

        if (!tx) {
          throw new Error("Transaction not found");
        }

        const block = await this.provider.getBlock(tx.blockNumber || 0).catch(() => null);
        const currentBlock = await this.provider.getBlockNumber();

        return {
          hash: tx.hash,
          from: tx.from,
          to: tx.to || "",
          value: ethers.formatEther(tx.value || 0),
          blockNumber: BigInt(tx.blockNumber || 0),
          blockHash: receipt?.blockHash || "",
          gasUsed: receipt ? BigInt(receipt.gasUsed.toString()) : null,
          gasPrice: tx.gasPrice ? BigInt(tx.gasPrice.toString()) : null,
          nonce: tx.nonce,
          transactionIndex: receipt?.index || 0,
          timestamp: block?.timestamp ? new Date(block.timestamp * 1000) : new Date(),
          status: receipt?.status === 1 ? "success" : "failed",
          confirmations: tx.blockNumber ? currentBlock - tx.blockNumber + 1 : 0,
        };
      } catch (error) {
        if (i === retries - 1) {
          this.logger.error(`Error fetching transaction ${hash}:`, error);
          throw new Error(`Failed to fetch transaction: ${error.message}`);
        }
        await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
      }
    }
    throw new Error("Failed to fetch transaction after retries");
  }

  getProvider(): ethers.JsonRpcProvider {
    return this.provider;
  }
}

