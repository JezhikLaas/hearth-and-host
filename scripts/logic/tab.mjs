/** Pure rules for the bill a house runs: everything its guests consumed and have not settled yet. */
export class Tab {
  static total(lines) {
    return lines.reduce((sum, l) => sum + l.qty * l.unit, 0);
  }

  /**
   * @param {{actorUuid: string, actorName: string}[]} guests  Who is in the house.
   * @returns {object[]} Everyone present or on the bill, present first, each with their lines and sum.
   */
  static byGuest(lines, guests = []) {
    const rows = new Map(guests.map(g => [g.actorUuid, { actorUuid: g.actorUuid, name: g.actorName, present: true, lines: [] }]));
    for (const line of lines) {
      if (!rows.has(line.actorUuid)) {
        rows.set(line.actorUuid, { actorUuid: line.actorUuid, name: line.actorName, present: false, lines: [] });
      }
      rows.get(line.actorUuid).lines.push(line);
    }
    return [...rows.values()].map(r => ({ ...r, sum: Tab.total(r.lines) }));
  }
}
