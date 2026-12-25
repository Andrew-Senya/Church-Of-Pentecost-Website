const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKS_TO_SHOW = 4;

function sundayServiceTime(settings) {
  // The admin stores service dates in Ghana time, which is UTC year-round.
  const configured = new Date(settings.serviceStartsAt);
  if (configured.getUTCDay() === 0) {
    return [configured.getUTCHours(), configured.getUTCMinutes()];
  }

  // Older service settings stored a label such as "Sunday, 11:00 AM".
  const legacyTime = /^sundays?(?:\s*,\s*|\s+(?:at\s+)?)(\d{1,2})(?::([0-5]\d))?\s*(am|pm)$/i.exec(settings.serviceTime?.trim() || '');
  if (!legacyTime) return null;
  const [, hours, minutes = '0', period] = legacyTime;
  const hour = Number(hours);
  if (hour < 1 || hour > 12) return null;
  return [hour % 12 + (period.toLowerCase() === 'pm' ? 12 : 0), Number(minutes)];
}

function weeklyServices(events, settings, now) {
  const time = sundayServiceTime(settings);
  const date = new Date(now);
  date.setUTCHours(...(time || [0, 0]), 0, 0);
  date.setUTCDate(date.getUTCDate() + (7 - date.getUTCDay()) % 7);
  if (time && date.getTime() < now) date.setUTCDate(date.getUTCDate() + 7);

  const serviceDates = new Set(events
    .filter(event => event.isNextService)
    .map(event => event.startsAt.toISOString().slice(0, 10)));
  const services = [];
  for (let week = 0; week < WEEKS_TO_SHOW; week += 1) {
    const startsAt = new Date(date.getTime() + week * 7 * DAY_MS);
    const day = startsAt.toISOString().slice(0, 10);
    if (serviceDates.has(day)) continue;
    services.push({
      _id: `sunday-worship-${day}`,
      title: 'Sunday worship service',
      startsAt,
      location: settings.location,
      isWeeklyService: true,
      timeToBeConfirmed: !time,
    });
  }
  return services;
}

export function buildChurchCalendar(events, settings, now = Date.now()) {
  const calendar = [...events, ...weeklyServices(events, settings, now)]
    .map(event => ({
      event,
      startsAt: event.startsAt.getTime(),
      past: event.startsAt.getTime() + (event.timeToBeConfirmed ? DAY_MS : 0) < now,
    }))
    .sort((first, second) => {
      if (first.past !== second.past) return first.past ? 1 : -1;
      return first.past ? second.startsAt - first.startsAt : first.startsAt - second.startsAt;
    });
  const nextService = calendar.find(({ event, past }) =>
    !past && (event.isNextService || event.isWeeklyService));

  return calendar.map(entry => {
    const { event, past } = entry;
    let status = 'Upcoming event';
    if (past) status = 'Previous event';
    else if (entry === nextService) status = 'Next worship service';
    else if (event.isNextService || event.isWeeklyService) status = 'Worship service';
    return { ...event, past, status };
  });
}
