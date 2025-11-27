export function formatUsd(value?: number, options?: Intl.NumberFormatOptions) {
  if (value === undefined) {
    return "--";
  }

  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...options,
  });
}

export function formatCountdown(seconds: number) {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const secs = safe % 60;
  if (minutes === 0) {
    return `${secs}s`;
  }
  return `${minutes}m ${secs.toString().padStart(2, "0")}s`;
}

export function formatTimestamp(timestamp?: number) {
  if (!timestamp) {
    return "";
  }
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).format(timestamp);
}

