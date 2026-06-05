// CLI 引数の型
export type Args = {
  dir: string; // 対象ディレクトリ
  port: number; // 待ち受けポート
  open: boolean; // 起動時にブラウザを自動で開くか
};

export class CliError extends Error {
  override name = "CliError";
}

function parsePort(value: string | undefined): number {
  if (!value || !/^\d+$/.test(value)) {
    throw new CliError("--port must be an integer between 1 and 65535");
  }
  const port = Number(value);
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
    throw new CliError("--port must be an integer between 1 and 65535");
  }
  return port;
}

// process.argv からオプションを取り出して Args を組み立てる。
// 対応: <dir>, --port <n> / -p / --port=<n>, --no-open, --help / -h
export function parseArgs(argv: string[]): Args {
  const args: Args = { dir: ".", port: 3000, open: true };
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--port" || a === "-p") {
      args.port = parsePort(argv[++i]);
    } else if (a.startsWith("--port=")) {
      args.port = parsePort(a.slice("--port=".length));
    } else if (a === "--no-open") {
      args.open = false;
    } else if (a === "--help" || a === "-h") {
      console.log("Usage: bunfolio [dir] [--port <n>] [--no-open]");
      process.exit(0);
    } else {
      rest.push(a);
    }
  }
  // フラグ以外の最初の引数をディレクトリとして扱う
  if (rest[0]) args.dir = rest[0];
  return args;
}

// OS ごとの既定ブラウザで URL を開く。失敗しても致命的ではないので握りつぶす。
export async function openBrowser(url: string): Promise<void> {
  const cmd =
    process.platform === "darwin"
      ? ["open", url]
      : process.platform === "win32"
        ? ["cmd", "/c", "start", "", url]
        : ["xdg-open", url];
  try {
    Bun.spawn(cmd, { stdout: "ignore", stderr: "ignore" });
  } catch {
    // ignore
  }
}
