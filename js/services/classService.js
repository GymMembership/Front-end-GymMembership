export function timeMinutes(time) {
  const match = String(time).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return Number.MAX_SAFE_INTEGER;
  const hours = (Number(match[1]) % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
  return hours * 60 + Number(match[2]);
}

export function classesOverlap(first, second) {
  const toMinutes = (time) => {
    const match = String(time).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return NaN;
    return (
      (Number(match[1]) % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0)) * 60 +
      Number(match[2])
    );
  };
  const startA = toMinutes(first.time);
  const startB = toMinutes(second.time);
  const endA = startA + Number.parseInt(first.duration, 10);
  const endB = startB + Number.parseInt(second.duration, 10);
  return Number.isFinite(startA) && Number.isFinite(startB) && startA < endB && startB < endA;
}

export function normalizeClasses(records, todayKey) {
  return records.map((record) => {
    const item = {
      id: String(record.id || record.classId || ""),
      name: String(record.name || record.className || ""),
      trainer: String(record.trainer || record.trainerName || ""),
      date: String(record.date || record.classDate || todayKey),
      time: String(record.time || "—"),
      studio: String(record.studio || "—"),
      capacity: Number(record.capacity ?? record.maxCapacity ?? 0),
      description: String(record.description || ""),
      enrolled: Number(record.enrolled ?? record.enrolledMembers ?? 0),
      type: String(record.type || "strength"),
      status: String(record.status || "Scheduled"),
      trainerId: String(record.trainerId || record.trainer_id || "")
    };
    if (!item.id || !item.name || !item.trainer || !Number.isInteger(item.capacity) || item.capacity < 1
      || !Number.isInteger(item.enrolled) || item.enrolled < 0 || item.enrolled > item.capacity) {
      throw new Error("The GymCare API returned incomplete class details.");
    }
    return item;
  });
}

