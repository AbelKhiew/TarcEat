import ActionForm from '@/member-1/screens/ActionForm';
import Field from '@/member-1/screens/Field';

import Link from 'next/link';
import { getSession } from '@/shared/auth/getSession';
import { listMyRestaurants } from '../functions/listMyRestaurants';
import { updateRestaurant } from '../functions/updateRestaurant';

export default async function RestaurantProfileForm() {
  const [response, session] = await Promise.all([listMyRestaurants(), getSession()]);
  if (!response.ok) return <p className="notice notice-error">{response.error.message}</p>;
  const restaurant = response.data.find(row => session.ok && row.id === session.data.selectedRestaurantId);
  if (!restaurant) return <Link className="button button-secondary" href="/owner/restaurants">Select a restaurant first</Link>;
  const id = restaurant.id;
  return <section className="panel stack"><h1>{restaurant.name}</h1><p>Platform status: {restaurant.status}</p>
    {restaurant.status !== 'archived' && <ActionForm key={id} label="Save profile" run={async data => {
      'use server';
      return updateRestaurant(id, {
        name: String(data.get('name') ?? ''), address: String(data.get('address') ?? ''), phone: String(data.get('phone') ?? ''),
        bio: String(data.get('bio') ?? ''), isOpen: data.get('open') === 'on',
        taxRateBps: Number(data.get('tax') || NaN), deliveryFeeSen: Number(data.get('fee') || NaN),
      });
    }}>
      <Field name="name" label="Name" minLength={2} maxLength={120} value={restaurant.name} /><Field name="address" label="Address" minLength={5} maxLength={250} value={restaurant.address} />
      <Field name="phone" label="Phone" type="tel" minLength={8} maxLength={20} pattern="\+?(?:[0-9][ \-]*){8,}" value={restaurant.phone} title="Enter a valid phone number" /><Field name="bio" label="Description" maxLength={500} value={restaurant.bio} required={false} />
      <Field name="tax" label="Tax in basis points (600 = 6%)" type="number" min={0} max={16000} value={restaurant.taxRateBps} />
      <Field name="fee" label="Delivery fee in sen" type="number" min={0} max={100000} value={restaurant.deliveryFeeSen} />
      <label><input type="checkbox" name="open" defaultChecked={restaurant.isOpen} /> Open for new orders when active</label>
    </ActionForm>}
    <div className="actions-row"><Link className="button button-secondary" href="/owner/tables">Manage tables</Link></div>
  </section>;
}
