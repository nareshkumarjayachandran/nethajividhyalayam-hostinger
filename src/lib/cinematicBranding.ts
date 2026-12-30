import type { DirectorFormatId } from "@/lib/cinematicDirector";
import { directorFormat } from "@/lib/cinematicDirector";
import { SCHOOL_BRAND } from "@/lib/celebrationPresets";

export const CINEMATIC_ADDRESS = "5/325, Rajiv Nagar, S. Kolathur Main Road, Kovilambakkam, Chennai – 600129";
export const CINEMATIC_HEADING = `${SCHOOL_BRAND.name} • ${SCHOOL_BRAND.subname}`;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error("The original school emblem could not be loaded.")); image.src = src;
  });
}

function fittedFont(context: CanvasRenderingContext2D, text: string, maxWidth: number, preferred: number, weight = 700) {
  let size = preferred;
  do { context.font = `${weight} ${size}px Georgia, "Times New Roman", serif`; size -= 1; } while (context.measureText(text).width > maxWidth && size > 12);
  return size + 1;
}

function drawContactIcon(context: CanvasRenderingContext2D, type: "phone" | "mail" | "web", x: number, y: number, radius: number, color: string) {
  context.save(); context.strokeStyle = "#FFFFFF"; context.fillStyle = color; context.lineWidth = Math.max(2, radius * 0.12);
  context.beginPath(); context.arc(x, y, radius, 0, Math.PI * 2); context.fill();
  if (type === "mail") {
    context.strokeRect(x - radius * .55, y - radius * .38, radius * 1.1, radius * .76);
    context.beginPath(); context.moveTo(x - radius * .55, y - radius * .38); context.lineTo(x, y + radius * .08); context.lineTo(x + radius * .55, y - radius * .38); context.stroke();
  } else if (type === "web") {
    context.beginPath(); context.arc(x, y, radius * .58, 0, Math.PI * 2); context.moveTo(x - radius * .58, y); context.lineTo(x + radius * .58, y); context.moveTo(x, y - radius * .58); context.bezierCurveTo(x - radius * .32, y - radius * .2, x - radius * .32, y + radius * .2, x, y + radius * .58); context.moveTo(x, y - radius * .58); context.bezierCurveTo(x + radius * .32, y - radius * .2, x + radius * .32, y + radius * .2, x, y + radius * .58); context.stroke();
  } else {
    context.beginPath(); context.moveTo(x - radius * .32, y - radius * .48); context.bezierCurveTo(x - radius * .5, y - radius * .1, x + radius * .1, y + radius * .48, x + radius * .42, y + radius * .32); context.lineTo(x + radius * .18, y + radius * .05); context.lineTo(x - radius * .02, y + radius * .18); context.bezierCurveTo(x - radius * .2, y + radius * .02, x - radius * .25, y - radius * .08, x - radius * .18, y - radius * .2); context.lineTo(x - radius * .05, y - radius * .35); context.closePath(); context.stroke();
  }
  context.restore();
}

export async function renderCinematicBranding(formatId: DirectorFormatId, mode: "overlay" | "end-card") {
  const format = directorFormat(formatId); const canvas = document.createElement("canvas"); canvas.width = format.width; canvas.height = format.height;
  const context = canvas.getContext("2d"); if (!context) throw new Error("This browser cannot export school branding.");
  const logo = await loadImage(SCHOOL_BRAND.emblemPath);
  const footerHeight = Math.round(format.height * .14); const top = format.height - footerHeight;
  if (mode === "end-card") {
    const background = context.createLinearGradient(0, 0, format.width, format.height); background.addColorStop(0, "#102B46"); background.addColorStop(1, "#104D35");
    context.fillStyle = background; context.fillRect(0, 0, format.width, format.height);
    const logoSize = Math.min(format.width, top) * .34; context.drawImage(logo, (format.width - logoSize) / 2, Math.max(format.height * .06, (top - logoSize) / 2), logoSize, logoSize);
  }
  const gradient = context.createLinearGradient(0, top, format.width, format.height); gradient.addColorStop(0, "#102B46"); gradient.addColorStop(1, "#104D35");
  context.fillStyle = gradient; context.fillRect(0, top, format.width, footerHeight);
  context.fillStyle = "#E69B43"; context.fillRect(0, top - Math.max(2, format.height * .002), format.width, Math.max(2, format.height * .002));
  const margin = format.width * .025; const contentWidth = format.width - margin * 2;
  const headingSize = fittedFont(context, CINEMATIC_HEADING, contentWidth, footerHeight * .25);
  context.fillStyle = "#E69B43"; context.textAlign = "center"; context.textBaseline = "middle";
  context.fillText(CINEMATIC_HEADING, format.width / 2, top + footerHeight * .22, contentWidth);
  const contacts = [
    { type: "phone" as const, text: SCHOOL_BRAND.primaryPhone, color: "#168A50" },
    { type: "mail" as const, text: SCHOOL_BRAND.email, color: "#C73B3B" },
    { type: "web" as const, text: SCHOOL_BRAND.websiteDisplay, color: "#753EAC" },
  ];
  let contactFont = Math.max(15, footerHeight * .13);
  const contactGap = () => contactFont * .45;
  const contactWidths = () => {
    context.font = `600 ${contactFont}px Arial, sans-serif`;
    return contacts.map((contact) => contactFont * 1.4 + contactGap() + context.measureText(contact.text).width);
  };
  while (contactWidths().reduce((sum, width) => sum + width, 0) > contentWidth * .94 && contactFont > 12) contactFont -= 1;
  const radius = contactFont * .7; const rowY = top + footerHeight * .55;
  const groupWidths = contactWidths(); const usedWidth = groupWidths.reduce((sum, width) => sum + width, 0);
  const evenGap = Math.max(contactFont * .25, (contentWidth - usedWidth) / (contacts.length + 1));
  let contactX = margin + evenGap;
  contacts.forEach((contact, index) => {
    drawContactIcon(context, contact.type, contactX + radius, rowY, radius, contact.color);
    context.fillStyle = "#FFFFFF"; context.textAlign = "left";
    context.fillText(contact.text, contactX + radius * 2 + contactGap(), rowY);
    contactX += groupWidths[index] + evenGap;
  });
  const addressSize = fittedFont(context, CINEMATIC_ADDRESS, contentWidth, footerHeight * .14, 600);
  context.font = `600 ${addressSize}px Georgia, "Times New Roman", serif`; context.textAlign = "center"; context.fillStyle = "#FFFFFF";
  context.fillText(CINEMATIC_ADDRESS, format.width / 2, top + footerHeight * .82, contentWidth);
  return canvas;
}

export async function downloadCinematicBranding(formatId: DirectorFormatId, mode: "overlay" | "end-card") {
  const canvas = await renderCinematicBranding(formatId, mode);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("The branding PNG could not be created.")), "image/png"));
  const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url;
  anchor.download = `Nethaji-${mode}-${directorFormat(formatId).width}x${directorFormat(formatId).height}.png`;
  document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
}
