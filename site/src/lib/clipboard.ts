export type CopyResult = 'copied' | 'fallback';

export async function copyText(text: string): Promise<CopyResult> {
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'fallback'; // API missing, blocked or rejected
  }
}
