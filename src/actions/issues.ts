"use server";

import { revalidatePath } from "next/cache";
import type { IssueStatus } from "@prisma/client";
import { db } from "@/lib/db";
import type { ActionResult } from "@/types";

const VALID_ISSUE_STATUSES: readonly IssueStatus[] = ["OPEN", "IN_PROGRESS", "RESOLVED"];

export async function updateIssueStatusAction(
  issueId: string,
  status: string
): Promise<ActionResult<{ id: string; status: IssueStatus }>> {
  try {
    if (!issueId) {
      return { success: false, error: "ID isu tidak valid." };
    }

    if (!VALID_ISSUE_STATUSES.includes(status as IssueStatus)) {
      return { success: false, error: `Status "${status}" tidak dikenal.` };
    }

    const issue = await db.shipmentIssue.findUnique({
      where: { id: issueId },
      select: { id: true },
    });
    if (!issue) {
      return { success: false, error: "Isu tidak ditemukan atau sudah dihapus." };
    }

    const updated = await db.shipmentIssue.update({
      where: { id: issue.id },
      data: { status: status as IssueStatus },
      select: { id: true, status: true },
    });

    revalidatePath("/issues");
    revalidatePath("/");

    return { success: true, data: updated };
  } catch (error) {
    console.error("[updateIssueStatusAction] Error:", error);
    return { success: false, error: "Gagal memperbarui status isu. Silakan coba lagi." };
  }
}
