'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deleteTable } from '../functions/deleteTable';
import TableQrCard from './TableQrCard';
import './qrPrint.css';

export default function QrPrintLayout({ tables }: { tables: { id?: string; number: number; url: string }[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string }>();

  async function handleDelete(id: string, number: number) {
    if (busyId) return;
    if (!window.confirm(`Delete Table ${number}?`)) return;
    setBusyId(id);
    setFeedback(undefined);
    try {
      const response = await deleteTable(id);
      if (response.ok) {
        setFeedback({ ok: true, message: `Table ${number} deleted successfully.` });
        router.refresh();
      } else {
        setFeedback({ ok: false, message: response.error.message });
      }
    } catch {
      setFeedback({ ok: false, message: 'Failed to delete table. Please retry.' });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="stack">
      <div className="member-nav qr-print-controls">
        <Link className="button button-secondary" href="/owner#tables">Back to tables</Link>
        <button className="button" disabled={tables.length === 0} onClick={() => window.print()}>Print QR codes</button>
      </div>
      <h1>Table QR codes</h1>
      {feedback && (
        <p
          role={feedback.ok ? 'status' : 'alert'}
          className={feedback.ok ? 'notice notice-success qr-print-controls' : 'notice notice-error qr-print-controls'}
        >
          {feedback.message}
        </p>
      )}
      {tables.length === 0 && <p>No table QR codes are available to print.</p>}
      <div className="qr-print-grid">
        {tables.map(table => (
          <div key={table.id ?? table.number} className="panel stack qr-print-card">
            <h2>Table {table.number}</h2>
            <TableQrCard number={table.number} url={table.url} />
            {table.id && (
              <div className="qr-print-controls">
                <button
                  type="button"
                  className="button button-danger"
                  disabled={busyId === table.id}
                  onClick={() => void handleDelete(table.id!, table.number)}
                >
                  {busyId === table.id ? 'Deleting…' : 'Delete table'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
