const savedFilterKey = "project-status";
const availableStatuses = new Set(["all", "open", "closed"]);

export function saveFilter(storage, value) {
  storage.setItem(savedFilterKey, value);
}

export function readFilter(storage) {
  try {
    const saved = storage.getItem(savedFilterKey);
    if (availableStatuses.has(saved)) {
      return "all";
    }
  } catch {
    return "all";
  }
  return "all";
}
