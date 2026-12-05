import { describe, expect, it } from "vitest";

import { EnvValidationError, parsePublicEnv, parseServerEnv } from "@/lib/env/schema";

const validPublic = {
  NEXT_PUBLIC_SITE_URL: "https://originverse.org/",
  NEXT_PUBLIC_API_URL: "https://api.originverse.org",
};

describe("web environment validation", () => {
  it("parses public URLs and strips trailing slashes", () => {
    expect(parsePublicEnv(validPublic)).toEqual({
      NEXT_PUBLIC_SITE_URL: "https://originverse.org",
      NEXT_PUBLIC_API_URL: "https://api.originverse.org",
    });
  });

  it.each([
    [{ ...validPublic, NEXT_PUBLIC_API_URL: undefined }, "NEXT_PUBLIC_API_URL"],
    [{ ...validPublic, NEXT_PUBLIC_API_URL: "" }, "NEXT_PUBLIC_API_URL"],
    [{ ...validPublic, NEXT_PUBLIC_SITE_URL: "ftp://originverse.org" }, "NEXT_PUBLIC_SITE_URL"],
    [{ ...validPublic, NEXT_PUBLIC_SITE_URL: "not a url" }, "NEXT_PUBLIC_SITE_URL"],
  ])("rejects invalid public configuration (%#)", (source, key) => {
    expect(() => parsePublicEnv(source)).toThrow(EnvValidationError);
    expect(() => parsePublicEnv(source)).toThrow(key);
  });

  it("defaults the internal API URL to the public one and disables indexing", () => {
    const publicEnv = parsePublicEnv(validPublic);
    expect(parseServerEnv({}, publicEnv)).toEqual({
      apiInternalUrl: "https://api.originverse.org",
      siteIndexingEnabled: false,
    });
  });

  it("uses an explicit internal API URL", () => {
    const publicEnv = parsePublicEnv(validPublic);
    const env = parseServerEnv(
      { API_INTERNAL_URL: "http://api:4000", SITE_INDEXING_ENABLED: "true" },
      publicEnv,
    );
    expect(env).toEqual({ apiInternalUrl: "http://api:4000", siteIndexingEnabled: true });
  });

  it("rejects ambiguous boolean flags", () => {
    expect(() =>
      parseServerEnv({ SITE_INDEXING_ENABLED: "yes" }, parsePublicEnv(validPublic)),
    ).toThrow("SITE_INDEXING_ENABLED");
  });
});
