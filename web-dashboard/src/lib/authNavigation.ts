const destinations = new Set(['/dashboard', '/dashboard/search', '/dashboard/library', '/dashboard/create', '/dashboard/notes', '/dashboard/settings', '/account']);
export const safeAuthNext = (value: string | null) => value && destinations.has(value) ? value : '/dashboard';
