export interface ExternalArtworkBranding {
  uniform: boolean;
  footer: boolean;
}

export function schoolUniformPrompt(now = new Date()): string {
  const monday = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "long" }).format(now) === "Monday";
  return `SCHOOL UNIFORM CODE (current weekday in Asia/Kolkata):\n${monday
    ? "Monday uniform: boys' and girls' shirts pure white #FFFFFF; boys' trousers or shorts pure white #FFFFFF; girls' skirts pure white #FFFFFF."
    : "Regular uniform: boys' and girls' shirts pumpkin / burnt orange #D77A32, RGB (215, 122, 50); boys' trousers or shorts khaki beige #C7B28B, RGB (199, 178, 139); girls' skirts khaki beige #C7B28B, RGB (199, 178, 139)."}
Strictly maintain these base colours. Never mix Monday and regular uniforms or randomly change colours. Use realistic cotton fabric, natural folds and professional lighting.`;
}

export const SCHOOL_FOOTER_PROMPT = `MANDATORY SCHOOL FOOTER:
NETHAJI VIDHYALAYAM • NURSERY AND PRIMARY SCHOOL
WhatsApp: +91 9841594945
Email: nethajividhyalayam@gmail.com
Website: www.nethajividhyalayam.org
Address: 5/325, Rajiv Nagar, S. Kolathur Main Road, Kovilambakkam, Chennai – 600129

FULL-WIDTH FOOTER DESIGN:
Occupy 100% of the poster width, edge to edge; reserve approximately 12–15% of poster height, adjusted for readability. Keep the complete school name and subtitle in one straight horizontal line on desktop and tablet, occupying approximately 95% of the width, with equal 2.5% side margins. Use the largest suitable bold uppercase elegant classical serif typography without clipping, wrapping or distorting letters. Heading premium gold #E69B43; background dark navy-to-emerald gradient #102B46 to #104D35; contact text pure white #FFFFFF. Add a thin full-width gold separator above the footer. Arrange WhatsApp, email and website in one evenly distributed horizontal row, retaining green phone, red email and purple website icons. Centre the complete address in the third row. Keep vertical spacing compact and balanced; allow mobile wrapping only when necessary. Avoid unnecessary empty space and oversized margins. Never misspell, crop, replace or omit school contact information.`;

const QUALITY_PROMPT = "CREATIVE QUALITY: Premium international school design standards; professional, elegant, classical and artistic HD or 4K artwork. Natural-looking Indian schoolchildren, realistic anatomy, facial expressions and fabric textures. Balanced composition, professional typography and consistent school branding.";

export function buildExternalArtworkPrompt(scene: string, options: ExternalArtworkBranding, now = new Date()): string {
  if (!scene.trim()) return "";
  return [scene.trim(), options.uniform && schoolUniformPrompt(now), options.footer && SCHOOL_FOOTER_PROMPT,
    (options.uniform || options.footer) && QUALITY_PROMPT].filter(Boolean).join("\n\n");
}

export function buildExternalVideoPrompt(scene: string, options: ExternalArtworkBranding, now = new Date()): string {
  if (!scene.trim()) return "";
  return `${buildExternalArtworkPrompt(scene, options, now).replace(/poster width/g, "video frame width").replace(/poster height/g, "video frame height")}\n\nVIDEO DIRECTION: Create a short cinematic school-event clip with smooth natural motion, stable faces and anatomy, realistic lighting and gentle camera movement. Preserve natural proportions; do not crop people. Keep any included uniform consistent throughout the clip. ${options.footer ? "Keep the requested footer stable and readable throughout, without flickering or moving contact text. " : ""}Use original or licensed sound only. Export as MP4. This is illustrative AI artwork, not footage of an actual school event.`;
}