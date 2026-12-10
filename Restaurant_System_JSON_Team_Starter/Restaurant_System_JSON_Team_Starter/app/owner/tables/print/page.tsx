import { redirect } from 'next/navigation';
import { getSession } from '@/shared/auth/getSession';
import { listTables } from '@/member-1/module-3-tables/functions/listTables';
import { getTableQrUrl } from '@/member-1/module-3-tables/functions/getTableQrUrl';
import QrPrintLayout from '@/member-1/module-3-tables/screens/QrPrintLayout';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const session = await getSession();
  if (!session.ok || session.data.role !== 'owner') redirect('/login');
  if (!session.data.selectedRestaurantId) redirect('/owner#restaurants');
  const result = await listTables(session.data.selectedRestaurantId);
  if (!result.ok) return <main className="page"><p role="alert">{result.error.message}</p></main>;
  const urls = await Promise.all(result.data.map(async table => ({
    id: table.id, number: table.tableNumber, url: await getTableQrUrl(table.id),
  })));
  return <main className="page">
    <QrPrintLayout tables={urls.flatMap(row => row.url.ok ? [{ id: row.id, number: row.number, url: row.url.data }] : [])} />
    {urls.some(row => !row.url.ok) && <p role="alert">Some QR codes could not be loaded.</p>}
  </main>;
}
