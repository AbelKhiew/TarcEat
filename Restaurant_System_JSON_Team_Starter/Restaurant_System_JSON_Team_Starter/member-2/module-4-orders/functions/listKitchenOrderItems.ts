"use server";
import { store } from '@/shared/storage';
import { ownedRestaurant, result, RuleError } from '@/shared/auth/permissions';
import { getOrderOrError } from '@/member-2/internal/rules';
import type { ID, OrderItem, ServiceResult } from '@/shared/types';

export async function listKitchenOrderItems(
  restaurantId: ID,
  orderId: ID,
): Promise<ServiceResult<Pick<OrderItem, 'id' | 'itemName' | 'quantity' | 'note'>[]>> {
  return result(async () => {
    await ownedRestaurant(restaurantId);
    const order = await getOrderOrError(orderId);
    if (order.restaurantId !== restaurantId) throw new RuleError('Order does not belong to this restaurant.');
    const items = await store.list('orderItems', { orderId: order.id });
    return items.map(({ id, itemName, quantity, note }) => ({ id, itemName, quantity, note }));
  });
}
