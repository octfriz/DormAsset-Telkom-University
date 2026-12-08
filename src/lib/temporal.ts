import { SR_DUTY_HOURS } from "./constants";

type TemporalNamespace = typeof import("temporal-polyfill").Temporal;

let cachedTemporal: TemporalNamespace | null = null;

export async function getTemporal(): Promise<TemporalNamespace> {
  if (cachedTemporal) return cachedTemporal;
  const globalWithTemporal = globalThis as unknown as {
    Temporal?: TemporalNamespace;
  };
  if (typeof globalWithTemporal.Temporal !== "undefined") {
    cachedTemporal = globalWithTemporal.Temporal;
    return cachedTemporal;
  }
  const polyfill = await import("temporal-polyfill");
  globalWithTemporal.Temporal = polyfill.Temporal;
  cachedTemporal = polyfill.Temporal;
  return cachedTemporal;
}

export interface CountdownSummary {
  isOverdue: boolean;
  isUrgent: boolean; // < 4 jam
  formattedRemaining: string;
  isoDuration: string;
  totalMinutes: number;
}

const JAKARTA_TZ = "Asia/Jakarta";

function formatDurationReadable(
  TemporalApi: TemporalNamespace,
  duration: InstanceType<TemporalNamespace["Duration"]>
): string {
  const abs = duration.abs();
  const IntlWithDuration = Intl as unknown as {
    DurationFormat?: new (
      locale: string,
      opts: { style: "short" | "long" | "narrow" | "digital" }
    ) => { format: (d: unknown) => string };
  };

  if (typeof IntlWithDuration.DurationFormat === "function") {
    const formatter = new IntlWithDuration.DurationFormat("id-ID", {
      style: "short",
    });
    const balanced = abs.round({ largestUnit: "day", smallestUnit: "minute" });
    return formatter.format(balanced);
  }

  const balanced = abs.round({ largestUnit: "day", smallestUnit: "minute" });
  const parts: string[] = [];
  if (balanced.days > 0) parts.push(`${balanced.days} hr`);
  if (balanced.hours > 0) parts.push(`${balanced.hours} j`);
  if (balanced.minutes > 0 || parts.length === 0)
    parts.push(`${balanced.minutes} mnt`);
  return parts.join(" ");
}

export function computeCountdownSync(
  TemporalApi: TemporalNamespace,
  dueIso: string
): CountdownSummary {
  const now = TemporalApi.Now.zonedDateTimeISO(JAKARTA_TZ);
  const due = TemporalApi.Instant.from(dueIso).toZonedDateTimeISO(JAKARTA_TZ);
  const diff = now.until(due, { largestUnit: "day", smallestUnit: "minute" });
  const totalMinutes = diff.total({ unit: "minute", relativeTo: now });
  const isOverdue = diff.sign < 0;
  const isUrgent = !isOverdue && totalMinutes < 240; // < 4 jam

  return {
    isOverdue,
    isUrgent,
    formattedRemaining: formatDurationReadable(TemporalApi, diff),
    isoDuration: diff.toString(),
    totalMinutes,
  };
}

export function isWithinSrDutyHoursSync(TemporalApi: TemporalNamespace): {
  isOpen: boolean;
  currentWibTime: string;
} {
  const now = TemporalApi.Now.zonedDateTimeISO(JAKARTA_TZ);
  const hour = now.hour;
  const isOpen =
    hour >= SR_DUTY_HOURS.startHour && hour < SR_DUTY_HOURS.endHour;
  const hhmm = now.toPlainTime().toString({ smallestUnit: "minute" });
  return {
    isOpen,
    currentWibTime: `${hhmm} WIB`,
  };
}

export function formatJakartaDateTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}
