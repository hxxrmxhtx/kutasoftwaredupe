import type { CheckedGenerator } from "../define";
import { MTH1W_FILL } from "./mth1w";
import { MPM2D_FILL } from "./mpm2d";

export const FILL: CheckedGenerator[] = [...MTH1W_FILL, ...MPM2D_FILL];
