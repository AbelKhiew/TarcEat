"use server";
import { randomUUID } from 'node:crypto';
import { store } from '@/shared/storage';
import { result, RuleError } from '@/shared/auth/permissions';
import { readSession } from '@/shared/auth/devSession';
import { eligibleRestaurant, now, requireText } from '@/member-2/internal/rules';
import type * as T from '@/shared/types';
export async function createCart(input: T.CartInput): Promise<T.ServiceResult<T.Cart>> {
  return result(async () => {
    if (!input || !['dine_in', 'pickup', 'delivery'].includes(input.mode) || typeof input.restaurantId !== 'string')
      throw new RuleError('Select a restaurant and order method.');
    const restaurantId = requireText(input.restaurantId, 'Restaurant ID', 200);
    await eligibleRestaurant(restaurantId);
    let tableToken: string | null = null;
    if (input.mode === 'dine_in') {
      const token = requireText(input.tableToken, 'Table QR token', 200);
      const [table] = await store.list('tables', { restaurantId, qrToken: token });
      if (!table) throw new RuleError('Scan a valid table QR code first.');
      tableToken = table.qrToken;
    }
    const session = await readSession();
    if (session.role === 'owner' || session.role === 'root_admin') throw new RuleError('Use a customer account or guest checkout.');
    return store.create('carts', { id: randomUUID(), customerId: session.role === 'customer' ? session.profileId : null,
      restaurantId, mode: input.mode, tableToken,
      lines: [], updatedAt: now() });
  });
}
