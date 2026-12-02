import Link from 'next/link';

export interface TableOccupancy {
  id: string;
  number: number;
  visitId: string | null;
  status: 'Available' | 'Orders in progress' | 'Ready for payment' | 'Status unavailable';
}

const statusClass = {
  Available: '',
  'Orders in progress': 'notice-error',
  'Ready for payment': 'notice-warning',
  'Status unavailable': 'panel',
};

export default function TableOccupancyGrid({ tables }: { tables: TableOccupancy[] }) {
  if (!tables.length) return null;
  return <section className="stack">
    <h2>Table occupancy</h2>
    <div className="grid">
      {tables.map(table => (
        <Link key={table.id} className={`notice table-bill-link ${statusClass[table.status]}`}
          href={'/owner/invoices?table=' + encodeURIComponent(table.id)}>
          <h3>Table {table.number}</h3>
          <p>{table.status}</p>
          <span>{table.visitId ? 'View bill' : 'Check bill'}</span>
        </Link>
      ))}
    </div>
  </section>;
}
