import ActionForm from '@/member-1/screens/ActionForm';
import { listAllRestaurants } from '../functions/listAllRestaurants';
import { setRestaurantStatus } from '../functions/setRestaurantStatus';

export default async function RestaurantStatusPanel() {
  const response = await listAllRestaurants();
  if (!response.ok) return <p className="notice notice-error">{response.error.message}</p>;
  const active = response.data.filter(restaurant => restaurant.status === 'active');
  const suspended = response.data.filter(restaurant => restaurant.status === 'suspended');
  return <div className="stack">
    <h1>Restaurant status</h1>
    <h2>Active restaurants</h2>
    {active.length === 0 && <p className="muted">No active restaurants.</p>}
    {active.map(restaurant => <article key={restaurant.id} className="panel admin-restaurant-row">
      <div className="restaurant-details">
        <h2>{restaurant.name}</h2>
        <p>Status: active</p>
      </div>
      <div className="panel admin-restaurant-actions" aria-label={`${restaurant.name} actions`}>
        <ActionForm
          label="Suspend"
          danger
          successAlert="Restaurant suspended successfully."
          next="/admin/restaurants#suspended-restaurants"
          run={async data => {
            'use server';
            if (data.get('confirm') !== 'on') {
              return { ok: false, error: { code: 'CONFIRM', message: 'Confirm suspension before continuing.' } };
            }
            return setRestaurantStatus(restaurant.id, 'suspended', String(data.get('reason') ?? ''));
          }}>
          <label htmlFor={`suspension-reason-${restaurant.id}`}>Reason for suspension</label>
          <textarea className="field suspension-reason-input" id={`suspension-reason-${restaurant.id}`} name="reason" rows={3} minLength={1} maxLength={500} required />
          <label><input type="checkbox" name="confirm" required /> Confirm suspension</label>
        </ActionForm>
      </div>
    </article>)}

    <section id="suspended-restaurants" className="stack" aria-labelledby="suspended-restaurants-heading">
      <h2 id="suspended-restaurants-heading">Suspended restaurants</h2>
      {suspended.length === 0 && <p className="muted">No suspended restaurants.</p>}
      {suspended.map(restaurant => <article key={restaurant.id} className="panel admin-restaurant-row">
        <div className="restaurant-details">
          <h2>{restaurant.name}</h2>
          <p>Status: suspended</p>
          {restaurant.suspensionReason && <p className="notice suspension-reason">Suspension reason: {restaurant.suspensionReason}</p>}
        </div>
        <div className="panel admin-restaurant-actions" aria-label={`${restaurant.name} actions`}>
          <ActionForm label="Reactivate" run={async () => {
            'use server';
            return setRestaurantStatus(restaurant.id, 'active');
          }} />
        </div>
      </article>)}
    </section>
  </div>;
}
