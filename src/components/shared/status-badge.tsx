import type {
  BatchStatus,
  IssueStatus,
  ShipmentStatus,
} from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import {
  BATCH_STATUS_META,
  ISSUE_STATUS_META,
  SHIPMENT_STATUS_META,
  type StatusMeta,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

interface StatusBadgeProps<T extends string> {
  status: T;
  meta: Readonly<Record<T, StatusMeta>>;
}

function StatusBadge<T extends string>({ status, meta }: StatusBadgeProps<T>) {
  const config = meta[status];
  return (
    <Badge variant="outline" className={cn("font-medium", config.className)}>
      {config.label}
    </Badge>
  );
}

export function ShipmentStatusBadge({ status }: { status: ShipmentStatus }) {
  return <StatusBadge status={status} meta={SHIPMENT_STATUS_META} />;
}

export function IssueStatusBadge({ status }: { status: IssueStatus }) {
  return <StatusBadge status={status} meta={ISSUE_STATUS_META} />;
}

export function BatchStatusBadge({ status }: { status: BatchStatus }) {
  return <StatusBadge status={status} meta={BATCH_STATUS_META} />;
}
