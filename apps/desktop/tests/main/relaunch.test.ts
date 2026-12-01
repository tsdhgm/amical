import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { app } from "electron";

const { spawn, unref } = vi.hoisted(() => {
  const unref = vi.fn();
  return { unref, spawn: vi.fn(() => ({ unref })) };
});
vi.mock("node:child_process", () => ({ spawn, default: { spawn } }));

import { relaunchApp } from "../../src/main/relaunch";

const original = {
  argv: process.argv,
  platform: process.platform,
  execPath: process.execPath,
  appImage: process.env.APPIMAGE,
  packaged: app.isPackaged,
};
const set = (target: object, key: string, value: unknown) =>
  Object.defineProperty(target, key, { value, configurable: true });

beforeEach(() => {
  vi.clearAllMocks();
  process.argv = ["Amical.bin", "--ozone-platform=x11", "--silent-start"];
  delete process.env.APPIMAGE;
});
afterEach(() => {
  process.argv = original.argv;
  set(process, "platform", original.platform);
  set(process, "execPath", original.execPath);
  set(app, "isPackaged", original.packaged);
  if (original.appImage === undefined) delete process.env.APPIMAGE;
  else process.env.APPIMAGE = original.appImage;
});

it("uses Electron's relaunch outside packaged Linux builds", () => {
  set(process, "platform", "darwin");
  set(app, "isPackaged", true);
  relaunchApp();
  set(process, "platform", "linux");
  set(app, "isPackaged", false);
  relaunchApp();
  expect(app.relaunch).toHaveBeenCalledTimes(2);
  expect(app.relaunch).toHaveBeenCalledWith({ args: ["--ozone-platform=x11"] });
  expect(spawn).not.toHaveBeenCalled();
});

it("starts a detached shell that waits for this process on packaged Linux", () => {
  set(process, "platform", "linux");
  set(app, "isPackaged", true);
  set(process, "execPath", "/nonexistent/amical/Amical.bin");
  relaunchApp();
  expect(app.relaunch).not.toHaveBeenCalled();
  expect(spawn).toHaveBeenCalledWith(
    "/bin/sh",
    [
      "-c",
      expect.stringContaining('kill -0 "$0"'),
      String(process.pid),
      "/nonexistent/amical/Amical.bin",
      "--ozone-platform=x11",
    ],
    { detached: true, stdio: "ignore" },
  );
  expect(unref).toHaveBeenCalledOnce();
});

it("restarts the AppImage file rather than the mounted binary", () => {
  set(process, "platform", "linux");
  set(app, "isPackaged", true);
  process.env.APPIMAGE = "/home/user/Amical.AppImage";
  relaunchApp();
  expect(spawn).toHaveBeenCalledWith(
    "/bin/sh",
    expect.arrayContaining(["/home/user/Amical.AppImage"]),
    expect.anything(),
  );
});
