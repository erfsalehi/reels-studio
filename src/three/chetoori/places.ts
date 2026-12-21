import { fenjan } from "./fenjan";
import { abgardesh } from "./abgardesh";
import { bazaarLift } from "./bazaar-lift";
import { aftab } from "./aftab";
import { chapar } from "./chapar";
import { sunseat } from "./sunseat";
import { falls } from "./falls";
import { waterLibrary } from "./water-library";
import { tideoven } from "./tideoven";
import { spiral } from "./spiral";
import { yalda } from "./yalda";
import { chelle } from "./chelle";
import { cake } from "./cake";
import { bagel } from "./bagel";
import { rain } from "./rain";
import { elevator } from "./elevator";
import { echo } from "./echo";
import type { Place } from "./place";
export const places: Record<string, Place> = {
  fenjan,
  abgardesh,
  bazaarLift,
  bazaarReturn: bazaarLift,
  aftab,
  chapar,
  chaparRelay: chapar,
  sunseat,
  echo,
  elevator,
  rain,
  bagel,
  cake,
  yalda,
  chelle,
  spiral,
  spiralRecut: spiral,
  tideoven,
  falls,
  waterLibrary,
};
