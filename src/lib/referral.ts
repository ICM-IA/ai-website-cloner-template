import { customAlphabet } from 'nanoid';

const nanoid = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 5);

export function generateReferralCode(): string {
  return `LION-${nanoid()}`;
}
