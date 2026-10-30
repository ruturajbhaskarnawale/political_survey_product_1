import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { UserRole } from '../enums/user-role.enum';

export interface UserContext {
  user_id: string;
  tenant_id: string;
  role: UserRole;
  email: string;
}

export type CurrentUserContext = UserContext;

@Injectable()
export class TenantContextService {
  private static asyncLocalStorage = new AsyncLocalStorage<UserContext>();
  private currentTenantId?: string;

  setTenantId(tenantId: string): void {
    this.currentTenantId = tenantId;
  }

  runWithContext<R>(context: UserContext, fn: () => R): R {
    this.currentTenantId = context.tenant_id;
    return TenantContextService.asyncLocalStorage.run(context, fn);
  }

  getContext(): UserContext | undefined {
    return TenantContextService.asyncLocalStorage.getStore();
  }

  getTenantId(): string {
    const ctx = this.getContext();
    if (ctx && ctx.tenant_id) {
      return ctx.tenant_id;
    }
    if (this.currentTenantId) {
      return this.currentTenantId;
    }
    throw new Error('Tenant context missing or unauthenticated');
  }
}
