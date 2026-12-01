'use server';

import type * as T from '@/shared/types';
import { store } from '@/shared/storage';
import { result, requireRole } from '@/shared/auth/permissions';

export async function getMyPoints(): Promise<T.ServiceResult<number>> {
  return result(async () => {
    const customerId = await requireRole('customer');
    // Display the saved balance. Transactions are the points history.
    const [account] = await store.list('loyaltyAccounts', { customerId });
    return account?.pointsBalance ?? 0;
  });
}