import { chmodSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function validateAlibi(bytes: Buffer): void {
  if (bytes.length === 0 || bytes[bytes.length - 1] !== 0x0a) {
    throw new Error("alibi.txt must contain exactly one final LF.");
  }
  if (bytes.subarray(0, -1).includes(0x0a)) {
    throw new Error("alibi.txt must be a single line with no embedded LF.");
  }

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("alibi.txt must be valid UTF-8.");
  }

  const line = text.slice(0, -1);
  if (line.length === 0 || line.trim().length === 0) {
    throw new Error("alibi.txt must contain a nonempty line.");
  }
  if ([...line].length > 140) {
    throw new Error("The alibi must not exceed 140 Unicode code points.");
  }
  if (/[\p{Cc}\u2028\u2029]/u.test(line)) {
    throw new Error("The alibi must not contain control or line-separator characters.");
  }
}

try {
  const bytes = readFileSync(new URL("./alibi.txt", import.meta.url));
  validateAlibi(bytes);

  const outputDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (outputDir !== undefined) {
    if (outputDir.length === 0) {
      throw new Error("MAKEFUN_OUTPUT_DIR must not be empty.");
    }
    if (!statSync(outputDir).isDirectory()) {
      throw new Error("MAKEFUN_OUTPUT_DIR must name an existing directory.");
    }

    const entryPath = join(outputDir, "entry.txt");
    writeFileSync(entryPath, bytes, { mode: 0o644 });
    chmodSync(entryPath, 0o644);
  }

  process.stdout.write(bytes);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Router alibi: ${message}\n`);
  process.exitCode = 1;
}
