"use server";
import { store } from '@/shared/storage';
import { ownedRestaurant, result, RuleError } from '@/shared/auth/permissions';
import { readSession } from '@/shared/auth/devSession';
import { requireText } from '@/member-2/internal/rules';
import type * as T from '@/shared/types';
export async function getTableInvoice(tableToken: string, visitId?: string): Promise<T.ServiceResult<T.TableInvoice>> {
  return result(async () => {
    const visit = await (async () => {
      // Kitchen links already know the visit. Verify ownership before loading its bill.
      if (visitId !== undefined) {
        const selectedVisit = await store.get('visits', requireText(visitId, 'Visit ID', 200));
        if (!selectedVisit) throw new RuleError('Table visit not found.');
        await ownedRestaurant(selectedVisit.restaurantId);
        return selectedVisit;
      }

      const [table] = await store.list('tables', { qrToken: requireText(tableToken, 'Table QR token', 200) });
      if (!table) throw new RuleError('Table QR code not found.');
      const restaurant = await store.get('restaurants', table.restaurantId);
      const session = await readSession();
      if (restaurant?.status === 'archived' || (session.role === 'owner' && restaurant?.ownerId !== session.profileId))
        throw new RuleError('Cannot access this table invoice.');
      const [openVisit] = await store.list('visits', { tableId: table.id, status: 'open' });
      return openVisit;
    })();
    if (!visit || visit.status !== 'open') throw new RuleError('There is no current bill for this table.');
    const orders = (await store.list('orders', { visitId: visit.id })).filter(o => o.status !== 'cancelled');
    const items = (await store.list('orderItems')).filter(row => orders.some(order => order.id === row.orderId));
    const sum = (field: 'subtotalSen'|'discountSen'|'taxSen'|'deliveryFeeSen'|'totalSen') => orders.reduce((n, o) => n + o[field], 0);
    return { visit, orders, items, subtotalSen: sum('subtotalSen'), discountSen: sum('discountSen'),
      taxSen: sum('taxSen'), deliveryFeeSen: sum('deliveryFeeSen'), totalSen: sum('totalSen') };
  });
}