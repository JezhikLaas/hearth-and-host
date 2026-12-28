import { DaggerheartAdapter } from "./daggerheart-adapter.mjs";
import { Dnd5eAdapter } from "./dnd5e-adapter.mjs";

const ADAPTERS = [DaggerheartAdapter, Dnd5eAdapter];

/** The adapter of the running game system. Set once on init; null in unsupported systems. */
export let system = null;

export function selectSystem(systemId) {
  system = ADAPTERS.find(a => a.id === systemId) ?? null;
  return system;
}
