'use server';

import type * as T from '@/shared/types';
import { store } from '@/shared/storage';
import { result, requireRole } from '@/shared/auth/permissions';

export type OrderHistoryDetail = Pick<T.Order, 'id' | 'createdAt' | 'mode' | 'status' | 'totalSen'> & {
  restaurantName: string;
  imageUrl: string | null;
  items: Pick<T.OrderItem, 'itemName' | 'quantity'>[];
};

export async function getMyOrderHistoryDetails(): Promise<T.ServiceResult<OrderHistoryDetail[]>> {
  return result(async () => {
    const customerId = await requireRole('customer');
    const orders = (await store.list('orders', { customerId })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const restaurants = new Map(await Promise.all([...new Set(orders.map(o => o.restaurantId))].map(async id => [id, await store.get('restaurants', id)] as const)));
    return Promise.all(orders.map(async order => {
      const items = await store.list('orderItems', { orderId: order.id });
      const menuItem = items.length ? await store.get('menuItems', items[0].itemId) : null;
      return {
        id: order.id, createdAt: order.createdAt, mode: order.mode, status: order.status, totalSen: order.totalSen,
        restaurantName: restaurants.get(order.restaurantId)?.name ?? 'Restaurant unavailable',
        imageUrl: menuItem?.restaurantId === order.restaurantId ? menuItem.imageUrl : null,
        items: items.map(({ itemName, quantity }) => ({ itemName, quantity })),
      };
    }));
  });
}
