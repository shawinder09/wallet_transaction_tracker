import { Module } from "@nestjs/common";
import { WalletController } from "./wallet.controller";
import { WalletService } from "./wallet.service";
import { EthereumService } from "./ethereum.service";

@Module({
  controllers: [WalletController],
  providers: [WalletService, EthereumService],
  exports: [WalletService, EthereumService],
})
export class WalletModule {}

