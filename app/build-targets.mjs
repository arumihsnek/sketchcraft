// The browsers the interface is built for (vite.config.ts and the two page builds), in one place.
// The desktop app runs in the system's web view: macOS 10.15 (Catalina) can have WebKit from Safari 13, which
// parses neither `??=` nor class fields, so the script is lowered for it (a newer syntax there is a parse error and a
// black window, #665). tests/oldwebkit-build.test.ts checks the built script still parses for the oldest of these.
export const OLDEST_WEBKIT = "safari13";
export const BUILD_TARGETS = [OLDEST_WEBKIT, "chrome100", "firefox100"];
