import { Controller, Get, Param, HttpException, HttpStatus } from "@nestjs/common";
import { WalletService } from "./wallet.service";
import { IsEthereumAddress } from "class-validator";

class AddressParam {
  @IsEthereumAddress()
  address: string;
}

@Controller("api/wallet")
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get(":address/balance")
  async getBalance(@Param() params: AddressParam) {
    try {
      const balance = await this.walletService.getBalance(params.address);
      return {
        address: params.address,
        balance,
      };
    } catch (error) {
      throw new HttpException(
        error.message || "Failed to fetch balance",
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}

