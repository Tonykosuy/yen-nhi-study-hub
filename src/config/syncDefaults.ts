export const DEFAULT_SHEETS_SYNC_URL: string =
  (import.meta.env.VITE_SHEETS_SYNC_URL as string | undefined)?.trim() || '';

export const DEFAULT_SHEETS_ROOM_KEY: string =
  (import.meta.env.VITE_SHEETS_ROOM_KEY as string | undefined)?.trim() || '';
