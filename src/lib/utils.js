import { twMerge } from "tailwind-merge";

function toClassNames(value) {
  if (!value) return [];
  if (typeof value === "string" || typeof value === "number") return [String(value)];
  if (Array.isArray(value)) return value.flatMap(toClassNames);
  if (typeof value === "object") {
    return Object.entries(value)
      .filter(([, enabled]) => Boolean(enabled))
      .map(([className]) => className);
  }
  return [];
}

export function cn(...inputs) {
  return twMerge(inputs.flatMap(toClassNames).join(" "));
}
