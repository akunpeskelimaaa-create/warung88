import { describe, expect, it } from "vitest";
import { ambilIp, hashIp } from "./ip";

describe("ambilIp", () => {
  it("mengutamakan header Vercel lalu x-real-ip lalu x-forwarded-for", () => {
    expect(
      ambilIp(
        new Headers({
          "x-vercel-forwarded-for": "203.0.113.9, 10.0.0.2",
          "x-real-ip": "203.0.113.8",
          "x-forwarded-for": "203.0.113.7, 10.0.0.1",
        }),
      ),
    ).toBe("203.0.113.9");
    expect(
      ambilIp(
        new Headers({
          "x-real-ip": "203.0.113.8",
          "x-forwarded-for": "203.0.113.7",
        }),
      ),
    ).toBe("203.0.113.8");
    expect(
      ambilIp(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" })),
    ).toBe("203.0.113.7");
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
