export const readFileSync = () => { throw new Error("node:fs is not available in the browser"); };
export const readdirSync = () => { throw new Error("node:fs is not available in the browser"); };
export const existsSync = () => false;
