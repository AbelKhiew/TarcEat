'use server';

import { randomUUID } from 'node:crypto';
import { requireRole, result, RuleError } from '@/shared/auth/permissions';
import { store } from '@/shared/storage';
import { serializeMemberTwo } from '@/member-2/internal/serialize';
import type * as T from '@/shared/types';

export async function claimPlatformVoucher(voucherId: T.ID): Promise<T.ServiceResult<T.CustomerVoucher>> {
  return result(async () => {
    const customerId = await requireRole('customer');
    // Share the order completion queue so local points mutations cannot race.
    return serializeMemberTwo(async () => {
      const [voucher, claims, ledger, accounts] = await Promise.all([
        store.get('vouchers', voucherId),
        store.list('customerVouchers', { customerId, voucherId }),
        store.list('loyaltyTransactions', { customerId }),
        store.list('loyaltyAccounts', { customerId }),
      ]);
      if (!voucher || voucher.restaurantId !== null || !voucher.claimEnabled || !voucher.isUsable ||
          voucher.archivedAt || !(Date.parse(voucher.expiresAt) > Date.now())) {
        throw new RuleError('This offer is unavailable.');
      }
      if (claims.some(claim => claim.status === 'usable' && claim.usesCount < claim.useLimit)) {
        throw new RuleError('You already have a usable claim for this offer.');
      }
      const balance = ledger.reduce((total, entry) => total + entry.pointsDelta, 0);
      if (balance < voucher.pointsCost) throw new RuleError('You do not have enough points.');
      const claimedAt = new Date().toISOString();
      const claim = await store.create('customerVouchers', {
        id: randomUUID(), customerId, voucherId, claimedAt, pointsSpent: voucher.pointsCost,
        useLimit: voucher.usesPerClaim, usesCount: 0, status: 'usable',
      });
      const transactionId = randomUUID();
      try {
        await store.create('loyaltyTransactions', {
          id: transactionId, customerId, orderId: null, customerVoucherId: claim.id,
          type: 'voucher_claim', pointsDelta: -voucher.pointsCost, createdAt: claimedAt,
        });
        if (accounts[0]) {
          await store.update('loyaltyAccounts', accounts[0].id, { pointsBalance: balance - voucher.pointsCost });
        }
      } catch (error) {
        // Compensate for a failed write in the local JSON prototype.
        await store.remove('loyaltyTransactions', transactionId);
        await store.remove('customerVouchers', claim.id);
        throw error;
      }
      return claim;
    });
  });
}
