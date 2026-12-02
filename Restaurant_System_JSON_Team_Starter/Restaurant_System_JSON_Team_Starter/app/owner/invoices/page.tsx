import { redirect } from 'next/navigation';
import { getSession } from '@/shared/auth/getSession';
import { getCurrentTableVisit } from '@/member-1/module-3-tables/functions/getCurrentTableVisit';
import { listTables } from '@/member-1/module-3-tables/functions/listTables';
import TableInvoice from '@/member-2/module-4-orders/screens/TableInvoice';
import { getTableInvoice } from '@/member-2/module-4-orders/functions/getTableInvoice';
import type { TableInvoice as Invoice } from '@/shared/types';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ table?: string; visit?: string }> }) {
  const [session, { table, visit }] = await Promise.all([getSession(), searchParams]);
  if (!session.ok || session.data.role !== 'owner') redirect('/login');

  const restaurantId = session.data.selectedRestaurantId;
  const linkedBill = table !== undefined || visit !== undefined;
  let tableNumber: number | undefined;
  let visitId = typeof visit === 'string' ? visit.trim() : '';
  let message = '';
  let invoice: Invoice | null = null;

  if (table !== undefined) {
    const tableId = typeof table === 'string' ? table.trim() : '';
    visitId = '';
    if (!tableId || tableId.length > 200) {
      message = 'Choose a valid table.';
    } else if (!restaurantId) {
      message = 'Select a restaurant first.';
    } else {
      const tables = await listTables(restaurantId);
      const selected = tables.ok ? tables.data.find(row => row.id === tableId) : null;
      if (!tables.ok) {
        message = tables.error.message;
      } else if (!selected) {
        message = 'Table not found in the selected restaurant.';
      } else {
        tableNumber = selected.tableNumber;
        const current = await getCurrentTableVisit(selected.id);
        if (!current.ok) message = current.error.message;
        else if (current.data) visitId = current.data.id;
        else message = 'There is no current bill for this table.';
      }
    }
  }
  if (visitId) {
    const response = await getTableInvoice('', visitId);
    if (response.ok) invoice = response.data;
    else message = response.error.message;
  }

  return <main className="page">
    <TableInvoice key={invoice?.visit.id ?? (tableNumber ? `table-${tableNumber}` : 'manual')}
      initialInvoice={invoice}
      initialMessage={message || (linkedBill && !invoice ? 'Choose a valid table invoice.' : '')}
      tableNumber={tableNumber}
      allowPayment
      allowTokenLookup={!linkedBill}
    />
  </main>;
}
