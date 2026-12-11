'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from '@/shared/auth/signIn';
import PasswordInput from '@/shared/components/PasswordInput';

const dashboard = { root_admin: '/admin', owner: '/owner', customer: '/restaurants' };
export default function SignInForm({ checkoutCart }: { checkoutCart?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return <form className="panel stack" action={async data => {
    setBusy(true);
    setError('');
    try {
      const result = await signIn({
        email: String(data.get('email') ?? ''),
        accountType: checkoutCart ? 'customer' : undefined,
        password: String(data.get('password') ?? ''),
      });
      if (result.ok && result.data.role) {
        router.replace(checkoutCart && result.data.role === 'customer'
          ? '/checkout?cart=' + encodeURIComponent(checkoutCart)
          : dashboard[result.data.role]);
        router.refresh();
      } else {
        setError(result.ok ? 'No dashboard is available for this account.' : result.error.message);
      }
    } catch {
      setError('Sign-in failed. Please retry.');
    } finally {
      setBusy(false);
    }
  }}>
    <label>Email<input className="field" name="email" type="email" maxLength={254} autoComplete="username" required /></label>
    <label>Password<PasswordInput name="password" autoComplete="current-password" maxLength={128} required /></label>
    <button className="button" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    {error && <p className="notice notice-error" role="alert">{error}</p>}
  </form>;
}