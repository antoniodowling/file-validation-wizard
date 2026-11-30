export function fixtureIsPast(date: string): boolean {
  const nyParts = new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const nyDate = (kind:string) => nyParts.find(part => part.type===kind)?.value ?? "";
  const today = `${nyDate("year")}-${nyDate("month")}-${nyDate("day")}`;
  return today > date;
}
