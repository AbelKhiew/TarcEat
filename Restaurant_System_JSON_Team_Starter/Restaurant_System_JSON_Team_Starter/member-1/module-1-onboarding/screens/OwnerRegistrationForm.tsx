'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Field from '@/member-1/screens/Field';
import PasswordInput from '@/shared/components/PasswordInput';
import { registerOwner } from '../functions/registerOwner';

export default function OwnerRegistrationForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [successOpen, setSuccessOpen] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setError('');
    try {
      const response = await registerOwner({
        fullName: String(data.get('name') ?? ''),
        email: String(data.get('email') ?? ''),
        phone: String(data.get('phone') ?? ''),
        password: String(data.get('password') ?? ''),
      });
      if (!response.ok) {
        setError(response.error.message);
        return;
      }
      form.reset();
      setSuccessOpen(true);
    } catch {
      setError('The operation failed. Please retry.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel stack">
      <h1>Create an owner account</h1>
      <p>You can sign in after registration and submit a separate restaurant application.</p>
      {error && <p role="alert" className="notice notice-error">{error}</p>}
      <form className="stack" onSubmit={submit}>
        <Field name="name" label="Full name" minLength={2} maxLength={100} />
        <Field name="email" label="Email" type="email" maxLength={254} />
        <Field name="phone" label="Phone" type="tel" minLength={8} maxLength={20} pattern="^\+?(?:[0-9][ \-]*){8,20}$" title="Please enter a valid phone number." />
        <label htmlFor="owner-registration-password">
          Password (8–128 characters)
          <PasswordInput
            key={successOpen ? 'registered' : 'registration'}
            id="owner-registration-password"
            name="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
          />
        </label>
        <div className="actions-row">
          <button className="button" disabled={pending}>{pending ? 'Please wait…' : 'Create account'}</button>
        </div>
      </form>
      {successOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="owner-reg-success-title">
          <div className="modal-card stack">
            <h2 id="owner-reg-success-title">Owner account created!</h2>
            <p className="notice notice-success">
              Your owner account has been created successfully. You can now sign in and submit a restaurant application.
            </p>
            <div className="actions-row">
              <button type="button" className="button" onClick={() => router.push('/login')}>
                Go to Sign in
              </button>
              <button type="button" className="button button-secondary" onClick={() => setSuccessOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
