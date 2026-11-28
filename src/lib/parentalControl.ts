import type { Channel } from "@/types/iptv";

export const PARENTAL_PIN = "5229";

const ADULT_REGEX =
  /\b(adultos?|adult|xxx|\+18|18\+|sexual|sextreme|sex\b|porn|er[oó]tic[oa]?|playboy|venus|penthouse|hustler|brazzers|vivid|dorcel|redlight|private\s?tv|babes|hot\s?tv)\b/i;

export function isAdultCategory(group?: string): boolean {
  if (!group) return false;
  return ADULT_REGEX.test(group);
}

export function isAdultChannel(channel: Pick<Channel, "name" | "group">): boolean {
  return isAdultCategory(channel.group) || ADULT_REGEX.test(channel.name);
}
