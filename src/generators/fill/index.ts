import type { CheckedGenerator } from "../define";
import { MTH1W_FILL } from "./mth1w";
import { MPM2D_FILL } from "./mpm2d";
import { MCR3U_FILL } from "./mcr3u";
import { MHF4U_FILL } from "./mhf4u";
import { MCV4U_FILL } from "./mcv4u";
import { MDM4U_FILL } from "./mdm4u";
import { THIN2 } from "./thin2";

export const FILL: CheckedGenerator[] = [...MTH1W_FILL, ...MPM2D_FILL, ...MCR3U_FILL, ...MHF4U_FILL, ...MCV4U_FILL, ...MDM4U_FILL, ...THIN2];
