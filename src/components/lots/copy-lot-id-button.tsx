"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface CopyLotIdButtonProps {
  lotId: string;
}

export function CopyLotIdButton({ lotId }: CopyLotIdButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(lotId);
      setCopied(true);
      toast.success("Lot ID copied — share it with vehicle owners to join");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy Lot ID. Please copy it manually.");
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopy}
      title="Copy Lot ID to invite vehicle owners"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          Copied ID
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          Copy Lot ID
        </>
      )}
    </Button>
  );
}
