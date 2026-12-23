export function client(deadline: AbortSignal) {
  return async function read(url: string, init?: RequestInit): Promise<unknown> {
    for (let attempt = 0; ; attempt++) {
      const signal = AbortSignal.any([deadline, AbortSignal.timeout(8000)]);
      try {
        const response = await fetch(url, { ...init, signal });
        if (response.ok) return await response.json();
        await response.body?.cancel();
        if (
          response.status >= 400 &&
          response.status < 500 &&
          response.status !== 429
        )
          throw new RangeError(String(response.status));
        throw Error(String(response.status));
      } catch (error) {
        if (deadline.aborted || attempt >= 3 || error instanceof RangeError)
          throw error;
      }
    }
  };
}

export async function pool<T>(items: T[], work: (item: T) => Promise<void>) {
  const pending = items.values();
  await Promise.all(
    Array.from({ length: 12 }, async () => {
      for (const item of pending) await work(item);
    }),
  );
}
