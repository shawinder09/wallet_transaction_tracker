import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { EthereumService } from "./ethereum.service";

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(
    private prisma: PrismaService,
    private ethereumService: EthereumService
  ) {}

  async getBalance(address: string): Promise<string> {
    return this.ethereumService.getBalance(address);
  }

  async getOrCreateWallet(address: string) {
    return this.prisma.wallet.upsert({
      where: { address },
      update: {},
      create: { address },
    });
  }
}

