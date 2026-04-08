export type Meridiem = "AM" | "PM";

export interface TimeSlotOption {
  label: string;
  value24: string;
  meridiem: Meridiem;
}

export function buildTimeSlots(startHour24: number, endHour24: number, intervalMinutes = 30): TimeSlotOption[] {
  const slots: TimeSlotOption[] = [];

  for (let hour = startHour24; hour <= endHour24; hour += 1) {
    for (let minutes = 0; minutes < 60; minutes += intervalMinutes) {
      if (hour === endHour24 && minutes > 0) {
        continue;
      }

      const meridiem: Meridiem = hour >= 12 ? "PM" : "AM";
      const hour12 = hour % 12 === 0 ? 12 : hour % 12;
      const minuteLabel = minutes.toString().padStart(2, "0");

      slots.push({
        label: `${hour12}:${minuteLabel} ${meridiem}`,
        value24: `${hour.toString().padStart(2, "0")}:${minuteLabel}`,
        meridiem,
      });
    }
  }

  return slots;
}

export function formatTime24To12(value24: string) {
  const [hourString = "00", minuteString = "00"] = value24.split(":");
  const hour24 = Number(hourString);
  const meridiem: Meridiem = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  return `${hour12}:${minuteString} ${meridiem}`;
}

export function buildIsoFromDateAndTime(date: string, time24: string) {
  return `${date}T${time24}:00`;
}

export function addMinutesToDateAndTime(date: string, time24: string, minutesToAdd: number) {
  const base = new Date(buildIsoFromDateAndTime(date, time24));
  base.setMinutes(base.getMinutes() + minutesToAdd);

  return {
    iso: base.toISOString(),
    date: base.toISOString().slice(0, 10),
    time24: `${base.getHours().toString().padStart(2, "0")}:${base.getMinutes().toString().padStart(2, "0")}`,
  };
}

export function getMinutesBetween(startIso: string, endIso: string) {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return 0;
  }

  return Math.max(0, Math.round((end - start) / 60000));
}

export function formatDateTimeLabel(date: string, time24: string) {
  const iso = buildIsoFromDateAndTime(date, time24);
  const value = new Date(iso);

  return value.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
