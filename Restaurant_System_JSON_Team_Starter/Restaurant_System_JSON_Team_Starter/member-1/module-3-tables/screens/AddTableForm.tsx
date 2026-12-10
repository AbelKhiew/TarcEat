'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { setTableCount } from '../functions/setTableCount';

export default function AddTableForm({ restaurantId, currentCount }: {
  restaurantId: string;
  currentCount: number;
}) {
  const router = useRouter();
  const [count, setCount] = useState(String(currentCount));
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string }>();

  const parsedCount = Number.parseInt(count, 10);
  const validCount = Number.isFinite(parsedCount) ? Math.min(999, Math.max(0, parsedCount)) : 0;

  function stepCount(delta: number) {
    setCount(String(Math.min(999, Math.max(0, validCount + delta))));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    if (!Number.isInteger(parsedCount) || parsedCount < 0 || parsedCount > 999) {
      setFeedback({ ok: false, message: 'Enter a total number of tables between 0 and 999.' });
      return;
    }

    setPending(true);
    setFeedback(undefined);
    try {
      const response = await setTableCount(restaurantId, parsedCount);
      if (!response.ok) {
        setFeedback({ ok: false, message: response.error.message });
        return;
      }
      setFeedback({
        ok: true,
        message: `Total number of tables updated to ${response.data.length}.`,
      });
      setCount(String(response.data.length));
      router.refresh();
    } catch {
      setFeedback({ ok: false, message: 'The operation failed. Please retry.' });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel stack">
      <h2>Add Table</h2>
      <form className="stack" onSubmit={submit}>
        <div className="stack">
          <label htmlFor="total-table-count">Total Number of Table(s)</label>
          <div className="stepper">
            <button
              type="button"
              className="button button-secondary"
              aria-label="Decrease total number of tables"
              disabled={pending || validCount <= 0}
              onClick={() => stepCount(-1)}
            >
              -
            </button>
            <input
              id="total-table-count"
              className="field"
              type="number"
              min={0}
              max={200}
              value={count}
              onChange={event => setCount(event.target.value)}
              required
            />
            <button
              type="button"
              className="button button-secondary"
              aria-label="Increase total number of tables"
              disabled={pending || validCount >= 200}
              onClick={() => stepCount(1)}
            >
              +
            </button>
          </div>
          <span className="muted">Current tables: {currentCount}</span>
        </div>
        <div className="actions-row">
          <button className="button" disabled={pending}>
            {pending ? 'Please wait…' : 'Save Tables'}
          </button>
          {currentCount > 0 && (
            <Link className="button button-secondary" href="/owner/tables/print">
              View table / QR code
            </Link>
          )}
        </div>
        {feedback && (
          <p
            role={feedback.ok ? 'status' : 'alert'}
            className={feedback.ok ? 'notice notice-success' : 'notice notice-error'}
          >
            {feedback.message}
          </p>
        )}
      </form>
    </section>
  );
}
