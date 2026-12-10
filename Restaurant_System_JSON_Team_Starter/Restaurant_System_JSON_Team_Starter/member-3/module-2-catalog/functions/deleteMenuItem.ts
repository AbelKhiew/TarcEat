'use server';

import type * as T from '@/shared/types';
import { store } from '@/shared/storage';
import { result, RuleError } from '@/shared/auth/permissions';
import { getOwnedMenuItem, serializeCatalogChange } from '../internal/catalog';

export async function deleteMenuItem(itemId: T.ID): Promise<T.ServiceResult<null>> {
  return result(() => serializeCatalogChange(async () => {
    await getOwnedMenuItem(itemId);
    try {
      const removed = await store.remove('menuItems', itemId);
      if (!removed) throw new RuleError('Menu item could not be deleted.');
    } catch (error) {
      if (error instanceof RuleError) throw error;
      throw new RuleError('This menu item cannot be deleted because it is referenced by existing orders.');
    }
    return null;
  }));
}
