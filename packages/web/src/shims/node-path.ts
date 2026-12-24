export const join = (...parts: string[]) => parts.join("/");
export const dirname = (p: string) => p.split("/").slice(0, -1).join("/");
export const resolve = (...parts: string[]) => parts.join("/");