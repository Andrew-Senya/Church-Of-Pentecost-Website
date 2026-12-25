export function clientOrigin() {
  const url = process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173';
  return new URL(url).origin;
}
