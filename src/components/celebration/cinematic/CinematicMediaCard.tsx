import { ArrowDown, ArrowUp, FileAudio, Image as ImageIcon, Trash2, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatBytes, formatMediaTime, mediaOrientation } from "@/lib/cinematicMedia";
import type { DirectorMedia } from "@/lib/cinematicDirector";

export default function CinematicMediaCard({ item, index, count, disabled, onMove, onRemove, onNotes }: {
  item: DirectorMedia; index: number; count: number; disabled: boolean;
  onMove: (index: number, direction: -1 | 1) => void; onRemove: (id: string) => void; onNotes: (id: string, notes: string) => void;
}) {
  const Icon = item.kind === "photo" ? ImageIcon : item.kind === "video" ? Video : FileAudio;
  return <article className="rounded-xl border bg-card overflow-hidden" data-testid={`director-media-${item.id}`}>
    <div className="bg-slate-950 flex items-center justify-center max-h-72 min-h-32">
      {item.kind === "photo" ? <img src={item.url} alt={`Local upload ${item.file.name}`} className="max-h-72 w-full object-contain" />
        : item.kind === "video" ? <video src={item.url} controls preload="metadata" className="max-h-72 w-full object-contain" aria-label={`Play ${item.file.name}`} />
          : <div className="w-full p-4 text-white"><audio src={item.url} controls preload="metadata" className="w-full" aria-label={`Play ${item.file.name}`} /></div>}
    </div>
    <div className="p-3 space-y-3">
      <div className="flex items-start gap-2"><Icon className="h-5 w-5 mt-0.5 text-primary shrink-0" /><div className="min-w-0 flex-1"><p className="font-medium break-all">{item.file.name}</p><p className="text-xs font-mono text-primary">{item.id}</p></div></div>
      <p className="text-xs text-muted-foreground"><strong className="text-foreground">Measured:</strong> {formatBytes(item.file.size)} · {formatMediaTime(item.duration)} · {mediaOrientation(item.width, item.height)}{item.width && item.height ? ` · ${item.width}×${item.height}` : ""}</p>
      <div className="flex flex-wrap gap-1">
        <Button size="sm" variant="outline" disabled={disabled || index === 0} onClick={() => onMove(index, -1)} aria-label={`Move ${item.file.name} earlier`}><ArrowUp className="h-4 w-4" /></Button>
        <Button size="sm" variant="outline" disabled={disabled || index === count - 1} onClick={() => onMove(index, 1)} aria-label={`Move ${item.file.name} later`}><ArrowDown className="h-4 w-4" /></Button>
        <Button size="sm" variant="outline" disabled={disabled} onClick={() => onRemove(item.id)} aria-label={`Remove ${item.file.name}`}><Trash2 className="h-4 w-4 mr-1" />Remove</Button>
      </div>
      <div><Label htmlFor={`notes-${item.id}`}>Staff details / corrections</Label><Textarea id={`notes-${item.id}`} value={item.manualNotes} disabled={disabled} onChange={(event) => onNotes(item.id, event.target.value)} maxLength={1200} placeholder="Add only details you can confirm from the original media or event record." /></div>
      {item.kind !== "audio" && <div>
        <p className="text-xs font-semibold">Visual samples prepared locally: {item.samples.length}</p>
        <div className="flex gap-2 mt-1 overflow-x-auto">{item.samples.map((sample) => <figure key={`${sample.sourceId}-${sample.timecode}`} className="shrink-0"><img src={sample.dataUrl} alt={`${item.id} sample at ${sample.timecode}`} className="h-16 w-24 object-contain bg-slate-950 rounded" /><figcaption className="text-[10px] text-center">{sample.timecode}</figcaption></figure>)}</div>
      </div>}
      {item.audio && <div className="space-y-2 rounded-lg bg-muted/40 p-2">
        <p className="text-xs"><strong>Measured audio:</strong> RMS {item.audio.rms} · peak {item.audio.peak}</p>
        <div className="flex h-12 items-end gap-px" aria-label="Measured audio waveform">{item.audio.waveform.map((value, index) => <span key={index} className="flex-1 bg-emerald-600 rounded-t" style={{ height: `${Math.max(3, Math.min(100, value * 220))}%` }} />)}</div>
        <p className="text-xs"><strong>Estimated:</strong> {item.audio.tempoBpm ? `${item.audio.tempoBpm} BPM · confidence ${Math.round(item.audio.tempoConfidence * 100)}%` : "Tempo unavailable / unreliable"}</p>
        {item.audio.estimatedMood && <p className="text-xs"><strong>AI mood estimate:</strong> {item.audio.estimatedMood}</p>}
        <div className="text-xs">Measured sections: {item.audio.sections.map((section) => `${section.start}–${section.end}s ${section.energy}`).join(" · ")}</div>
      </div>}
      {item.analysis && <div className="space-y-2 rounded-lg border border-primary/20 p-2">
        <p className="text-xs font-semibold">{item.analysis.status === "analyzed" ? "AI visual observations (verify against source)" : item.analysis.status === "manual" ? "Manual details only" : "Visual analysis unavailable"}</p>
        {item.analysis.observations.map((entry) => <div key={`${entry.sourceId}-${entry.timecode}`} className="text-xs space-y-1 border-t pt-2"><p className="font-mono text-primary">{entry.sourceId} · {entry.timecode}</p><p><strong>Activities:</strong> {entry.activities}</p><p><strong>Expressions:</strong> {entry.expressions}</p><p><strong>Background / light:</strong> {entry.background} · {entry.lighting}</p><p><strong>Strongest / quality:</strong> {entry.strongestMoment} · {entry.quality}</p><p><strong>Continuity:</strong> {entry.continuity}</p></div>)}
        {item.analysis.note && <p className="text-xs text-muted-foreground">{item.analysis.note}</p>}
      </div>}
    </div>
  </article>;
}
