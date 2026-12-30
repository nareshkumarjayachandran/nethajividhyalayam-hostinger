import { Bell, BookOpen, Bus, Calculator, Compass, Flag, Flame, Heart, Map, Medal, PartyPopper, Pencil, Ribbon, Snowflake, Sparkles, Star, Sun, Trophy, Zap } from "lucide-react";
import { STICKER_PACKS } from "@/lib/cinematicDirector";

const icons = { map: Map, bus: Bus, compass: Compass, medal: Medal, trophy: Trophy, zap: Zap, star: Star, sparkles: Sparkles, party: PartyPopper, book: BookOpen, pencil: Pencil, calculator: Calculator, flame: Flame, sun: Sun, snowflake: Snowflake, bell: Bell, flag: Flag, ribbon: Ribbon, heart: Heart };

export default function StickerPreview({ packId }: { packId: string }) {
  const pack = STICKER_PACKS.find((item) => item.id === packId) ?? STICKER_PACKS[0];
  return <div className="relative h-24 overflow-hidden rounded-lg border bg-gradient-to-br from-slate-950 to-emerald-950" aria-label={`${pack.label} animated sticker preview`}>
    <div className="absolute inset-3 border border-dashed border-white/20 rounded-md" />
    {pack.icons.length === 0 ? <p className="h-full grid place-items-center text-xs text-white/70">Original media stays clear</p> : pack.icons.map((id, index) => {
      const Icon = icons[id as keyof typeof icons] ?? Sparkles;
      return <span key={id} className="absolute animate-bounce" style={{ left: `${12 + index * 29}%`, top: `${25 + (index % 2) * 24}%`, animationDelay: `${index * 180}ms`, animationDuration: "2.4s" }}><Icon className="h-7 w-7 text-amber-300 drop-shadow-[0_2px_3px_rgba(0,0,0,.7)]" aria-hidden="true" /></span>;
    })}
    <span className="absolute bottom-1 right-2 text-[10px] text-white/65">Preview only · safe edges</span>
  </div>;
}
