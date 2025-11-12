import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { TransactionService } from "./transaction.service";
import { IsEthereumAddress, IsOptional, IsIn, IsNumberString } from "class-validator";

class AddressParam {
  @IsEthereumAddress()
  address: string;
}

// HashParam removed - using direct parameter extraction instead

class SyncBody {
  @IsEthereumAddress()
  address: string;

  @IsOptional()
  limit?: string | number;

  @IsOptional()
  @IsIn(["all", "sent", "received"])
  type?: "all" | "sent" | "received";
}

@Controller("api")
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Get("wallet/:address/transactions")
  async getTransactions(
    @Param() params: AddressParam,
    @Query("type") type?: "all" | "sent" | "received",
    @Query("limit") limit?: string
  ) {
    try {
      const limitNum = limit ? parseInt(limit, 10) : 20;
      const result = await this.transactionService.getTransactions(
        params.address,
        type || "all",
        limitNum
      );

      return result;
    } catch (error) {
      throw new HttpException(
        error.message || "Failed to fetch transactions",
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get("transaction/:hash")
  async getTransaction(@Param("hash") hash: string) {
    try {
      if (!hash) {
        throw new HttpException(
          "Transaction hash is required",
          HttpStatus.BAD_REQUEST
        );
      }
      return await this.transactionService.getTransactionByHash(hash);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        error.message || "Failed to fetch transaction",
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post("transactions/sync")
  async syncTransactions(@Body() body: SyncBody) {
    try {
      const limit = body.limit ? (typeof body.limit === 'string' ? parseInt(body.limit, 10) : body.limit) : 20;
      const result = await this.transactionService.syncTransactions(
        body.address,
        limit,
        body.type || "all"
      );
      return {
        synced: result.synced,
        total: result.total,
        transactions: result.transactions,
      };
    } catch (error) {
      throw new HttpException(
        error.message || "Failed to sync transactions",
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}

