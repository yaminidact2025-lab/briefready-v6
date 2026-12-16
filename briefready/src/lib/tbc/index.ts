import { TBC, type Status } from "@/lib/schema";

const TBC_SUFFIX = /\s*\[TO BE CONFIRMED: Pending Client Response\]\s*$/;

export const stripTBC = (s: string) => s.replace(TBC_SUFFIX, "").trim();

/** TBC lock: any status other than CONFIRMED always ends with the TBC label. Editing text cannot remove it. */
export const lockTBC = (s: string, status: Status) =>
  status === "CONFIRMED" ? stripTBC(s) : `${stripTBC(s)} ${TBC}`;
