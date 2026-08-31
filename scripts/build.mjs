import { spawn } from "node:child_process";

// Keep the production build separate from Next's live development cache.
// Building into .next while `next dev` is running can briefly serve missing
// CSS assets, which makes unstyled images flash at their natural dimensions.
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
  env: { ...process.env, NEXT_DIST_DIR: ".next-build" },
  stdio: "inherit",
});

child.on("exit", code => process.exit(code ?? 1));
