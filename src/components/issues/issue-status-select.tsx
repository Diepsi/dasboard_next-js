"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { IssueStatus } from "@prisma/client";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateIssueStatusAction } from "@/actions/issues";
import { ISSUE_STATUS_META } from "@/lib/constants";

interface IssueStatusSelectProps {
  issueId: string;
  status: IssueStatus;
}

const STATUS_VALUES = Object.keys(ISSUE_STATUS_META) as IssueStatus[];

export function IssueStatusSelect({ issueId, status }: IssueStatusSelectProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(nextStatus: string) {
    if (nextStatus === status) return;

    startTransition(async () => {
      try {
        const result = await updateIssueStatusAction(issueId, nextStatus);
        if (result.success) {
          toast.success(`Status isu diperbarui menjadi "${ISSUE_STATUS_META[result.data.status].label}"`);
          router.refresh();
        } else {
          toast.error("Gagal memperbarui status", { description: result.error });
        }
      } catch {
        toast.error("Gagal memperbarui status", {
          description: "Terjadi kesalahan jaringan atau server.",
        });
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Select value={status} onValueChange={handleChange} disabled={isPending}>
        <SelectTrigger size="sm" className="w-36" aria-label="Ubah status isu">
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-muted-foreground">...</span>
            </>
          ) : (
            <SelectValue />
          )}
        </SelectTrigger>
        <SelectContent>
          {STATUS_VALUES.map((value) => (
            <SelectItem key={value} value={value}>
              {ISSUE_STATUS_META[value].label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
