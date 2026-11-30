import ActionForm from '@/member-1/screens/ActionForm';
import { finishTableVisit } from '@/member-2/module-4-orders/functions/finishTableVisit';

export interface TableOccupancy {
  id: string;
  number: number;
  visitId: string | null;
  status: 'Available' | 'Orders in progress' | 'Ready for payment' | 'Status unavailable';
}

export default function TableOccupancyGrid({ tables }: { tables: TableOccupancy[] }) {
  if (!tables.length) return null;
  return <section className="stack"><h2>Table occupancy</h2><div className="grid">
    {tables.map(table => <article key={table.id} className={`notice ${table.status === 'Ready for payment' ? 'notice-warning' : table.status === 'Orders in progress' ? 'notice-error' : table.status === 'Status unavailable' ? 'panel' : ''}`}>
      <h3>Table {table.number}</h3><p>{table.status}</p>
      {/* Order fulfilment owns payment, receipt creation and award of points. */}
      {table.visitId && table.status === 'Ready for payment' && <ActionForm label="Finish / Paid" run={finishTableVisit.bind(null, table.visitId)} />}
    </article>)}
  </div></section>;
}
