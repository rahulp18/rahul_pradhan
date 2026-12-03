"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2Icon, RefreshCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { refreshPublicCache } from "@/server/actions/cache";

export function RefreshCacheButton() {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await refreshPublicCache();
          if (!res.ok) {
            toast.error(res.error);
            return;
          }
          toast.success(
            `Public site cache refreshed at ${new Date(res.data.refreshedAt).toLocaleTimeString()}`,
          );
        })
      }
    >
      {pending ? <Loader2Icon className="animate-spin" /> : <RefreshCwIcon />}
      Refresh public site cache
    </Button>
  );
}
