import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import CinematicDirector from "@/components/celebration/cinematic/CinematicDirector";
import { createManualStoryboard, type DirectorMedia, type VisualObservation } from "@/lib/cinematicDirector";
import { invokeCinematicDirector } from "@/lib/cinematicApi";
import { readDirectorMedia } from "@/lib/cinematicMedia";

vi.mock("@/lib/cinematicApi", () => ({ invokeCinematicDirector: vi.fn() }));
vi.mock("@/lib/cinematicMedia", async (importOriginal) => ({ ...await importOriginal<typeof import("@/lib/cinematicMedia")>(), readDirectorMedia: vi.fn() }));

const file = new File(["real-video"], "race.mp4", { type: "video/mp4" });
let current: DirectorMedia;
function mediaItem(): DirectorMedia {
  return { id: "SRC-REAL1", file, kind: "video", url: "blob:local-race", duration: 12, width: 1920, height: 1080,
    samples: [{ sourceId: "SRC-REAL1", timecodeSeconds: 0.1, timecode: "0:00.1", dataUrl: "data:image/jpeg;base64,AAAA" }],
    manualNotes: "", analysis: null, audio: null, error: "" };
}
const observation: VisualObservation = { sourceId: "SRC-REAL1", timecode: "0:00.1", activities: "Children running", expressions: "Focused", background: "School track", lighting: "Daylight", strongestMoment: "Runners together", quality: "Clear sample", continuity: "Same track" };

beforeEach(() => {
  vi.clearAllMocks(); current = mediaItem();
  vi.mocked(readDirectorMedia).mockImplementation(async () => { current = mediaItem(); return current; });
  vi.mocked(invokeCinematicDirector).mockImplementation(async (body: Record<string, unknown>) => {
    if (body.action === "analyze") return { observations: [observation] } as never;
    if (body.action === "storyboard") {
      const storyboard = createManualStoryboard([current], body.brief as never);
      return { storyboard: { ...storyboard, concept: "AI concept from the real race", caption: "A day of effort and teamwork.", hashtags: ["#NethajiVidhyalayam"], audioMoodEstimate: "Energetic (AI estimate)" } } as never;
    }
    if (body.action === "scene") return { scene: { ...(body.currentScene as object), description: "Fresh verified source direction" } } as never;
    throw new Error("Unexpected request");
  });
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } });
  Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => "blob:export") });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
});

async function addMedia() {
  render(<CinematicDirector active />);
  fireEvent.change(screen.getByLabelText("Choose Director photos videos and audio"), { target: { files: [file] } });
  await screen.findByText("race.mp4");
}

describe("Cinematic Director staff workspace", () => {
  it("starts with an honest empty state and no fabricated story", () => {
    render(<CinematicDirector active />);
    expect(screen.getByText("Start with your actual school media")).toBeInTheDocument();
    expect(screen.queryByText(/AI concept/)).not.toBeInTheDocument();
    expect(invokeCinematicDirector).not.toHaveBeenCalled();
  });

  it("runs local intake, consented analysis, scene generation, editing, copying and exports", async () => {
    await addMedia();
    expect(within(screen.getByTestId("director-media-SRC-REAL1")).getByText(/1 KB/)).toBeInTheDocument();
    expect(within(screen.getByTestId("director-media-SRC-REAL1")).getByText(/1920×1080/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/I consent to sending reduced JPEG/));
    fireEvent.click(screen.getByRole("button", { name: "Analyze Visual Media" }));
    await screen.findByText("Children running");
    expect(invokeCinematicDirector).toHaveBeenCalledWith(expect.objectContaining({ action: "analyze", consent: true }), expect.any(AbortSignal));
    expect(vi.mocked(invokeCinematicDirector).mock.calls[0][0]).not.toHaveProperty("file");
    expect(vi.mocked(invokeCinematicDirector).mock.calls[0][0].samples).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Generate AI Storyboard" }));
    await waitFor(() => expect(screen.getByLabelText("Creative concept")).toHaveValue("AI concept from the real race"));
    expect(screen.getAllByTestId(/^director-scene-/)).toHaveLength(6);
    const durations = screen.getAllByLabelText("Scene duration (seconds)") as HTMLInputElement[];
    expect(durations.reduce((sum, input) => sum + Number(input.value), 0)).toBeCloseTo(30);
    fireEvent.change(durations[1], { target: { value: "8" } });
    expect(durations[1]).toHaveValue(8);
    expect(durations.reduce((sum, input) => sum + Number(input.value), 0)).toBeCloseTo(30);

    fireEvent.click(screen.getAllByRole("button", { name: "Copy Flow / Veo" })[0]);
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining("SRC-REAL1")));
    fireEvent.click(screen.getByRole("button", { name: "Copy All Prompts" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("All scene prompts copied"));
    fireEvent.click(screen.getByRole("button", { name: "Export JSON" }));
    expect(URL.createObjectURL).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Export Readable Text" }));
    expect(screen.getByRole("status")).toHaveTextContent("Readable storyboard text downloaded");

    fireEvent.click(screen.getAllByRole("button", { name: "Regenerate This Scene" })[0]);
    await waitFor(() => expect(screen.getAllByLabelText("Image / video description")[0]).toHaveValue("Fresh verified source direction"));
  }, 20000);

  it("cancels an in-flight analysis on explicit staff request without replaying it", async () => {
    await addMedia();
    vi.mocked(invokeCinematicDirector).mockImplementationOnce(async (_body, signal) => new Promise<never>((_resolve, reject) => {
      signal?.addEventListener("abort", () => reject(new DOMException("Stopped by staff", "AbortError")), { once: true });
    }) as never);
    fireEvent.click(screen.getByLabelText(/I consent to sending reduced JPEG/));
    fireEvent.click(screen.getByRole("button", { name: "Analyze Visual Media" }));
    fireEvent.click(await screen.findByRole("button", { name: "Stop Current Operation" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Stopped. No new AI request was started after cancellation"));
    expect(invokeCinematicDirector).toHaveBeenCalledTimes(1);
  });

  it("supports a manual storyboard without any AI request", async () => {
    await addMedia();
    fireEvent.change(screen.getByLabelText("Staff details / corrections"), { target: { value: "Confirmed school race on the track" } });
    fireEvent.click(screen.getByRole("button", { name: "Start Manual Storyboard" }));
    await waitFor(() => expect(screen.getAllByTestId(/^director-scene-/)).toHaveLength(6));
    expect(screen.getAllByLabelText("Image / video description")[0]).toHaveValue("Confirmed school race on the track");
    fireEvent.click(screen.getByRole("button", { name: "Remove race.mp4" }));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:local-race");
    expect(screen.getByRole("status")).toHaveTextContent("race.mp4 removed; its local browser URL was revoked.");
    expect(invokeCinematicDirector).not.toHaveBeenCalled();
  });

  it("explains missing consent instead of starting analysis", async () => {
    await addMedia();
    fireEvent.click(screen.getByRole("button", { name: "Analyze Visual Media" }));
    await screen.findByText("Confirm the reduced-sample AI transfer consent first.");
    expect(invokeCinematicDirector).not.toHaveBeenCalled();
  });
});
