// The same pattern is used by telephone inputs and server actions.
export const phonePattern = String.raw`\+?[0-9](?:[ \-]*[0-9]){6,14}[ \-]*`;

const phoneNumber = new RegExp('^(?:' + phonePattern + ')$');

export function validatePhone(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const phone = value.trim();
  return phone.length <= 20 && phoneNumber.test(phone);
}
