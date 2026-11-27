export function isMemoryStorage(): boolean {
  return (process.env.STORAGE_DRIVER ?? 'memory').toLowerCase() === 'memory';
}