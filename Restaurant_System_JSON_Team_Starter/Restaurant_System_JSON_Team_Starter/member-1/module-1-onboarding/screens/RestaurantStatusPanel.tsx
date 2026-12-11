import ActionForm from '@/member-1/screens/ActionForm';
import { listAllRestaurants } from '../functions/listAllRestaurants';
import { setRestaurantStatus } from '../functions/setRestaurantStatus';
import { archiveRestaurant } from '../functions/archiveRestaurant';
import { unarchiveRestaurant } from '../functions/unarchiveRestaurant';

export default async function RestaurantStatusPanel() {
  const response = await listAllRestaurants();
  if (!response.ok) return <p className="notice notice-error">{response.error.message}</p>;
  const current = response.data.filter(restaurant => restaurant.status !== 'archived');
  const archived = response.data.filter(restaurant => restaurant.status === 'archived');
  return <div className="stack"><h1>Restaurant status</h1>
    {current.map(restaurant => <article key={restaurant.id} className="panel admin-restaurant-row">
      <div className="restaurant-details">
        <h2>{restaurant.name}</h2>
        <p>Status: {restaurant.status}</p>
        {restaurant.status === 'suspended' && restaurant.suspensionReason && <p className="notice suspension-reason">Suspension reason: {restaurant.suspensionReason}</p>}
      </div>
      <div className="panel admin-restaurant-actions" aria-label={`${restaurant.name} actions`}>
        {restaurant.status === 'active'
          ? <ActionForm label="Suspend" run={async data => {
              'use server';
              return setRestaurantStatus(restaurant.id, 'suspended', String(data.get('reason') ?? ''));
            }}>
              <label htmlFor={`suspension-reason-${restaurant.id}`}>Reason for suspension</label>
              <textarea className="field" id={`suspension-reason-${restaurant.id}`} name="reason" rows={3} minLength={1} maxLength={500} required />
            </ActionForm>
          : <ActionForm label="Reactivate" run={async () => {
              'use server';
              return setRestaurantStatus(restaurant.id, 'active');
            }} />}
        <ActionForm label="Archive restaurant" danger run={async data => {
          'use server';
          if (data.get('confirm') !== 'on') return { ok: false, error: { code: 'CONFIRM', message: 'Confirm removal from the active list first.' } };
          return archiveRestaurant(restaurant.id);
        }}><label><input type="checkbox" name="confirm" required /> Confirm archive</label></ActionForm>
      </div>
    </article>)}
    {archived.length > 0 && <section className="stack" aria-labelledby="archived-restaurants-heading">
      <h2 id="archived-restaurants-heading">Archived restaurants</h2>
      <p className="muted">These records are kept for reference and do not appear in the active list.</p>
      {archived.map(restaurant => <article key={restaurant.id} className="panel admin-restaurant-row">
        <div className="restaurant-details">
          <h2>{restaurant.name}</h2>
          <p>Status: archived</p>
        </div>
        <div className="panel admin-restaurant-actions" aria-label={`${restaurant.name} actions`}>
          <ActionForm label="Unarchive restaurant" run={unarchiveRestaurant.bind(null, restaurant.id)} />
        </div>
      </article>)}
    </section>}
  </div>;
}
