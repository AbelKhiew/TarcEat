'use server';
import type * as T from '@/shared/types';
import { store } from '@/shared/storage';
import { saveSession, matchesPassword } from './devSession';
import { result, RuleError } from './permissions';

export async function signIn(input: T.SignInInput): Promise<T.ServiceResult<T.SessionContext>> {
  return result(async () => {
    const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof input?.password !== 'string' || !input.password.length || input.password.length > 128) {
      throw new RuleError('Enter a valid email and password.');
    }
    if (input.accountType !== undefined && !['owner', 'customer', 'root_admin'].includes(input.accountType)) {
      throw new RuleError('Choose a valid account type.');
    }
    const profiles = await store.list('profiles', {
      email,
      ...(input.accountType ? { role: input.accountType } : {}),
    });
    // Use the role on the matching profile. Shared emails must identify one account.
    const matches = profiles.filter(profile => {
      if (!profile.isActive) return false;
      if (profile.passwordHash) return matchesPassword(input.password, profile.passwordHash);
      const demo = ['admin-001', 'owner-001', 'owner-002'].includes(profile.id);
      return process.env.NODE_ENV === 'development' && demo && input.password === 'Demo12345';
    });
    if (matches.length !== 1) throw new RuleError('Email and password did not identify a single active account.');
    const [profile] = matches;
    const session = { profileId: profile.id, role: profile.role, selectedRestaurantId: null };
    await saveSession(session);
    return session;
  });
}