'use server';

import { requireRole, result, RuleError } from '@/shared/auth/permissions';
import type { ServiceResult } from '@/shared/types';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function previewMenuImage(file: File): Promise<ServiceResult<string>> {
  return result(async () => {
    await requireRole('owner');
    if (!(file instanceof File) || file.size === 0 || file.size > MAX_IMAGE_BYTES ||
        !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      throw new RuleError('Choose a PNG, JPEG or WebP image up to 5 MB.');
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const signatures = {
      'image/png': bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
      'image/jpeg': bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255,
      'image/webp': bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
    };
    if (!signatures[file.type as keyof typeof signatures]) {
      throw new RuleError('The file contents do not match the selected image type.');
    }
    return 'data:' + file.type + ';base64,' + bytes.toString('base64');
  });
}