import { spawn } from "node:child_process";

// Standard Next.js build. The standalone output mode (next.config.ts) produces
// a self-contained .next/standalone folder that Docker copies into the final
// image — no node_modules needed at runtime.
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
  env: { ...process.env },
  stdio: "inherit",
});

child.on("exit", code => process.exit(code ?? 1));
