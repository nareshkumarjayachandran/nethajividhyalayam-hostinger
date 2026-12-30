import { createManualStoryboard, DIRECTOR_FORMATS, directorQa, resizeScene, retimeScenes, scenePrompt, schoolUniformForGeneration, storyboardText, suggestStickerPack, type DirectorBrief, type DirectorMedia, type StoryboardScene } from "@/lib/cinematicDirector";

const brief: DirectorBrief = { occasion: "Annual Sports Meet", eventDate: "2026-12-30", goals: "Show the real activities", targetSeconds: 30, formatId: "reels" };
const media: DirectorMedia[] = [{ id: "SRC-REAL1", file: new File(["video"], "race.mp4", { type: "video/mp4" }), kind: "video", url: "blob:local", duration: 12, width: 1920, height: 1080, samples: [], manualNotes: "Children running on the school track", analysis: null, audio: null, error: "" }];
const phases = ["opening", "introduction", "journey", "highlights", "climax", "closing"] as const;
const scenes: StoryboardScene[] = phases.map((phase, index) => ({ id: `scene-${index}`, phase, start: 0, duration: 5, sourceIds: phase === "closing" ? [] : ["SRC-REAL1"], sourceIn: 0, sourceOut: 5, purpose: "purpose", description: "actual race", subjectsAction: "running", cameraMotion: "original camera", lightingGrade: "natural", backgroundMotion: "actual background", stickerName: "Sports", stickerPlacement: "edge", stickerTiming: "1s", motionGraphics: "none", title: "", beatSync: "confirm by listening", entryTransition: "cut", exitTransition: "cut", preservation: "Preserve original people and uniforms", negativePrompt: "no new people", editorDirections: "use source" }));

describe("AI Cinematic Director timeline", () => {
  it("keeps all six scenes contiguous and exactly on target with decimal apportioning", () => {
    const result = retimeScenes(scenes.map((scene, index) => ({ ...scene, duration: index + 1 })), 30, media);
    expect(result.reduce((sum, scene) => sum + scene.duration, 0)).toBeCloseTo(30, 8);
    result.forEach((scene, index) => { if (index) expect(scene.start).toBeCloseTo(result[index - 1].start + result[index - 1].duration, 8); });
  });
  it("handles an empty duration-weight set without losing target time", () => {
    const result = retimeScenes(scenes.map((scene) => ({ ...scene, duration: 0 })), 15, media);
    expect(result.reduce((sum, scene) => sum + scene.duration, 0)).toBe(15);
    expect(result.every((scene) => scene.duration >= 1)).toBe(true);
  });
  it("rebalances a neighbour when one scene duration changes", () => {
    const result = resizeScene(scenes, "scene-1", 8, 30, media);
    expect(result[1].duration).toBe(8);
    expect(result.reduce((sum, scene) => sum + scene.duration, 0)).toBeCloseTo(30, 8);
  });
  it("clamps source ranges to measured video duration and clears photo-like closing ranges", () => {
    const result = retimeScenes(scenes.map((scene) => ({ ...scene, sourceIn: 11.8, sourceOut: 40 })), 30, media);
    expect(result[0].sourceIn).toBeLessThan(12);
    expect(result[0].sourceOut).toBeLessThanOrEqual(12);
    expect(result[5].sourceOut).toBe(0);
  });
});

describe("school rules and source-linked prompts", () => {
  it("uses pure white for the IST Monday even near a UTC weekday boundary", () => {
    const uniform = schoolUniformForGeneration(new Date("2026-12-27T19:00:00Z"));
    expect(uniform.monday).toBe(true);
    expect(uniform.prompt).toContain("pure white #FFFFFF");
    expect(uniform.prompt).not.toContain("Regular uniform:");
  });
  it("uses orange and khaki for a non-Monday in IST", () => {
    const uniform = schoolUniformForGeneration(new Date("2026-12-28T19:00:00Z"));
    expect(uniform.monday).toBe(false);
    expect(uniform.prompt).toContain("#D77A32");
    expect(uniform.prompt).toContain("#C7B28B");
  });
  it.each(["flow", "kling", "universal", "editor"] as const)("creates a copyable %s prompt with source and identity constraints", (tool) => {
    const prompt = scenePrompt(scenes[0], brief, tool, new Date("2026-12-28T12:00:00Z"));
    expect(prompt).toContain("SRC-REAL1");
    expect(prompt).toContain("1080×1920");
    expect(prompt).toContain("Negative prompt:");
    expect(prompt).toContain("Never recolour authentic uploaded media");
    expect(prompt).toContain("fixed exported graphics");
  });
  it("does not promise a generator can create the whole target movie", () => {
    expect(scenePrompt(scenes[0], brief, "flow")).toContain("Do not promise a generator can produce the full timeline");
  });
});

describe("manual fallback, exports and QA", () => {
  it("creates a source-linked manual structure without inventing an event", () => {
    const result = createManualStoryboard(media, brief);
    expect(result.scenes).toHaveLength(6);
    expect(result.scenes[0].sourceIds).toEqual(["SRC-REAL1"]);
    expect(result.scenes[0].description).toBe("Children running on the school track");
    expect(result.caption).toBe("");
  });
  it("exports readable source references and the selected format", () => {
    const storyboard = createManualStoryboard(media, brief);
    const text = storyboardText(storyboard, brief);
    expect(text).toContain("SRC-REAL1");
    expect(text).toContain("1080×1920");
    expect(text).toContain("NETHAJI VIDHYALAYAM");
  });
  it("checks contiguity, sources and fixed closing branding", () => {
    const storyboard = createManualStoryboard(media, brief);
    const checks = directorQa(storyboard, brief, media);
    expect(checks.slice(0, 5).every((check) => check.pass)).toBe(true);
    expect(checks.slice(5).every((check) => !check.pass)).toBe(true);
  });
  it.each([["School Excursion", "excursion"], ["Sports Day", "sports"], ["Annual Day", "annual"], ["Diwali", "diwali"], ["Christmas", "christmas"], ["Republic Day", "patriotic"]])("selects relevant stickers for %s", (occasion, expected) => {
    expect(suggestStickerPack(occasion)).toBe(expected);
  });
  it("offers the requested social and 4K output dimensions", () => {
    expect(DIRECTOR_FORMATS.map((format) => `${format.width}x${format.height}`)).toEqual(["1080x1920", "1080x1350", "1920x1080", "2160x3840", "3840x2160"]);
  });
});
