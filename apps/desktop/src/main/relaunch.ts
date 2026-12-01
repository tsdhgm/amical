import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { app } from "electron";
import { getRelaunchArgs } from "./launch-options";

// Waits for the process whose id is $0 to exit, then starts the app again.
const WAIT_THEN_START =
  'while kill -0 "$0" 2>/dev/null; do sleep 0.1; done; exec "$@"';

// The launcher to start again: the AppImage file, or the shell wrapper that
// sits next to the real binary (see postPackage in forge.config.ts).
function getLinuxLauncherPath(): string {
  if (process.env.APPIMAGE) return process.env.APPIMAGE;
  const wrapperPath = process.execPath.replace(/\.bin$/, "");
  return existsSync(wrapperPath) ? wrapperPath : process.execPath;
}

/**
 * Schedules a restart of the app; the caller still has to quit.
 *
 * On Linux, app.relaunch() starts the new instance with the no_new_privs flag
 * set. The setuid sandbox helper then cannot become root, the zygote exits,
 * and the new instance aborts at startup. So packaged Linux builds start a
 * detached shell instead, which waits for this process to exit (the
 * single-instance lock must be free) and then runs the launcher.
 */
export function relaunchApp(): void {
  const args = getRelaunchArgs();
  if (process.platform !== "linux" || !app.isPackaged) {
    app.relaunch({ args });
    return;
  }
  const child = spawn(
    "/bin/sh",
    [
      "-c",
      WAIT_THEN_START,
      String(process.pid),
      getLinuxLauncherPath(),
      ...args,
    ],
    { detached: true, stdio: "ignore" },
  );
  child.unref();
}
