import { spawn } from "node:child_process";

// Keep the production build separate from Next's live development cache.
// Building into .next while `next dev` is running can briefly serve missing
// CSS assets, which makes unstyled images flash at their natural dimensions.
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
  // Use .next in CI (like AWS Amplify) so the deploy succeeds, but .next-build locally to protect dev.
  env: { ...process.env, NEXT_DIST_DIR: (process.env.CI || process.env.AWS_APP_ID) ? ".next" : ".next-build" },
  stdio: "inherit",
});

child.on("exit", code => process.exit(code ?? 1));
