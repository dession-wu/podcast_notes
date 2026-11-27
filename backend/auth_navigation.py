"""Keep post-login navigation inside known podcast product routes."""
DESTINATIONS = frozenset(('/dashboard', '/dashboard/search', '/dashboard/library', '/dashboard/create', '/dashboard/notes', '/dashboard/settings', '/account'))

def safe_next(value):
    return value if value in DESTINATIONS else '/dashboard'
