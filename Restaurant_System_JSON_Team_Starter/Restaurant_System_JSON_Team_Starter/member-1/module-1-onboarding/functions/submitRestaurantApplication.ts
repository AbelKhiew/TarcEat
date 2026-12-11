'use server';
import { randomUUID } from 'node:crypto';
import { store } from '@/shared/storage';
import { serializeChanges } from '@/shared/storage/serializeChanges';
import { requireRole, result, RuleError } from '@/shared/auth/permissions';
import { field, phone } from '@/member-1/validation';
import type * as T from '@/shared/types';

const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();

export async function submitRestaurantApplication(input: T.RestaurantApplicationInput): Promise<T.ServiceResult<T.RestaurantApplication>> {
  return result(() => serializeChanges(async () => {
    const applicantOwnerId = await requireRole('owner');
    const restaurantName = field(input?.restaurantName, 'Restaurant name', 2, 120);
    const address = field(input.address, 'Address', 5, 250);
    const targetName = normalize(restaurantName);
    const targetAddress = normalize(address);

    const [applications, restaurants] = await Promise.all([
      store.list('restaurantApplications', { applicantOwnerId }),
      store.list('restaurants', { ownerId: applicantOwnerId }),
    ]);

    const archivedRestaurantIds = new Set(
      restaurants.filter(restaurant => restaurant.status === 'archived').map(restaurant => restaurant.id),
    );
    const duplicateApplication = applications.some(
      app => app.status !== 'rejected'
        && !(app.status === 'approved' && app.approvedRestaurantId && archivedRestaurantIds.has(app.approvedRestaurantId))
        && normalize(app.restaurantName) === targetName
        && normalize(app.address) === targetAddress,
    );
    const duplicateRestaurant = restaurants.some(
      rest => rest.status !== 'archived' && normalize(rest.name) === targetName && normalize(rest.address) === targetAddress,
    );
    if (duplicateApplication || duplicateRestaurant) {
      throw new RuleError('You already have a restaurant or application with this name and address.');
    }

    return store.create('restaurantApplications', {
      id: randomUUID(), applicantOwnerId, restaurantName,
      address, contactPhone: phone(input.contactPhone),
      bio: field(input.bio, 'Description', 0, 500), status: 'pending', approvedRestaurantId: null,
      reviewReason: null, reviewedBy: null, reviewedAt: null, createdAt: new Date().toISOString(),
    });
  }));
}
