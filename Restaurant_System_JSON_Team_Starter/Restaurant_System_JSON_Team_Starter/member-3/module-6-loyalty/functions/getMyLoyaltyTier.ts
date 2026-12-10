'use server';

import { requireRole, result } from '@/shared/auth/permissions';
import { store } from '@/shared/storage';

export async function getMyLoyaltyTier() {
  return result(async () => {
    const customerId = await requireRole('customer');
    const orders = await store.list('orders', { customerId, status: 'completed', paymentStatus: 'paid' });
    const completedSpendSen = orders.reduce((sum, order) => sum + order.totalSen, 0);

    if (completedSpendSen >= 30_000) {
      return { name: 'Gold', completedSpendSen, discountPercent: 10, nextTierSen: null };
    }
    if (completedSpendSen >= 10_000) {
      return { name: 'Silver', completedSpendSen, discountPercent: 5, nextTierSen: 30_000 };
    }
    return { name: 'Bronze', completedSpendSen, discountPercent: 0, nextTierSen: 10_000 };
  });
}
