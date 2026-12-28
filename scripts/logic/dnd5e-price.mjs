import { COIN_VALUES } from "./coins.mjs";

/**
 * Price of one unit of a D&D 5e item in copper pieces, or null if it has none.
 * Ammunition is priced per bundle (20 arrows for 1 gp), everything else per piece.
 * @param {{type: string, system: object}} item  An item document or its data.
 */
export function unitPrice(item) {
  const { value, denomination } = item?.system?.price ?? {};
  if (!(value > 0) || !COIN_VALUES[denomination]) return null;
  const bundle = isAmmunition(item) ? Math.max(1, item.system.quantity ?? 1) : 1;
  return Math.max(1, Math.round((value * COIN_VALUES[denomination]) / bundle));
}

export function isAmmunition(item) {
  return item?.type === "consumable" && item.system?.type?.value === "ammo";
}
