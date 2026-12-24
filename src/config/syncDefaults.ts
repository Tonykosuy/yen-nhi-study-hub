export const DEFAULT_SHEETS_SYNC_URL: string =
  (import.meta.env.VITE_SHEETS_SYNC_URL as string | undefined)?.trim() ||
  'https://script.google.com/macros/s/AKfycbwN-aOcuL_iIggPESQ35FOo9rWW-XUYBnmDcm0dqa7V9ooJcI1mgVYiGo87tix48E7VfQ/exec';

export const DEFAULT_SHEETS_ROOM_KEY: string =
  (import.meta.env.VITE_SHEETS_ROOM_KEY as string | undefined)?.trim() || '';

export const DEFAULT_DIGEST_RECIPIENTS: string[] = [
  'pn852007@gmail.com',
  'vuhayennhi1502@gmail.com',
];
