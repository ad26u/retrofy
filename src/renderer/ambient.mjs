export function timeOfDay(hour) {
  if (hour >= 5 && hour < 7) return 'dawn';
  if (hour >= 7 && hour < 17) return 'day';
  if (hour >= 17 && hour < 19) return 'sunset';
  return 'night';
}

export function startAmbient(body = document.body, now = () => new Date()) {
  const apply = () => { body.dataset.time = timeOfDay(now().getHours()); };
  apply();
  return setInterval(apply, 60_000);
}
