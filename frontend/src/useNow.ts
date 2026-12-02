import { useEffect, useState } from 'react';

// The current time, refreshed every minute, so a restaurant that closes
// while the page is open stops counting as open.
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
}
