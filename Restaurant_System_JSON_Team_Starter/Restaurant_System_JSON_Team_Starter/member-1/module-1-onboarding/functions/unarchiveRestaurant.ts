'use server';
import { store } from '@/shared/storage';
import { serializeChanges } from '@/shared/storage/serializeChanges';
import { requireRole, result, RuleError } from '@/shared/auth/permissions';
import type * as T from '@/shared/types';

export async function unarchiveRestaurant(restaurantId: T.ID): Promise<T.ServiceResult<T.Restaurant>> {
  return result(() => serializeChanges(async () => {
    await requireRole('root_admin');
    const restaurant = await store.get('restaurants', restaurantId);
    if (!restaurant) throw new RuleError('Restaurant not found.');
    if (restaurant.status !== 'archived') throw new RuleError('This restaurant is not archived.');
    return store.update('restaurants', restaurantId, { status: 'active', suspensionReason: null, isOpen: false });
  }));
}
