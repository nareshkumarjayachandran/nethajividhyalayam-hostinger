import { useId } from "react";

/** Small decorative Earth: moving land/clouds under fixed spherical lighting. */
export default function RotatingEarth() {
  const id = `earth-${useId().replace(/:/g, "")}`;
  return <svg className="translate-earth" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <defs>
      <clipPath id={`${id}-clip`}><circle cx="32" cy="32" r="28" /></clipPath>
      <radialGradient id={`${id}-ocean`} cx="30%" cy="25%" r="80%">
        <stop stopColor="#79F3FF" /><stop offset=".45" stopColor="#159FEF" /><stop offset="1" stopColor="#126AD5" />
      </radialGradient>
      <linearGradient id={`${id}-land`} x2=".3" y2="1">
        <stop stopColor="#DDFF9A" /><stop offset=".5" stopColor="#8BE655" /><stop offset="1" stopColor="#36C775" />
      </linearGradient>
      <radialGradient id={`${id}-shade`} cx="28%" cy="25%" r="78%">
        <stop stopColor="#FFFFFF" stopOpacity=".15" /><stop offset=".42" stopColor="#FFFFFF" stopOpacity="0" /><stop offset=".8" stopColor="#001A46" stopOpacity=".06" /><stop offset="1" stopColor="#00112E" stopOpacity=".32" />
      </radialGradient>
      <g id={`${id}-map`}>
        {/* Recognizable continental silhouettes on a repeating longitude strip. */}
        <g fill={`url(#${id}-land)`} stroke="#EEFFD4" strokeWidth=".65" strokeLinejoin="round">
          <path d="M2 14L8 9 18 8 25 12 29 10 33 15 29 20 24 21 22 27 17 29 14 25 9 23 5 18Z M20 28L26 29 32 34 30 40 27 44 24 53 21 49 20 42 17 36Z M30 5L38 4 40 8 35 13 31 11Z" />
          <path d="M49 16L54 11 58 13 62 10 71 9 79 13 86 12 94 18 90 24 83 25 80 31 76 27 73 33 69 27 64 24 60 20 55 22 50 20Z M52 24L61 23 66 28 65 34 61 39 59 46 55 44 52 37 49 30Z M66 41L68 40 68 46 66 48Z M77 34L81 33 84 37 82 39Z M81 43L88 40 94 43 96 49 88 52 81 49Z M90 28L92 25 93 28 91 32Z" />
        </g>
        <g fill="none" stroke="#FFFFFF" strokeLinecap="round" opacity=".3">
          <path d="M3 12Q14 6 23 12M8 32Q18 27 27 33M39 19Q48 14 57 19M68 17Q79 11 90 17M73 43Q83 37 92 43" strokeWidth="1.6" />
          <path d="M13 17Q20 14 25 17M46 37Q51 34 57 37M61 10Q67 7 73 10" strokeWidth=".8" />
        </g>
      </g>
    </defs>
    <circle cx="32" cy="32" r="29" fill="#58DFFF" opacity=".25" />
    <circle cx="32" cy="32" r="28" fill={`url(#${id}-ocean)`} />
    <g clipPath={`url(#${id}-clip)`}>
      <g className="translate-earth-longitudes">
        <use href={`#${id}-map`} /><use href={`#${id}-map`} x="100" />
      </g>
      <path d="M4 9Q32 1 60 9M3 57Q32 62 61 57" fill="none" stroke="#F1FBFF" strokeWidth="4" opacity=".65" />
      <circle cx="32" cy="32" r="28" fill={`url(#${id}-shade)`} />
    </g>
    <circle cx="32" cy="32" r="28" fill="none" stroke="#C8FAFF" strokeWidth="1" opacity=".9" />
  </svg>;
}