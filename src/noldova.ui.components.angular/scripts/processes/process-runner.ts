/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { spawn } from "node:child_process";

import { ProcessResult } from "../process-result.ts";
import { ProcessTimeoutException } from "./process-timeout.exception.ts";
import { ProcessException } from "./process.exception.ts";

export class ProcessRunner {
  private static readonly OUTPUT_LIMIT: number = 16 * 1024 * 1024;

  public captureAsync(command: string, commandArguments: readonly string[], directory: string, timeout: number | null, environment?: NodeJS.ProcessEnv): Promise<ProcessResult> {
    return new Promise<ProcessResult>((resolve, reject) => {
      const child = spawn(command, [...commandArguments], { cwd: directory, shell: false, stdio: ["ignore", "pipe", "pipe"], windowsHide: true, env: environment ?? process.env });
      const output: Buffer[] = [];
      const errorOutput: Buffer[] = [];
      let size = 0;
      let failure: ProcessException | null = null;
      const stop = (t: ProcessException): void => {
        failure ??= t;
        child.kill();
      };
      const receive = (chunks: Buffer[], chunk: Buffer): void => {
        size += chunk.length;
        if (size > ProcessRunner.OUTPUT_LIMIT)
          stop(new ProcessException(`"${command}" wrote more than ${ProcessRunner.OUTPUT_LIMIT} bytes.`));
        else
          chunks.push(chunk);
      };
      const timer = timeout === null ? undefined : setTimeout(() => stop(new ProcessTimeoutException(`"${command}" did not finish within ${timeout} ms.`)), timeout);
      child.stdout.on("data", (t: Buffer) => receive(output, t));
      child.stderr.on("data", (t: Buffer) => receive(errorOutput, t));
      child.on("error", t => stop(new ProcessException(`"${command}" could not start.`, { cause: t })));
      child.on("close", t => {
        clearTimeout(timer);
        if (failure === null)
          resolve(new ProcessResult(t, Buffer.concat(output).toString("utf8"), Buffer.concat(errorOutput).toString("utf8")));
        else
          reject(failure);
      });
    });
  }

  // Runs the command, hands read each whole line of its output and its error output, and shows each line read keeps, on the stream it came on.
  public runReadingLinesAsync(command: string, commandArguments: readonly string[], directory: string, environment: NodeJS.ProcessEnv, read: (line: string) => boolean): Promise<number | null> {
    return new Promise<number | null>((resolve, reject) => {
      const child = spawn(command, [...commandArguments], { cwd: directory, shell: false, stdio: ["inherit", "pipe", "pipe"], env: environment });
      const flushes = [ProcessRunner.readLines(child.stdout, process.stdout, read), ProcessRunner.readLines(child.stderr, process.stderr, read)];
      child.on("error", t => reject(new ProcessException(`"${command}" could not start.`, { cause: t })));
      child.on("close", t => {
        for (const flush of flushes)
          flush();
        resolve(t);
      });
    });
  }

  // Hands read each whole line from the stream and writes those it keeps to the output; gives what reads and writes an unended last line.
  private static readLines(stream: NodeJS.ReadableStream, output: NodeJS.WritableStream, read: (line: string) => boolean): () => void {
    let rest = "";
    const show = (line: string, end: string): void => {
      if (read(line))
        output.write(`${line}${end}`);
    };
    stream.setEncoding("utf8");
    stream.on("data", (t: string) => {
      const lines = `${rest}${t}`.split("\n");
      rest = lines.pop() ?? "";
      for (const line of lines)
        show(line, "\n");
    });
    return () => {
      if (rest.length > 0)
        show(rest, "");
      rest = "";
    };
  }

  public runAsync(command: string, commandArguments: readonly string[], directory: string, environment?: NodeJS.ProcessEnv): Promise<number | null> {
    return new Promise<number | null>((resolve, reject) => {
      const child = spawn(command, [...commandArguments], { cwd: directory, shell: false, stdio: "inherit", env: environment ?? process.env });
      child.on("error", t => reject(new ProcessException(`"${command}" could not start.`, { cause: t })));
      child.on("close", t => resolve(t));
    });
  }
}
