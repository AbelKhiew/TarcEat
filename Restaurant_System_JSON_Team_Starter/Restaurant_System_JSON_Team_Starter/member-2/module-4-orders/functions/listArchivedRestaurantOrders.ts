"use server";
import { store } from '@/shared/storage';
import { ownedRestaurant, result } from '@/shared/auth/permissions';
import type { ID, Order, ServiceResult } from '@/shared/types';

export async function listArchivedRestaurantOrders(
  restaurantId: ID,
): Promise<ServiceResult<(Pick<Order, 'id' | 'mode' | 'status' | 'totalSen'> & { archivedAt: string })[]>> {
  return result(async () => {
    await ownedRestaurant(restaurantId);
    const orders = await store.list('orders', { restaurantId });
    return orders.flatMap(({ id, mode, status, totalSen, archivedAt }) =>
      archivedAt ? [{ id, mode, status, totalSen, archivedAt }] : [],
    ).sort((a, b) => b.archivedAt.localeCompare(a.archivedAt));
  });
}
