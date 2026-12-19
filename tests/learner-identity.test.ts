import { describe, it, expect } from "vitest";
import { getUserInitials } from "../src/lib/utils";

describe("Learner Identity & Dynamic Initials Calculation", () => {
  it("should calculate correct initials for full names", () => {
    expect(getUserInitials("Aarav Patel")).toBe("AP");
    expect(getUserInitials("Vikram Sharma")).toBe("VS");
    expect(getUserInitials("Pooja Nair")).toBe("PN");
    expect(getUserInitials("John Doe")).toBe("JD");
  });

  it("should calculate correct initials for single-word names", () => {
    expect(getUserInitials("Admin")).toBe("AD");
    expect(getUserInitials("Aarav")).toBe("AA");
    expect(getUserInitials("A")).toBe("A");
  });

  it("should handle multi-word names with whitespace and trim properly", () => {
    expect(getUserInitials("  Aarav   Kumar   Patel  ")).toBe("AP");
    expect(getUserInitials("Mary Jane Watson")).toBe("MW");
  });

  it("should safely default to 'U' for empty or missing names", () => {
    expect(getUserInitials(null)).toBe("U");
    expect(getUserInitials(undefined)).toBe("U");
    expect(getUserInitials("")).toBe("U");
    expect(getUserInitials("   ")).toBe("U");
  });

  it("should NEVER hardcode 'SD' as the default or fallback identity", () => {
    expect(getUserInitials(null)).not.toBe("SD");
    expect(getUserInitials("")).not.toBe("SD");
    expect(getUserInitials("Aarav Patel")).not.toBe("SD");
  });
});
