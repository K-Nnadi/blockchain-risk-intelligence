import { Module } from '@nestjs/common';
import { EtherscanProvider } from './providers/etherscan.provider';
import { BLOCKCHAIN_PROVIDER } from './blockchain-provider.interface';

@Module({
  providers: [
    EtherscanProvider,
    { provide: BLOCKCHAIN_PROVIDER, useExisting: EtherscanProvider },
  ],
  exports: [BLOCKCHAIN_PROVIDER, EtherscanProvider],
})
export class BlockchainProviderModule {}
