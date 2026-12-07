import "server-only";
import { db } from "@/lib/demo/store";
import { mediaUrl } from "@/lib/site/media";
import type { MediaOption } from "./ImagePicker";

export function mediaOptions(): MediaOption[] {
  return db().media.map((m) => ({ url: mediaUrl(m), name: m.originalName, width: m.width, height: m.height }));
}
