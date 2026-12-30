import { DIRECTOR_LIMITS, formatBytes, formatMediaTime, mediaOrientation, validateDirectorFile } from "@/lib/cinematicMedia";

describe("Director media validation", () => {
  it("accepts supported school media", () => {
    expect(validateDirectorFile(new File(["x"], "event.mp4", { type: "video/mp4" }), 0, 0)).toBeNull();
    expect(validateDirectorFile(new File(["x"], "photo.webp", { type: "image/webp" }), 0, 0)).toBeNull();
    expect(validateDirectorFile(new File(["x"], "voice.wav", { type: "audio/wav" }), 0, 0)).toBeNull();
  });
  it("rejects empty and unsupported files", () => {
    expect(validateDirectorFile(new File([], "empty.mp4", { type: "video/mp4" }), 0, 0)).toContain("empty");
    expect(validateDirectorFile(new File(["x"], "notes.pdf", { type: "application/pdf" }), 0, 0)).toContain("choose");
  });
  it("enforces count, per-kind and combined local limits", () => {
    expect(validateDirectorFile(new File(["x"], "one.jpg", { type: "image/jpeg" }), DIRECTOR_LIMITS.files, 0)).toContain("at most");
    expect(validateDirectorFile(new File(["x"], "one.jpg", { type: "image/jpeg" }), 0, DIRECTOR_LIMITS.total)).toContain("combined");
  });
  it("formats real metadata without guessing missing values", () => {
    expect(formatBytes(1024 * 1024)).toBe("1.0 MB");
    expect(formatMediaTime(65.25)).toBe("1:05.3");
    expect(formatMediaTime(null)).toBe("Duration unavailable");
    expect(mediaOrientation(1920, 1080)).toBe("Landscape");
    expect(mediaOrientation(null, null)).toBe("Orientation unavailable");
  });
});
