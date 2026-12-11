'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { signIn } from '@/shared/auth/signIn';
import PasswordInput from '@/shared/components/PasswordInput';

export default function CustomerSignIn() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return <section className="panel stack">
    <h1>Customer sign in</h1>
    {error && <p role="alert" className="notice notice-error">{error}</p>}
    <form className="stack" action={async data => {
      setBusy(true);
      setError('');
      const response = await signIn({ accountType: 'customer', email: String(data.get('email')), password: String(data.get('password')) });
      if (response.ok) { router.push('/restaurants'); router.refresh(); }
      else setError(response.error.message);
      setBusy(false);
    }}>
      <label>Email <input className="field" name="email" type="email" maxLength={254} autoComplete="email" required /></label>
      <label>Password <PasswordInput name="password" autoComplete="current-password" required maxLength={128} /></label>
      <button className="button" disabled={busy}>Sign in</button>
    </form>
    <div className="actions-row"><Link className="button button-secondary" href="/register/customer">Create a customer account</Link></div>
  </section>;
}