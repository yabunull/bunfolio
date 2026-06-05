import { describe, expect, test } from "bun:test";
import { parseArgs } from "./cli.ts";

describe("parseArgs", () => {
  test("引数なしはデフォルト値", () => {
    expect(parseArgs([])).toEqual({ dir: ".", port: 3000, open: true });
  });

  test("位置引数で dir を指定", () => {
    expect(parseArgs(["./docs"]).dir).toBe("./docs");
  });

  test("--port <n> でポート指定", () => {
    expect(parseArgs(["--port", "8080"]).port).toBe(8080);
  });

  test("-p <n> でも同様", () => {
    expect(parseArgs(["-p", "8080"]).port).toBe(8080);
  });

  test("--port=<n> 形式も受け付ける", () => {
    expect(parseArgs(["--port=8080"]).port).toBe(8080);
  });

  test("port は 1 から 65535 の整数のみ受け付ける", () => {
    expect(parseArgs(["--port", "1"]).port).toBe(1);
    expect(parseArgs(["--port", "65535"]).port).toBe(65535);
  });

  test("不正な port はエラーにする", () => {
    const invalidCases = [
      ["--port", "abc"],
      ["--port", "0"],
      ["--port", "65536"],
      ["--port"],
      ["--port=abc"],
      ["--port=0"],
      ["--port=65536"],
    ];

    for (const argv of invalidCases) {
      expect(() => parseArgs(argv)).toThrow(
        "--port must be an integer between 1 and 65535",
      );
    }
  });

  test("--no-open で open=false", () => {
    expect(parseArgs(["--no-open"]).open).toBe(false);
  });

  test("位置引数とフラグの混在", () => {
    expect(parseArgs(["./sample", "--port", "9000", "--no-open"])).toEqual({
      dir: "./sample",
      port: 9000,
      open: false,
    });
  });

  test("フラグの後ろに位置引数を置いても拾う", () => {
    expect(parseArgs(["--no-open", "./docs"]).dir).toBe("./docs");
  });
});
