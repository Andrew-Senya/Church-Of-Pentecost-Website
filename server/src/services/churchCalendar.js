export function buildChurchCalendar(events, now = Date.now()) {
  const calendar = events
    .map(event => ({
      event,
      startsAt: event.startsAt.getTime(),
      past: event.startsAt.getTime() < now,
    }))
    .sort((first, second) => {
      if (first.past !== second.past) return first.past ? 1 : -1;
      return first.past ? second.startsAt - first.startsAt : first.startsAt - second.startsAt;
    });
  const nextService = calendar.find(({ event, past }) =>
    !past && event.isNextService);

  return calendar.map(entry => {
    const { event, past } = entry;
    let status = 'Upcoming event';
    if (past) status = 'Previous event';
    else if (entry === nextService) status = 'Next worship service';
    else if (event.isNextService) status = 'Worship service';
    return { ...event, past, status };
  });
}
