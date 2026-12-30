import type {} from "../_shared/ai-gateway/models.d.ts";
import {
  GatewayError,
  OperationFailedError,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
  RequestRejectedError,
  streamResponse,
} from "npm:@lovable.dev/ai-gateway@0.4.1";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { hasCelebrationStaffRole } from "../_shared/celebrationSocial.ts";

const respond = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

const observationSchema = z.object({
  sourceId: z.string(), timecode: z.string(), activities: z.string(), expressions: z.string(), background: z.string(),
  lighting: z.string(), strongestMoment: z.string(), quality: z.string(), continuity: z.string(),
}).strict();
const analysisSchema = z.object({ sourceId: z.string(), status: z.enum(["analyzed", "manual", "unavailable"]), observations: z.array(observationSchema), note: z.string() }).strict();
const mediaSchema = z.object({
  sourceId: z.string().regex(/^SRC-[A-F0-9-]+$/), name: z.string().max(240), kind: z.enum(["photo", "video", "audio"]),
  duration: z.number().nonnegative().nullable(), width: z.number().positive().nullable(), height: z.number().positive().nullable(),
  manualNotes: z.string().max(1200), analysis: analysisSchema.nullable(),
}).strict();
const audioSchema = z.object({
  sourceId: z.string(), name: z.string().max(240), durationMeasured: z.number().nonnegative(), rmsMeasured: z.number().nonnegative(),
  peakMeasured: z.number().nonnegative(), tempoBpmEstimated: z.number().positive().nullable(), tempoConfidence: z.number().min(0).max(1),
  sectionsMeasured: z.array(z.object({ start: z.number().nonnegative(), end: z.number().nonnegative(), energy: z.enum(["low", "medium", "high"]) }).strict()), staffNotes: z.string().max(1200),
}).strict();
const briefSchema = z.object({ occasion: z.string().max(140), eventDate: z.string().max(20), goals: z.string().max(1200), targetSeconds: z.union([z.literal(15), z.literal(30), z.literal(45), z.literal(60), z.literal(90)]), formatId: z.enum(["reels", "feed", "youtube", "portrait4k", "landscape4k"]) }).strict();
const sceneSchema = z.object({
  id: z.string(), phase: z.enum(["opening", "introduction", "journey", "highlights", "climax", "closing"]),
  start: z.number().nonnegative(), duration: z.number().positive(), sourceIds: z.array(z.string()).max(4),
  sourceIn: z.number().nonnegative(), sourceOut: z.number().nonnegative(), purpose: z.string(), description: z.string(),
  subjectsAction: z.string(), cameraMotion: z.string(), lightingGrade: z.string(), backgroundMotion: z.string(),
  stickerName: z.string(), stickerPlacement: z.string(), stickerTiming: z.string(), motionGraphics: z.string(), title: z.string(),
  beatSync: z.string(), entryTransition: z.string(), exitTransition: z.string(), preservation: z.string(), negativePrompt: z.string(), editorDirections: z.string(),
}).strict();
const storyboardSchema = z.object({ concept: z.string(), caption: z.string(), hashtags: z.array(z.string()).max(12), scenes: z.array(sceneSchema).length(6), audioMoodEstimate: z.string(), createdAt: z.string() }).strict();
const sampleSchema = z.object({
  sourceId: z.string().regex(/^SRC-[A-F0-9-]+$/), timecodeSeconds: z.number().nonnegative().nullable(), timecode: z.string().max(30),
  dataUrl: z.string().max(2_000_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/), name: z.string().max(240), kind: z.enum(["photo", "video"]),
  duration: z.number().positive().nullable(), width: z.number().positive(), height: z.number().positive(),
}).strict();
const contextFields = { consent: z.literal(true), brief: briefSchema, media: z.array(mediaSchema).min(1).max(12), audio: z.array(audioSchema).max(12) } as const;
const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("analyze"), consent: z.literal(true), samples: z.array(sampleSchema).min(1).max(6) }).strict(),
  z.object({ action: z.literal("storyboard"), ...contextFields }).strict(),
  z.object({ action: z.literal("scene"), ...contextFields, currentScene: sceneSchema, otherPhases: z.array(z.string()).max(5) }).strict(),
]);

const observationJson = { type: "object", properties: {
  sourceId: { type: "string" }, timecode: { type: "string" }, activities: { type: "string" }, expressions: { type: "string" },
  background: { type: "string" }, lighting: { type: "string" }, strongestMoment: { type: "string" }, quality: { type: "string" }, continuity: { type: "string" },
}, required: ["sourceId", "timecode", "activities", "expressions", "background", "lighting", "strongestMoment", "quality", "continuity"], additionalProperties: false };
const sceneJson = { type: "object", properties: {
  id: { type: "string" }, phase: { type: "string", enum: ["opening", "introduction", "journey", "highlights", "climax", "closing"] },
  start: { type: "number" }, duration: { type: "number" }, sourceIds: { type: "array", items: { type: "string" } },
  sourceIn: { type: "number" }, sourceOut: { type: "number" }, purpose: { type: "string" }, description: { type: "string" },
  subjectsAction: { type: "string" }, cameraMotion: { type: "string" }, lightingGrade: { type: "string" }, backgroundMotion: { type: "string" },
  stickerName: { type: "string" }, stickerPlacement: { type: "string" }, stickerTiming: { type: "string" }, motionGraphics: { type: "string" },
  title: { type: "string" }, beatSync: { type: "string" }, entryTransition: { type: "string" }, exitTransition: { type: "string" },
  preservation: { type: "string" }, negativePrompt: { type: "string" }, editorDirections: { type: "string" },
}, required: ["id", "phase", "start", "duration", "sourceIds", "sourceIn", "sourceOut", "purpose", "description", "subjectsAction", "cameraMotion", "lightingGrade", "backgroundMotion", "stickerName", "stickerPlacement", "stickerTiming", "motionGraphics", "title", "beatSync", "entryTransition", "exitTransition", "preservation", "negativePrompt", "editorDirections"], additionalProperties: false };
const analysisResponseSchema = z.object({ observations: z.array(observationSchema).min(1).max(6) }).strict();
const sceneResponseSchema = z.object({ scene: sceneSchema }).strict();
const storyboardResponseSchema = z.object({ storyboard: storyboardSchema }).strict();

async function generateJson(input: string | ({ type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "high" })[], name: string, schema: Record<string, unknown>, signal: AbortSignal) {
  const content = typeof input === "string" ? input : [{ role: "user" as const, content: input }];
  const stream = await streamResponse({
    model: "openai/gpt-6.1-sol", input: content,
    instructions: "You are a careful school documentary media analyst and cinematic editor. Return only the requested strict JSON. Never identify students or invent unseen details. Use 'Not visible' or 'Unavailable' where evidence is insufficient.",
    text: { format: { type: "json_schema", name, schema, strict: true } }, reasoning: { effort: "low" },
  }, { signal });
  let text = ""; let completed = false; let refusal = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
    if (event.type === "response.completed") {
      completed = event.response.status === "completed";
      for (const item of event.response.output) if (item.type === "message") for (const part of item.content) {
        if (part.type === "output_text" && !text) text += part.text;
        if (part.type === "refusal") refusal += part.refusal;
      }
    }
  }
  if (refusal) throw new Error(`AI declined this request: ${refusal}`);
  if (!completed || !text.trim()) throw new Error("AI did not complete a readable result. Your local media is unchanged; retry explicitly when ready.");
  return JSON.parse(text) as unknown;
}

function safeJson(value: unknown) { return JSON.stringify(value); }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL"); const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return respond({ error: "AI Director is unavailable until its server function is configured." }, 503);
    const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const bearer = req.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
    if (!bearer) return respond({ error: "Sign in as school staff to use AI Cinematic Director." }, 401);
    const { data: auth, error: authError } = await admin.auth.getUser(bearer);
    if (authError || !auth.user) return respond({ error: "Your staff session expired. Please sign in again." }, 401);
    const { data: roles, error: roleError } = await admin.from("user_roles").select("role").eq("user_id", auth.user.id);
    if (roleError) return respond({ error: "Could not verify staff access." }, 500);
    if (!hasCelebrationStaffRole((roles ?? []).map((row) => String(row.role)))) return respond({ error: "Only school staff or admins can use AI Cinematic Director." }, 403);
    const raw = await req.json().catch(() => null); const parsed = requestSchema.safeParse(raw);
    if (!parsed.success) return respond({ error: "Invalid Director request.", fields: parsed.error.flatten().fieldErrors }, 400);

    if (parsed.data.action === "analyze") {
      const items = parsed.data.samples;
      const intro = `Analyze each supplied reduced JPEG from authentic school media. Return one observation per image, preserving the exact sourceId and timecode attached immediately before each image. Describe only visible activities, expressions without identifying anyone, background, lighting, strongest visible moment, technical quality and visual continuity. These are observations from samples, not measurements or proof of identity/event. Never invent activities, names, text, lyrics or details.\n${items.map((item) => `NEXT IMAGE sourceId=${item.sourceId}; timecode=${item.timecode}; kind=${item.kind}; measuredDuration=${item.duration ?? "still"}; measuredDimensions=${item.width}x${item.height}; originalFilename=${item.name}`).join("\n")}`;
      const content: ({ type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "high" })[] = [{ type: "input_text", text: `${intro}\nReturn strict JSON with an observations array.` }];
      for (const item of items) content.push({ type: "input_image", image_url: item.dataUrl, detail: "high" });
      const value = await generateJson(content, "school_visual_observations", { type: "object", properties: { observations: { type: "array", items: observationJson } }, required: ["observations"], additionalProperties: false }, req.signal);
      const result = analysisResponseSchema.parse(value);
      const allowed = new Set(items.map((item) => `${item.sourceId}|${item.timecode}`)); const seen = new Set<string>();
      for (const entry of result.observations) {
        const key = `${entry.sourceId}|${entry.timecode}`;
        if (!allowed.has(key) || seen.has(key)) throw new Error("AI returned an invalid or duplicate source reference. No observation was accepted.");
        seen.add(key);
      }
      return respond(result);
    }

    const { brief, media, audio } = parsed.data;
    const visualIds = new Set(media.filter((item) => item.kind !== "audio").map((item) => item.sourceId));
    const documentaryRules = `Use only the supplied real source IDs and actual AI observations/staff notes. Never add people, events, names, awards, locations or activities not evidenced there. Preserve original faces, bodies, skin tones, clothes, ages, backgrounds and real events. Prefer original footage cuts and photo pan/zoom over generative alteration. Every scene must include specific source-preservation and negative instructions. The closing scene has no media source and uses the separately exported fixed school crest/contact end card; never ask a video generator to render contact text. Choose varied, occasion-specific camera, transition, motion graphic and safe-edge sticker directions; never cover faces. Beat cuts may use supplied estimated BPM only with an explicit listen-and-confirm instruction. Audio mood is an estimate from measured energy/tempo/staff notes, otherwise 'Unavailable'; never invent lyrics. Aspect ratio ${brief.formatId}; target ${brief.targetSeconds}s. Occasion/date/goals: ${safeJson(brief)}. Sources and observations: ${safeJson(media)}. User-supplied audio measurements: ${safeJson(audio)}.`;

    if (parsed.data.action === "storyboard") {
      const prompt = `${documentaryRules}\nCreate a premium chronological six-scene documentary storyboard with exactly opening, introduction, journey, highlights, climax, closing in that order. Use meaningful source IDs/time ranges from the supplied media, varied creative direction and a concise truthful social caption/hashtags. Set start/duration as an approximate plan; the client will normalize the contiguous timeline. Return strict JSON with storyboard containing concept, caption, hashtags, scenes, audioMoodEstimate and createdAt (empty string is fine). Each scene needs every schema field with practical detail, not generic repetition.`;
      const value = await generateJson(prompt, "school_cinematic_storyboard", { type: "object", properties: { storyboard: { type: "object", properties: { concept: { type: "string" }, caption: { type: "string" }, hashtags: { type: "array", items: { type: "string" } }, scenes: { type: "array", items: sceneJson }, audioMoodEstimate: { type: "string" }, createdAt: { type: "string" } }, required: ["concept", "caption", "hashtags", "scenes", "audioMoodEstimate", "createdAt"], additionalProperties: false } }, required: ["storyboard"], additionalProperties: false }, req.signal);
      const result = storyboardResponseSchema.parse(value); const phases = result.storyboard.scenes.map((scene) => scene.phase);
      if (new Set(phases).size !== 6 || !["opening", "introduction", "journey", "highlights", "climax", "closing"].every((phase) => phases.includes(phase as never))) throw new Error("AI storyboard did not contain the six required sections.");
      for (const scene of result.storyboard.scenes) {
        if (scene.sourceIds.some((id) => !visualIds.has(id)) || (scene.phase === "closing" && scene.sourceIds.length) || (scene.phase !== "closing" && !scene.sourceIds.length)) throw new Error("AI used an unavailable source reference. No storyboard was accepted.");
      }
      return respond(result);
    }

    const current = parsed.data.currentScene;
    const prompt = `${documentaryRules}\nRegenerate only this ${current.phase} scene with a fresh, specific, non-repetitive concept while retaining its phase and fitting the other phases ${safeJson(parsed.data.otherPhases)}. Current editable scene: ${safeJson(current)}. Return strict JSON {scene}. Keep its id and phase exactly; use only valid supplied sources, or no source for closing.`;
    const value = await generateJson(prompt, "school_cinematic_scene", { type: "object", properties: { scene: sceneJson }, required: ["scene"], additionalProperties: false }, req.signal);
    const result = sceneResponseSchema.parse(value);
    if (result.scene.id !== current.id || result.scene.phase !== current.phase || result.scene.sourceIds.some((id) => !visualIds.has(id)) || (result.scene.phase === "closing" && result.scene.sourceIds.length) || (result.scene.phase !== "closing" && !result.scene.sourceIds.length)) throw new Error("AI changed the scene identity or source constraints. Your existing scene was kept.");
    return respond(result);
  } catch (error) {
    if (error instanceof PaymentRequiredError) return respond({ error: "AI credits are exhausted. Add credits before another explicit analysis request." }, 402);
    if (error instanceof RateLimitError) return respond({ error: "The AI is busy right now. Wait before trying again; no automatic replay was started." }, 429);
    if (error instanceof PermissionDeniedError) return respond({ error: "AI analysis is blocked by workspace settings or provider access." }, 403);
    if (error instanceof RequestRejectedError) return respond({ error: "The AI request was rejected. Remove unsupported details or use staff notes and Manual Storyboard." }, 400);
    if (error instanceof OperationFailedError && error.remote?.code === "content_filter") return respond({ error: "The AI content filter stopped this analysis. Discard the filtered output and adjust the request; no automatic retry was made." }, 422);
    if (error instanceof GatewayError) { console.error("AI Director gateway error:", error.code, error.httpStatus, error.message); return respond({ error: "AI analysis could not be completed. Your local media is unchanged; retry explicitly when ready." }, 502); }
    if (error instanceof z.ZodError) { console.error("AI Director response validation failed:", error.issues); return respond({ error: "AI returned an incomplete or unsafe structure. Nothing was accepted; retry explicitly or use Manual Storyboard." }, 502); }
    console.error("AI Director error:", error instanceof Error ? error.message : "unknown");
    return respond({ error: error instanceof Error ? error.message : "AI Director could not complete this request." }, 500);
  }
});
