import { Global, Module } from '@nestjs/common';
import { TenantContextGuard } from './tenant-context.guard';
import { APP_GUARD } from '@nestjs/core';

@Global()
@Module({
  providers: [
    TenantContextGuard,
    { provide: APP_GUARD, useClass: TenantContextGuard },
  ],
  exports: [TenantContextGuard],
})
export class SecurityModule {}