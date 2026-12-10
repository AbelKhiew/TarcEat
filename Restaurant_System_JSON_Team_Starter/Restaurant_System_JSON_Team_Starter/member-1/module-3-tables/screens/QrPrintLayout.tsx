'use client';

import Link from 'next/link';
import TableQrCard from './TableQrCard';
import './qrPrint.css';

export default function QrPrintLayout({ tables }: { tables: { number: number; url: string }[] }) {
  return <section className="stack">
    <div className="member-nav qr-print-controls">
      <Link className="button button-secondary" href="/owner#tables">Back to tables</Link>
      <button className="button" disabled={tables.length === 0} onClick={() => window.print()}>Print QR codes</button>
    </div>
    <h1>Table QR codes</h1>
    {tables.length === 0 && <p>No table QR codes are available to print.</p>}
    <div className="qr-print-grid">{tables.map(table => <div key={table.number} className="panel qr-print-card">
      <h2>Table {table.number}</h2><TableQrCard {...table} />
    </div>)}</div>
  </section>;
}
