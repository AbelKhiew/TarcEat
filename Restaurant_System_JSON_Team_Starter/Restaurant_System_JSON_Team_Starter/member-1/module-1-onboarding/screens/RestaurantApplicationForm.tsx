'use client';
import ActionForm from '@/member-1/screens/ActionForm';
import Field from '@/member-1/screens/Field';

import { submitRestaurantApplication } from '../functions/submitRestaurantApplication';
export default function RestaurantApplicationForm() {
  return <section className="panel stack"><h2>New restaurant application</h2>
    <ActionForm label="Submit application" run={data => submitRestaurantApplication({
      restaurantName: String(data.get('name') ?? ''), address: String(data.get('address') ?? ''),
      contactPhone: String(data.get('phone') ?? ''), bio: String(data.get('bio') ?? ''),
    })}>
      <Field name="name" label="Restaurant name" minLength={2} maxLength={120} /><Field name="address" label="Address" minLength={5} maxLength={250} />
      <Field name="phone" label="Contact phone" type="tel" minLength={8} maxLength={20} pattern="[0-9]{8,20}" title="Please enter 8 to 20 numbers only (no spaces or symbols)."/>
      <Field name="bio" label="Description" maxLength={500} required={false} />
    </ActionForm>
  </section>;
}
