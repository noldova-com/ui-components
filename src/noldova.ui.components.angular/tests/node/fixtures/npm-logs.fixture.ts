/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class NpmLogsFixture {
  public static readonly REQUESTS: readonly string[] = Array.from({ length: 7 }, (_, t) => `${t + 1} http fetch GET 200 https://registry.npmjs.org/package-${t}/-/package-${t}-1.0.0.tgz 12ms (cache miss)`);
  public static readonly STALLED: readonly string[] = [...NpmLogsFixture.REQUESTS, "8 error code ETIMEDOUT", "9 error syscall read", "10 error errno -60"];
  public static readonly RESET: readonly string[] = [...NpmLogsFixture.REQUESTS, "8 error code ECONNRESET", "9 error syscall read", "10 error errno -54"];
  public static readonly ABORTED: readonly string[] = [...NpmLogsFixture.REQUESTS, "8 error code ECONNRESET", "9 error network aborted"];
  public static readonly CONNECTING: readonly string[] = [...NpmLogsFixture.REQUESTS, "8 error code ETIMEDOUT", "9 error syscall connect", "10 error errno -60"];
  public static readonly OTHER: readonly string[] = [...NpmLogsFixture.REQUESTS, "8 error code EINTEGRITY", "9 error syscall read"];
  public static readonly TARBALL: string = "https://registry.npmjs.org/@esbuild/darwin-x64/-/darwin-x64-0.28.2.tgz";
  public static readonly CUT: readonly string[] = [`8 http fetch GET 200 ${NpmLogsFixture.TARBALL} 30ms (cache miss)`,
    "9 verbose reify failed optional dependency /Users/runner/work/kit/node_modules/@esbuild/darwin-x64"];
  public static readonly SERVER_ERROR: readonly string[] = [`8 http fetch GET 503 ${NpmLogsFixture.TARBALL} 30ms attempt #3`,
    "9 verbose reify failed optional dependency D:\\work\\kit\\node_modules\\@esbuild\\darwin-x64"];
  public static readonly CACHED: readonly string[] = [`8 http fetch GET 200 ${NpmLogsFixture.TARBALL} 2ms (cache hit)`,
    "9 verbose reify failed optional dependency /Users/runner/work/kit/node_modules/@esbuild/darwin-x64"];
  public static readonly UNFETCHED: readonly string[] = ["8 verbose reify failed optional dependency /Users/runner/work/kit/node_modules/fsevents"];
  public static readonly LEFT_OUT_CUT: readonly string[] = [...NpmLogsFixture.REQUESTS, ...NpmLogsFixture.CUT];
  public static readonly LEFT_OUT_SERVER_ERROR: readonly string[] = [...NpmLogsFixture.REQUESTS, ...NpmLogsFixture.SERVER_ERROR];
  public static readonly LEFT_OUT_CACHED: readonly string[] = [...NpmLogsFixture.REQUESTS, ...NpmLogsFixture.CACHED];
  public static readonly LEFT_OUT_UNFETCHED: readonly string[] = [...NpmLogsFixture.REQUESTS, ...NpmLogsFixture.UNFETCHED];
  public static readonly LEFT_OUT_BOTH: readonly string[] = [...NpmLogsFixture.REQUESTS, ...NpmLogsFixture.CUT, ...NpmLogsFixture.UNFETCHED.map(t => t.replace(/^8/, "10"))];
}
