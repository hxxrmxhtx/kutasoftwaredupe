import type { CheckedGenerator } from "../define";
import { MTH1W_FILL } from "./mth1w";
import { MPM2D_FILL } from "./mpm2d";
import { MCR3U_FILL } from "./mcr3u";

export const FILL: CheckedGenerator[] = [...MTH1W_FILL, ...MPM2D_FILL, ...MCR3U_FILL];
