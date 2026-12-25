/** Limits paid calls per person and per day. Counts live in memory, so each server instance keeps its own. */
export function makeGuard(perPerson: number, perDay: number) {
  let day = "", total = 0;
  const people = new Map<string, number>();
  return (who: string, today: string) => {
    if (today !== day) { day = today; total = 0; people.clear(); }
    const n = people.get(who) ?? 0;
    if (total >= perDay || n >= perPerson) return false;
    total++; people.set(who, n + 1);
    return true;
  };
}
