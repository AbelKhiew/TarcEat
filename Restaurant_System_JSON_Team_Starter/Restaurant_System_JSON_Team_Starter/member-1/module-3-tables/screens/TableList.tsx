import Link from 'next/link';
import AddTableForm from './AddTableForm';
import TableOccupancyGrid, { type TableOccupancy } from './TableOccupancyGrid';
import { listRestaurantOrders } from '@/member-2/module-4-orders/functions/listRestaurantOrders';
import { getSession } from '@/shared/auth/getSession';
import { listMyRestaurants } from '@/member-1/module-1-onboarding/functions/listMyRestaurants';
import { listTables } from '../functions/listTables';
import { getCurrentTableVisit } from '../functions/getCurrentTableVisit';

export default async function TableList() {
  const [session, restaurants] = await Promise.all([getSession(), listMyRestaurants()]);
  if (!restaurants.ok) return <p className="notice notice-error">{restaurants.error.message}</p>;
  const restaurant = restaurants.data.find(row => session.ok && row.id === session.data.selectedRestaurantId);
  if (!restaurant) return <Link className="button button-secondary" href="/owner/restaurants">Select a restaurant first</Link>;
  const response = await listTables(restaurant.id);
  if (!response.ok) return <p className="notice notice-error">{response.error.message}</p>;

  const rows = await Promise.all(response.data.map(async table => ({
    table,
    visit: await getCurrentTableVisit(table.id),
  })));
  const orders = await listRestaurantOrders(restaurant.id);
  const occupancy: TableOccupancy[] = rows.map(({ table, visit }) => {
    const active = visit.ok ? visit.data : null;
    const remaining = orders.ok && active ? orders.data.filter(order => order.visitId === active.id && order.status !== 'cancelled') : [];
    const ready = remaining.length > 0 && remaining.every(order => order.status === 'ready' && order.cancellationStatus !== 'requested');
    return {
      id: table.id,
      number: table.tableNumber,
      visitId: active?.id ?? null,
      status: !visit.ok || (active && !orders.ok) ? 'Status unavailable' : !active ? 'Available' : ready ? 'Ready for payment' : 'Orders in progress',
    };
  });

  const editable = restaurant.status !== 'archived';
  return (
    <div className="stack">
      <h1>Tables at {restaurant.name}</h1>
      <TableOccupancyGrid tables={occupancy} />
      {editable ? (
        <AddTableForm restaurantId={restaurant.id} currentCount={rows.length} />
      ) : (
        rows.length > 0 && (
          <div className="actions-row">
            <Link className="button button-secondary" href="/owner/tables/print">View table QR code</Link>
          </div>
        )
      )}
      {rows.length === 0 && <p className="muted">No tables yet.</p>}
    </div>
  );
}
