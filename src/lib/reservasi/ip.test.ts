import { describe, expect, it } from "vitest";
import { ambilIp, hashIp } from "./ip";

describe("ambilIp", () => {
  it("mengambil IP pertama dari x-forwarded-for lalu x-real-ip", () => {
    expect(
      ambilIp(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" })),
    ).toBe("203.0.113.7");
    expect(ambilIp(new Headers({ "x-real-ip": "203.0.113.8" }))).toBe(
      "203.0.113.8",
    );
    expect(ambilIp(new Headers())).toBeNull();
  });
});

describe("hashIp", () => {
  it("menghasilkan hash HMAC-SHA256 yang deterministik dan bergantung salt", () => {
    const hash = hashIp("203.0.113.7", "salt-a");

    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashIp("203.0.113.7", "salt-a")).toBe(hash);
    expect(hashIp("203.0.113.7", "salt-b")).not.toBe(hash);
  });
});
