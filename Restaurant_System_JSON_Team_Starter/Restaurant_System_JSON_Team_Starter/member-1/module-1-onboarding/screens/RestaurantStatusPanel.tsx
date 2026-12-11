import ActionForm from '@/member-1/screens/ActionForm';
import { listAllRestaurants } from '../functions/listAllRestaurants';
import { setRestaurantStatus } from '../functions/setRestaurantStatus';
import { archiveRestaurant } from '../functions/archiveRestaurant';

export default async function RestaurantStatusPanel() {
  const response = await listAllRestaurants();
  if (!response.ok) return <p className="notice notice-error">{response.error.message}</p>;
  const current = response.data.filter(restaurant => restaurant.status !== 'archived');
  const archived = response.data.filter(restaurant => restaurant.status === 'archived');
  return <div className="stack"><h1>Restaurant status</h1>
    {current.map(restaurant => <article key={restaurant.id} className="panel stack">
      <h2>{restaurant.name}</h2><p>Status: {restaurant.status}</p>
      <div className="actions-row">
        <ActionForm label={restaurant.status === 'active' ? 'Suspend' : 'Reactivate'} run={setRestaurantStatus.bind(null, restaurant.id, restaurant.status === 'active' ? 'suspended' : 'active')} />
        <ActionForm label="Delete restaurant" danger run={async data => {
          'use server';
          if (data.get('confirm') !== 'on') return { ok: false, error: { code: 'CONFIRM', message: 'Confirm removal from the active list first.' } };
          return archiveRestaurant(restaurant.id);
        }}><label><input type="checkbox" name="confirm" required /> Remove from the active list and keep the restaurant record in history.</label></ActionForm>
      </div>
    </article>)}
    {archived.length > 0 && <section className="stack" aria-labelledby="archived-restaurants-heading">
      <h2 id="archived-restaurants-heading">Archived restaurants</h2>
      <p className="muted">These records are kept for reference and do not appear in the active list.</p>
      {archived.map(restaurant => <article key={restaurant.id} className="panel stack"><h3>{restaurant.name}</h3><p>Status: archived</p></article>)}
    </section>}
  </div>;
}
