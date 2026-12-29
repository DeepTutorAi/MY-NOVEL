// The places of the town that are finished, and where the code of each one comes from. A place loads when its turn comes.

import type { PlaceKey } from "../town-core";
import type { PlaceModule } from "../types";

export const PLACE_CODE: Partial<Record<PlaceKey, () => Promise<{ place: PlaceModule }>>> = {
  bridge: () => import("./bridge"),
  roofs: () => import("./roofs"),
  quay: () => import("./quay"),
  square: () => import("./square"),
  rink: () => import("./rink"),
  stop: () => import("./stop"),
  tram: () => import("./tram"),
  bakery: () => import("./bakery"),
  room: () => import("./room"),
  harbour: () => import("./harbour"),
  hill: () => import("./hill"),
  clock: () => import("./clock"),
  house: () => import("./house"),
  toys: () => import("./toys"),
  soup: () => import("./soup"),
  station: () => import("./station"),
};
