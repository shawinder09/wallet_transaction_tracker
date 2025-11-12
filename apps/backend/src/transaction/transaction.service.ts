import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { EthereumService } from "../wallet/ethereum.service";
import { WalletService } from "../wallet/wallet.service";

@Injectable()
export class TransactionService {
  private readonly logger = new Logger(TransactionService.name);

  constructor(
    private prisma: PrismaService,
    private ethereumService: EthereumService,
    private walletService: WalletService
  ) {}

  async getTransactions(
    address: string,
    type: "all" | "sent" | "received" = "all",
    limit: number = 20
  ) {
    // First, try to get from cache
    let whereClause: any = {
      OR: [{ fromAddress: address.toLowerCase() }, { toAddress: address.toLowerCase() }],
    };

    if (type === "sent") {
      whereClause = { fromAddress: address.toLowerCase() };
    } else if (type === "received") {
      whereClause = { toAddress: address.toLowerCase() };
    }

    const cachedTransactions = await this.prisma.transaction.findMany({
      where: whereClause,
      orderBy: { timestamp: "desc" },
      take: limit,
    });

    // If we have cached transactions, return them immediately
    if (cachedTransactions.length > 0) {
      this.logger.log(`Returning ${cachedTransactions.length} cached transactions for ${address}`);
      return {
        transactions: cachedTransactions.map(this.formatTransaction),
        synced: 0,
        total: cachedTransactions.length,
      };
    }

    // If no cached transactions, return empty array immediately instead of blocking
    // User can manually sync if needed
    this.logger.log(`No cached transactions found for ${address}, returning empty array`);
    return {
      transactions: [],
      synced: 0,
      total: 0,
    };
  }

  async getTransactionByHash(hash: string) {
    this.logger.log(`getTransactionByHash called with hash: ${hash}, type: ${typeof hash}`);
    
    if (!hash || hash === 'undefined' || hash === 'null') {
      this.logger.error(`Invalid hash parameter: ${hash}`);
      throw new Error("Transaction hash is required");
    }
    
    // Normalize hash
    const normalizedHash = hash.toLowerCase().startsWith('0x') ? hash.toLowerCase() : `0x${hash.toLowerCase()}`;
    this.logger.log(`Normalized hash: ${normalizedHash}`);
    
    // Try cache first
    try {
      const cached = await this.prisma.transaction.findUnique({
        where: { hash: normalizedHash },
      });

      if (cached) {
        this.logger.log(`Found cached transaction: ${normalizedHash}`);
        return this.formatTransactionDetail(cached);
      } else {
        this.logger.log(`No cached transaction found for: ${normalizedHash}`);
      }
    } catch (cacheError: any) {
      this.logger.warn(`Cache lookup failed for ${normalizedHash}:`, cacheError?.message || cacheError);
    }

    // Fetch from blockchain
    try {
      this.logger.log(`Fetching transaction from blockchain: ${normalizedHash}`);
      const tx = await this.ethereumService.getTransactionByHash(normalizedHash);
      
      if (!tx || !tx.hash) {
        throw new Error("Transaction not found on blockchain");
      }
      
      // Cache it
      await this.cacheTransaction(tx);

      return {
        id: "",
        hash: tx.hash,
        fromAddress: tx.from,
        toAddress: tx.to,
        amount: tx.value,
        blockNumber: tx.blockNumber.toString(),
        blockHash: tx.blockHash,
        gasUsed: tx.gasUsed?.toString() || null,
        gasPrice: tx.gasPrice?.toString() || null,
        nonce: tx.nonce,
        transactionIndex: tx.transactionIndex,
        timestamp: tx.timestamp.toISOString(),
        status: tx.status,
        confirmations: tx.confirmations,
      };
    } catch (error: any) {
      this.logger.error(`Error fetching transaction ${normalizedHash}:`, error?.message || error);
      throw error;
    }
  }

  async syncTransactions(
    address: string,
    limit: number = 20,
    type: "all" | "sent" | "received" = "all"
  ) {
    try {
      // Get or create wallet
      await this.walletService.getOrCreateWallet(address);

      // Fetch from blockchain
      const transactions = await this.ethereumService.getTransactionHistory(
        address,
        limit * 2 // Fetch more to filter
      );

      // Filter by type
      let filtered = transactions;
      if (type === "sent") {
        filtered = transactions.filter(
          (tx) => tx.from.toLowerCase() === address.toLowerCase()
        );
      } else if (type === "received") {
        filtered = transactions.filter(
          (tx) => tx.to.toLowerCase() === address.toLowerCase()
        );
      }

      // Cache transactions
      const wallet = await this.walletService.getOrCreateWallet(address);
      let synced = 0;

      for (const tx of filtered.slice(0, limit)) {
        try {
          await this.prisma.transaction.upsert({
            where: { hash: tx.hash },
            update: {},
            create: {
              hash: tx.hash,
              fromAddress: tx.from.toLowerCase(),
              toAddress: tx.to.toLowerCase(),
              amount: tx.value,
              blockNumber: tx.blockNumber,
              gasUsed: tx.gasUsed,
              gasPrice: tx.gasPrice,
              timestamp: tx.timestamp,
              status: tx.status,
              walletId: wallet.id,
            },
          });
          synced++;
        } catch (error) {
          this.logger.warn(`Failed to cache transaction ${tx.hash}:`, error);
        }
      }

      // Return cached transactions
      let whereClause: any = {
        OR: [{ fromAddress: address.toLowerCase() }, { toAddress: address.toLowerCase() }],
      };

      if (type === "sent") {
        whereClause = { fromAddress: address.toLowerCase() };
      } else if (type === "received") {
        whereClause = { toAddress: address.toLowerCase() };
      }

      const cached = await this.prisma.transaction.findMany({
        where: whereClause,
        orderBy: { timestamp: "desc" },
        take: limit,
      });

      return {
        transactions: cached.map(this.formatTransaction),
        synced,
        total: filtered.length,
      };
    } catch (error) {
      this.logger.error(`Error syncing transactions for ${address}:`, error);
      throw error;
    }
  }

  private async cacheTransaction(tx: any) {
    try {
      if (!tx || !tx.hash) {
        this.logger.warn(`Cannot cache transaction: missing hash`, tx);
        return;
      }
      
      await this.prisma.transaction.upsert({
        where: { hash: tx.hash.toLowerCase() },
        update: {},
        create: {
          hash: tx.hash.toLowerCase(),
          fromAddress: tx.from?.toLowerCase() || '',
          toAddress: tx.to?.toLowerCase() || '',
          amount: tx.value || '0',
          blockNumber: tx.blockNumber,
          gasUsed: tx.gasUsed,
          gasPrice: tx.gasPrice,
          timestamp: tx.timestamp,
          status: tx.status || 'unknown',
        },
      });
    } catch (error) {
      this.logger.warn(`Failed to cache transaction ${tx?.hash}:`, error);
    }
  }

  private formatTransaction(tx: any) {
    return {
      id: tx.id,
      hash: tx.hash,
      fromAddress: tx.fromAddress,
      toAddress: tx.toAddress,
      amount: tx.amount,
      blockNumber: tx.blockNumber.toString(),
      gasUsed: tx.gasUsed?.toString() || null,
      gasPrice: tx.gasPrice?.toString() || null,
      timestamp: tx.timestamp.toISOString(),
      status: tx.status,
    };
  }

  private formatTransactionDetail(tx: any) {
    return {
      id: tx.id,
      hash: tx.hash,
      fromAddress: tx.fromAddress,
      toAddress: tx.toAddress,
      amount: tx.amount,
      blockNumber: tx.blockNumber.toString(),
      gasUsed: tx.gasUsed?.toString() || null,
      gasPrice: tx.gasPrice?.toString() || null,
      timestamp: tx.timestamp.toISOString(),
      status: tx.status,
      blockHash: "",
      nonce: 0,
      transactionIndex: 0,
      confirmations: 0,
    };
  }
}

