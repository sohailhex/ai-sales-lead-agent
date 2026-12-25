// Password check for the dashboard (HTTP Basic auth, any username).
export function isAuthorized(authorization: string | null): boolean {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password) return process.env.NODE_ENV !== 'production'; // open only during local development
  if (!authorization?.startsWith('Basic ')) return false;
  try {
    const decoded = atob(authorization.slice(6));
    return decoded.slice(decoded.indexOf(':') + 1) === password;
  } catch {
    return false;
  }
}
