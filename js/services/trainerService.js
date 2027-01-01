import { initials } from "../utils/helpers.js";

export function normalizeTrainers(records) {
  return records.map((record, index) => {
    const id = String(record.id || record.trainerId || record.trainer_id || `staff-${index + 1}`);
    const name = String(record.displayName || record.full_name || record.name || "GymCare trainer");
    return {
      id,
      name,
      trainerId: String(record.trainerId || record.trainer_id || id),
      specialty: String(record.specialty || record.speciality || record.role || record.title || "GymCare trainer"),
      email: String(record.email || ""),
      phone: String(record.phone || ""),
      photo: String(record.photo || record.photoUrl || record.photo_url || ""),
      initials: String(record.initials || record.avatarInitials || initials(name)),
      legacyTrainerNames: Array.isArray(record.legacyTrainerNames)
        ? record.legacyTrainerNames.map((trainerName) => String(trainerName)).filter(Boolean)
        : [],
      active: record.active !== false && record.is_active !== false,
      status: String(record.status || (record.active === false || record.is_active === false ? "Inactive" : "Active"))
    };
  });
}
