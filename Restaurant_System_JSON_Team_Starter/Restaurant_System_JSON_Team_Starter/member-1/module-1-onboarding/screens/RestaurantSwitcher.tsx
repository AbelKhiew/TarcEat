import ActionForm from '@/member-1/screens/ActionForm';
import { getSession } from '@/shared/auth/getSession';
import { selectRestaurant } from '@/shared/auth/selectRestaurant';
import { deleteSuspendedRestaurant } from '../functions/deleteSuspendedRestaurant';
import { listMyRestaurants } from '../functions/listMyRestaurants';
import Link from 'next/link';

export default async function RestaurantSwitcher() {
  const [response, session] = await Promise.all([listMyRestaurants(), getSession()]);
  if (!response.ok) return <p className="notice notice-error">{response.error.message}</p>;
  return <div className="stack"><h1>Your restaurants</h1>
    <div className="actions-row"><Link className="button button-secondary" href="/owner/applications">Submit or view restaurant applications</Link></div>
    {response.data.length === 0 && <p>Approved restaurants will appear here.</p>}
    {response.data.map(restaurant => <article key={restaurant.id} className="panel restaurant-row owner-restaurant-row">
      <div className="restaurant-details">
        <h2>{restaurant.name}</h2>
        <p>{restaurant.status} · {restaurant.isOpen ? 'Open' : 'Closed'}</p>
        {restaurant.status === 'suspended' && <p className="notice suspension-reason">Suspension reason: {restaurant.suspensionReason || 'No reason provided.'}</p>}
      </div>
      <div className={restaurant.status === 'suspended'
        ? 'owner-restaurant-actions owner-restaurant-actions-suspended'
        : 'owner-restaurant-actions'}>
        {session.ok && session.data.selectedRestaurantId === restaurant.id
          ? <div className="actions-row"><Link className="button button-secondary" href="/owner/profile">Edit profile</Link><Link className="button button-secondary" href="/owner/tables">Manage tables</Link></div>
          : <ActionForm label="Select restaurant" run={selectRestaurant.bind(null, restaurant.id)} next="/owner/profile" />}
        {restaurant.status === 'suspended' && <ActionForm
          label="Delete suspended restaurant"
          danger
          confirmMessage={`Delete "${restaurant.name}"? Its records will be kept for history, and you can apply for this restaurant again.`}
          successAlert="Restaurant deleted. You can submit a new application for this restaurant."
          run={deleteSuspendedRestaurant.bind(null, restaurant.id)}
        />}
      </div>
    </article>)}
  </div>;
}
