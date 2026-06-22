import { Share2, Copy, Image as ImageIcon } from "lucide-react";
import { Button } from "./ui/Button";
import { useToast } from "./ui/Toast";
import { copyInvite, shareInvite, shareStoryCard } from "../lib/invite";

// Ações de convite (item 3): compartilhar nativo, copiar link e card p/ Story.
export function InviteActions({
  userId,
  cityName,
}: {
  userId: string;
  cityName?: string;
}) {
  const toast = useToast();

  async function onShare() {
    const r = await shareInvite(userId);
    if (r === "copied") toast("Link de convite copiado!");
    else if (r === "error") toast("Não foi possível compartilhar.");
  }

  async function onCopy() {
    const r = await copyInvite(userId);
    toast(r === "copied" ? "Link de convite copiado!" : "Não foi possível copiar.");
  }

  async function onCard() {
    toast("Gerando card…");
    const r = await shareStoryCard(userId, cityName);
    if (r === "error") toast("Não foi possível gerar o card.");
  }

  return (
    <div className="flex w-full max-w-xs flex-col gap-2.5">
      <Button onClick={onShare} className="w-full py-3">
        <Share2 size={17} />
        Compartilhar convite
      </Button>
      <div className="flex gap-2">
        <button
          onClick={onCopy}
          className="flex flex-1 items-center justify-center gap-2 rounded-btn border border-line bg-surface px-3 py-2.5 text-sm font-500 text-muted transition-colors hover:text-title"
        >
          <Copy size={15} />
          Copiar link
        </button>
        <button
          onClick={onCard}
          className="flex flex-1 items-center justify-center gap-2 rounded-btn border border-line bg-surface px-3 py-2.5 text-sm font-500 text-muted transition-colors hover:text-title"
        >
          <ImageIcon size={15} />
          Card p/ Story
        </button>
      </div>
    </div>
  );
}
