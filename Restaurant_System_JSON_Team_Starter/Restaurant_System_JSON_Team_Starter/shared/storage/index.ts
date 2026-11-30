import 'server-only';
import { supabaseStore } from './supabase.ts';

// The member modules still use the same store methods.
export const store = supabaseStore;