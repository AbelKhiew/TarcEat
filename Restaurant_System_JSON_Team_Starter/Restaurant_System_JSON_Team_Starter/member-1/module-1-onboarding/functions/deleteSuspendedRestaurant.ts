'use server';
import { store } from '@/shared/storage';
import { serializeChanges } from '@/shared/storage/serializeChanges';
import { ownedRestaurant, result, RuleError } from '@/shared/auth/permissions';
import type * as T from '@/shared/types';

export async function deleteSuspendedRestaurant(restaurantId: T.ID): Promise<T.ServiceResult<null>> {
  return result(() => serializeChanges(async () => {
    const restaurant = await ownedRestaurant(restaurantId);
    if (restaurant.status !== 'suspended') {
      throw new RuleError('Only your suspended restaurants can be deleted.');
    }
    await store.update('restaurants', restaurantId, { status: 'archived', isOpen: false });
    return null;
  }));
}
