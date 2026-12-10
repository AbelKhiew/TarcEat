import Link from 'next/link';
import ActionForm from '@/member-1/screens/ActionForm';
import { cancelPendingApplication } from '../functions/cancelPendingApplication';
import { deleteRejectedApplication } from '../functions/deleteRejectedApplication';
import { listMyApplications } from '../functions/listMyApplications';

export default async function ApplicationHistoryList() {
  const response = await listMyApplications();
  if (!response.ok) {
    return (
      <section className="panel stack">
        <div className="actions-row">
          <Link className="button button-secondary" href="/owner#applications">Back to Applications</Link>
        </div>
        <p className="notice notice-error">{response.error.message}</p>
      </section>
    );
  }

  return (
    <section className="panel stack">
      <div className="actions-row">
        <Link className="button button-secondary" href="/owner#applications">Back to Applications</Link>
      </div>
      <h1>Application history</h1>
      {response.data.length === 0 && <p className="muted">No applications yet.</p>}
      <div className="grid">
        {response.data.map(application => (
          <article key={application.id} className="panel stack">
            <div className="actions-row">
              <span className="badge">{application.status.toUpperCase()}</span>
            </div>
            <h2>{application.restaurantName}</h2>
            <p className="muted">Address: {application.address}</p>
            <p className="muted">Phone: {application.contactPhone}</p>
            {application.bio && <p>{application.bio}</p>}
            <p className="muted">
              Applied: {new Date(application.createdAt).toLocaleString('en-MY', {
                timeZone: 'Asia/Kuala_Lumpur',
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </p>
            {application.reviewReason && (
              <p className="notice notice-warning">{application.reviewReason}</p>
            )}
            {application.status === 'pending' && (
              <ActionForm
                label="Cancel application"
                run={cancelPendingApplication.bind(null, application.id)}
              />
            )}
            {application.status === 'rejected' && (
              <ActionForm
                label="Delete rejected application"
                run={deleteRejectedApplication.bind(null, application.id)}
              />
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
