import { useState } from "react";
import { Download, Globe, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { directorFormat, type DirectorFormatId } from "@/lib/cinematicDirector";
import { CINEMATIC_ADDRESS, CINEMATIC_HEADING, downloadCinematicBranding } from "@/lib/cinematicBranding";
import { SCHOOL_BRAND } from "@/lib/celebrationPresets";

export default function CinematicBranding({ formatId, disabled }: { formatId: DirectorFormatId; disabled: boolean }) {
  const [mode, setMode] = useState<"overlay" | "end-card">("end-card");
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const format = directorFormat(formatId);
  async function download() {
    setBusy(true); setError("");
    try { await downloadCinematicBranding(formatId, mode); } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not export branding."); }
    finally { setBusy(false); }
  }
  const contacts = [
    { icon: Phone, text: SCHOOL_BRAND.primaryPhone, color: "#168A50", label: "Phone" },
    { icon: Mail, text: SCHOOL_BRAND.email, color: "#C73B3B", label: "Email" },
    { icon: Globe, text: SCHOOL_BRAND.websiteDisplay, color: "#753EAC", label: "Website" },
  ];
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2" role="group" aria-label="Branding graphic type">
      <Button size="sm" variant={mode === "end-card" ? "default" : "outline"} aria-pressed={mode === "end-card"} onClick={() => setMode("end-card")}>End Card</Button>
      <Button size="sm" variant={mode === "overlay" ? "default" : "outline"} aria-pressed={mode === "overlay"} onClick={() => setMode("overlay")}>Footer Overlay</Button>
    </div>
    <div className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-lg border border-accent/40 bg-muted" style={{ aspectRatio: `${format.width}/${format.height}` }} aria-label={`${mode === "end-card" ? "School end card" : "Footer overlay"} preview`}>
      {mode === "end-card" && <div className="absolute inset-0 flex items-center justify-center" style={{ background: "linear-gradient(135deg,#102B46,#104D35)" }}><img src={SCHOOL_BRAND.emblemPath} alt="Nethaji Vidhyalayam original school emblem" className="w-[30%] max-h-[55%] object-contain" /></div>}
      <footer className="absolute inset-x-0 bottom-0 flex h-[14%] min-h-[74px] flex-col justify-between border-t-2 px-[2.5%] py-[1.5%]" style={{ background: "linear-gradient(100deg,#102B46,#104D35)", borderColor: "#E69B43" }}>
        <h3 className="mx-auto w-full max-w-[95%] text-center font-serif font-bold uppercase leading-tight tracking-tight text-[clamp(7px,1.35vw,18px)] sm:whitespace-nowrap" style={{ color: "#E69B43" }}>{CINEMATIC_HEADING}</h3>
        <div className="grid grid-cols-3 items-center gap-1 text-white text-[clamp(5px,.85vw,12px)]">
          {contacts.map(({ icon: Icon, text, color, label }) => <div key={label} className="flex min-w-0 items-center justify-center gap-1"><span className="grid shrink-0 place-items-center rounded-full w-[1.6em] h-[1.6em]" style={{ background: color }}><Icon className="w-[.9em] h-[.9em]" aria-label={label} /></span><span className="break-all sm:break-normal">{text}</span></div>)}
        </div>
        <p className="text-center text-white leading-tight text-[clamp(5px,.8vw,11px)]">{CINEMATIC_ADDRESS}</p>
      </footer>
    </div>
    <p className="text-xs text-muted-foreground">{format.width}×{format.height} PNG · fixed vector-style contacts and original crest, never AI-generated lettering. Footer reserves 14% of frame height.</p>
    <Button variant="outline" disabled={busy || disabled} onClick={() => void download()}><Download className="h-4 w-4 mr-2" />{busy ? "Preparing PNG…" : `Download ${mode === "end-card" ? "End Card" : "Footer Overlay"} PNG`}</Button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}
