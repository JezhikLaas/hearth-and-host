/**
 * Pure region rules. A tavern without a region is always reachable. Otherwise the
 * region must not be hidden, and a character with a known place must be there.
 */
export class Regions {
  static isHidden(shop, hidden) {
    return !!shop.region && hidden.includes(shop.region);
  }

  /** @param {string} [place] Region the character is in; empty means not restricted. */
  static reachable(shop, hidden, place = "") {
    if (!shop.region) return true;
    return !Regions.isHidden(shop, hidden) && (!place || place === shop.region);
  }

  /** @returns {string[]} All region names in use, sorted. */
  static names(shops) {
    return [...new Set(shops.map(s => s.region).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  }

  /** Group shops by region, sorted by name; shops without a region come last. */
  static group(shops, hidden = []) {
    const names = Regions.names(shops);
    if (shops.some(s => !s.region)) names.push("");
    return names.map(region => ({
      region,
      hidden: !!region && hidden.includes(region),
      shops: shops.filter(s => s.region === region)
    }));
  }

  /** The group to show: the wanted region, or the first one if it has no shops (any more). */
  static active(groups, region) {
    return groups.find(g => g.region === region) ?? groups[0] ?? null;
  }
}
