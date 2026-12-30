import { useEffect, useRef, type ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";

/** Native disclosure keeps editing state and media mounted when folded. */
export default function StudioSection({ title, icon: Icon, tone = "photo", defaultOpen = false, revealKey = 0, children }: {
  title: string;
  icon: LucideIcon;
  tone?: "photo" | "video" | "publish";
  defaultOpen?: boolean;
  revealKey?: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (revealKey > 0 && ref.current) ref.current.open = true; }, [revealKey]);
  return <details ref={ref} open={defaultOpen} className={`studio-section studio-tone-${tone}`}>
    <summary className="studio-section-heading">
      <span className="studio-section-icon"><Icon className="h-4 w-4" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">{title}</span>
      <ChevronDown className="studio-chevron h-4 w-4 shrink-0" aria-hidden="true" />
    </summary>
    <div className="studio-section-body">{children}</div>
  </details>;
}