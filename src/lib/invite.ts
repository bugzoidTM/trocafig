// Convites (item 3): compartilhamento nativo (Web Share API) com fallback de
// copiar link, link com referência (/convite/:userId) e gerador de card p/ Story.

export function inviteLink(userId: string): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://trocafig.nutef.com";
  return `${origin}/convite/${userId}`;
}

const SHARE_TEXT =
  "Estou usando o TrocaFig para encontrar pessoas perto de mim e trocar figurinhas. Entra também para aumentar os matches da nossa cidade:";

export function inviteMessage(userId: string): string {
  return `${SHARE_TEXT} ${inviteLink(userId)}`;
}

type ShareResult = "shared" | "copied" | "error";

export async function shareInvite(userId: string): Promise<ShareResult> {
  const url = inviteLink(userId);
  const nav = navigator as Navigator & {
    share?: (data: ShareData) => Promise<void>;
  };
  if (nav.share) {
    try {
      await nav.share({ title: "TrocaFig", text: SHARE_TEXT, url });
      return "shared";
    } catch (e) {
      // usuário cancelou: não é erro
      if (e instanceof DOMException && e.name === "AbortError") return "shared";
    }
  }
  return copyInvite(userId);
}

export async function copyInvite(userId: string): Promise<ShareResult> {
  try {
    await navigator.clipboard.writeText(inviteMessage(userId));
    return "copied";
  } catch {
    return "error";
  }
}

// ---------- card para Story (1080x1920) ----------

export async function generateStoryCard(opts: {
  userId: string;
  cityName?: string;
}): Promise<Blob | null> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // fundo
  ctx.fillStyle = "#0A0A0A";
  ctx.fillRect(0, 0, W, H);

  // moldura de "cupom"
  ctx.strokeStyle = "#262626";
  ctx.lineWidth = 3;
  ctx.strokeRect(70, 120, W - 140, H - 240);

  // picote (linha de furos)
  ctx.fillStyle = "#262626";
  for (let x = 110; x < W - 100; x += 46) {
    ctx.beginPath();
    ctx.arc(x, 720, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const cx = W / 2;
  ctx.textAlign = "center";

  // wordmark
  ctx.fillStyle = "#9AE600";
  ctx.font = "800 96px 'Space Grotesk', system-ui, sans-serif";
  ctx.fillText("TROCAFIG", cx, 320);

  // headline
  ctx.fillStyle = "#FAFAFA";
  ctx.font = "700 64px 'Space Grotesk', system-ui, sans-serif";
  ctx.fillText("Complete seu álbum", cx, 470);
  ctx.fillStyle = "#FF6A3D";
  ctx.fillText("trocando, não comprando", cx, 555);

  // corpo
  ctx.fillStyle = "#A3A3A3";
  ctx.font = "400 40px system-ui, sans-serif";
  wrapText(
    ctx,
    "Marque suas figurinhas repetidas e as que faltam. O app encontra quem combina com você.",
    cx,
    870,
    W - 260,
    56
  );

  if (opts.cityName) {
    ctx.fillStyle = "#9AE600";
    ctx.font = "600 44px 'Space Grotesk', system-ui, sans-serif";
    ctx.fillText(`📍 ${opts.cityName}`, cx, 1120);
  }

  // CTA
  ctx.fillStyle = "#9AE600";
  ctx.fillRect(180, 1480, W - 360, 110);
  ctx.fillStyle = "#0A0A0A";
  ctx.font = "700 48px 'Space Grotesk', system-ui, sans-serif";
  ctx.fillText("Bora trocar →", cx, 1550);

  ctx.fillStyle = "#737373";
  ctx.font = "400 34px system-ui, sans-serif";
  ctx.fillText("trocafig.nutef.com", cx, 1680);

  return new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png", 0.92)
  );
}

export async function shareStoryCard(
  userId: string,
  cityName?: string
): Promise<ShareResult> {
  const blob = await generateStoryCard({ userId, cityName });
  if (!blob) return "error";
  const file = new File([blob], "trocafig-convite.png", { type: "image/png" });
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
    share?: (data: ShareData) => Promise<void>;
  };
  const data: ShareData = {
    files: [file],
    title: "TrocaFig",
    text: inviteMessage(userId),
  };
  if (nav.canShare && nav.canShare(data) && nav.share) {
    try {
      await nav.share(data);
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "shared";
    }
  }
  // fallback: baixa o card
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "trocafig-convite.png";
  a.click();
  URL.revokeObjectURL(url);
  return "shared";
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}
