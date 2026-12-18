export function requireLocal() {
  if (!['development', 'test'].includes(process.env.NODE_ENV ?? 'development')) {
    throw new Error('Local listing adapters are restricted to development and tests.');
  }
}
