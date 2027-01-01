export function updateUnreadCounters(navCounter, topCounter, count) {
  for (const counter of [navCounter, topCounter]) {
    counter.textContent = String(count);
    counter.classList.toggle("hidden", count === 0);
  }
}
