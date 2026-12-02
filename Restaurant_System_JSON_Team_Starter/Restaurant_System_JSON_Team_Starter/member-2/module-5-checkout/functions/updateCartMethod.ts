'use server';

import { store } from '@/shared/storage';
import { result, RuleError } from '@/shared/auth/permissions';
import { eligibleRestaurant, getCartAccess, now } from '@/member-2/internal/rules';
import { serializeMemberTwo } from '@/member-2/internal/serialize';
import type { Cart, OrderMode, ServiceResult } from '@/shared/types';

export async function updateCartMethod(cartId: string, mode: OrderMode, tableToken: string | null): Promise<ServiceResult<Cart>> {
  return result(() => serializeMemberTwo(async () => {
    if (!['dine_in', 'pickup', 'delivery'].includes(mode)) throw new RuleError('Choose an order method.');
    const cart = await getCartAccess(cartId);
    await eligibleRestaurant(cart.restaurantId);
    let verifiedToken: string | null = null;
    if (mode === 'dine_in') {
      const token = typeof tableToken === 'string' ? tableToken.trim() : '';
      if (!token || token.length > 200) throw new RuleError('Scan a valid table QR code first.');
      const [table] = await store.list('tables', { restaurantId: cart.restaurantId, qrToken: token });
      if (!table) throw new RuleError('Scan a valid table QR code first.');
      verifiedToken = table.qrToken;
    }
    return store.update('carts', cart.id, { mode, tableToken: verifiedToken, updatedAt: now() });
  }));
}
