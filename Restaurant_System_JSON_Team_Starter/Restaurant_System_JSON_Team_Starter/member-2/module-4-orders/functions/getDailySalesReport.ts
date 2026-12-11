"use server";
import { store } from '@/shared/storage';
import { ownedRestaurant, result, RuleError } from '@/shared/auth/permissions';
import type { ID, PaymentRecord } from '@/shared/types';

export async function getDailySalesReport(restaurantId: ID, businessDate: string) {
  return result(async () => {
    const restaurant = await ownedRestaurant(restaurantId);
    if (typeof businessDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(businessDate)) {
      throw new RuleError('Enter a valid report date.');
    }
    const dateOnlyUtc = new Date(businessDate + 'T00:00:00Z');
    if (!Number.isFinite(dateOnlyUtc.valueOf()) || dateOnlyUtc.toISOString().slice(0, 10) !== businessDate) {
      throw new RuleError('Enter a valid report date.');
    }
    // This project uses one Malaysian business-day boundary for all stores (UTC+08:00).
    const start = Date.parse(businessDate + 'T00:00:00+08:00');
    const end = start + 24 * 60 * 60 * 1000;
    const onDay = (iso: string | null) => {
      const time = iso ? Date.parse(iso) : NaN;
      return time >= start && time < end;
    };
    const [orders, visits] = await Promise.all([
      store.list('orders', { restaurantId: restaurant.id }),
      store.list('visits', { restaurantId: restaurant.id }),
    ]);
    const placed = orders.filter(order => onDay(order.createdAt));
    // Payment ownership follows the linked order or table visit. Query only this store's
    // references, and count each payment row once even when its visit has several orders.
    const refs = [
      ...orders.filter(o => Date.parse(o.createdAt) < end).map(o => ({ orderId: o.id })),
      ...visits.filter(v => Date.parse(v.openedAt) < end).map(v => ({ visitId: v.id })),
    ];
    const payments = new Map<ID, PaymentRecord>();
    for (let i = 0; i < refs.length; i += 8) {
      const groups = await Promise.all(refs.slice(i, i + 8).map(ref => store.list('paymentRecords', ref)));
      for (const group of groups) {
        for (const payment of group) payments.set(payment.id, payment);
      }
    }
    const counter = { receivedSen: 0, refundedSen: 0, paymentCount: 0 };
    const simulated = { receivedSen: 0, refundedSen: 0, paymentCount: 0 };
    for (const payment of payments.values()) {
      if (payment.status === 'unpaid') continue;
      const totals = payment.isSimulated ? simulated : counter;
      if (onDay(payment.paidAt)) {
        totals.receivedSen += payment.amountSen;
        totals.paymentCount++;
      }
      if (payment.status === 'refunded' && onDay(payment.refundedAt)) totals.refundedSen += payment.amountSen;
    }
    return {
      businessDate, restaurantName: restaurant.name,
      ordersPlaced: placed.length,
      currentlyCompleted: placed.filter(order => order.status === 'completed').length,
      currentlyCancelled: placed.filter(order => order.status === 'cancelled').length,
      counter, simulated,
    };
  });
}
