"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { useToast } from "./ui/toaster";

interface CopyButtonProps {
  text: string;
  label?: string;
  variant?: "primary" | "secondary" | "ghost";
}

export function CopyButton({ text, label = "Copy", variant = "secondary" }: CopyButtonProps) {
  const [copying, setCopying] = useState(false);
  const { push } = useToast();

  async function handleCopy() {
    setCopying(true);
    try {
      await navigator.clipboard.writeText(text);
      push({
        title: "Copied",
        description: "Text copied to clipboard.",
        intent: "success"
      });
    } catch (error) {
      push({
        title: "Copy failed",
        description: (error as Error).message,
        intent: "error"
      });
    } finally {
      setCopying(false);
    }
  }

  return (
    <Button
      variant={variant}
      onClick={handleCopy}
      loading={copying}
      aria-label={`${label} to clipboard`}
    >
      {label}
    </Button>
  );
}
