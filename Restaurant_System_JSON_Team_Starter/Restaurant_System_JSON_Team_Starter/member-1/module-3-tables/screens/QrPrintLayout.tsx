'use client';

import Link from 'next/link';
import TableQrCard from './TableQrCard';

export default function QrPrintLayout({ tables }: { tables: { number: number; url: string }[] }) {
  return <section className="stack">
    <style>{'@media print { .qr-print-controls { display: none; } .qr-print-card { break-inside: avoid; } }'}</style>
    <div className="member-nav qr-print-controls">
      <Link href="/owner#tables">Back to tables</Link>
      <button className="button" onClick={() => window.print()}>Print QR codes</button>
    </div>
    <h1>Table QR codes</h1>
    <div className="grid">{tables.map(table => <div key={table.number} className="panel qr-print-card">
      <h2>Table {table.number}</h2><TableQrCard {...table} />
    </div>)}</div>
  </section>;
}
