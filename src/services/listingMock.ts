const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const references = new Map<string, string>();

export async function submit(key: string) {
  await delay(450);
  const reference = references.get(key) ?? 'DEMO-LST-' + key.slice(0, 8).toUpperCase();
  references.set(key, reference);
  return reference;
}

export async function upload(
  file: File,
  progress: (percent: number) => void,
  signal: AbortSignal,
  fail: boolean,
) {
  for (let n = 1; n <= 10; n++) {
    await delay(135);
    signal.throwIfAborted();
    if (fail && n === 5) throw new Error('Simulated upload failure. Retry to continue.');
    progress(n * 10);
  }
  return { id: crypto.randomUUID(), size: file.size };
}
