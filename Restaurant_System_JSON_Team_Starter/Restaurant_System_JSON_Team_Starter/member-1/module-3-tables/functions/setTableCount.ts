'use server';
import { randomUUID } from 'node:crypto';
import { store } from '@/shared/storage';
import { serializeChanges } from '@/shared/storage/serializeChanges';
import { ownedRestaurant, result, RuleError } from '@/shared/auth/permissions';
import { integer } from '@/member-1/validation';
import type * as T from '@/shared/types';

export async function setTableCount(restaurantId: T.ID, totalCount: number): Promise<T.ServiceResult<T.RestaurantTable[]>> {
  return result(() => serializeChanges(async () => {
    const restaurant = await ownedRestaurant(restaurantId);
    if (restaurant.status === 'archived') throw new RuleError('This restaurant is archived.');
    const target = integer(totalCount, 'Total number of tables', 0, 999);
    const current = (await store.list('tables', { restaurantId })).sort((a, b) => a.tableNumber - b.tableNumber);

    if (target === current.length) return current;

    if (target > current.length) {
      const toAdd = target - current.length;
      const start = current.length ? current[current.length - 1].tableNumber + 1 : 1;
      if (start + toAdd - 1 > 999) throw new RuleError('Table numbers cannot exceed 999.');
      const created = Array.from({ length: toAdd }, (_, index) => ({
        id: randomUUID(),
        restaurantId,
        tableNumber: start + index,
        qrToken: randomUUID(),
      }));
      await store.createMany('tables', created);
      return [...current, ...created];
    }

    const toRemoveCount = current.length - target;
    const candidates = [...current].reverse().slice(0, toRemoveCount);
    for (const table of candidates) {
      const [visits, carts] = await Promise.all([
        store.list('visits', { tableId: table.id }),
        store.list('carts', { tableToken: table.qrToken }),
      ]);
      if (visits.length || carts.length) {
        throw new RuleError(`Cannot reduce tables: Table ${table.tableNumber} has visits or an active cart.`);
      }
    }
    for (const table of candidates) {
      await store.remove('tables', table.id);
    }
    return current.slice(0, target);
  }));
}
