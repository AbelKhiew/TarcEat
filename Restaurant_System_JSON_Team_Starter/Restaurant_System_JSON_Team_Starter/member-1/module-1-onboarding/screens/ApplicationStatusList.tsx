import Link from 'next/link';
import RestaurantApplicationForm from './RestaurantApplicationForm';
import { listMyApplications } from '../functions/listMyApplications';

export default async function ApplicationStatusList() {
  const response = await listMyApplications();
  if (!response.ok) return <p className="notice notice-error">{response.error.message}</p>;

  return (
    <div className="stack">
      <div className="actions-row">
        <h1>Your applications</h1>
        <Link className="button button-secondary" href="/owner/applications/history">
          View application history ({response.data.length})
        </Link>
      </div>
      <RestaurantApplicationForm />
    </div>
  );
}
