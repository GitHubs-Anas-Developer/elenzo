"use client";

import { Alert, Button, Empty } from "antd";
import { RefreshCw } from "lucide-react";

export function AdminEmptyState({
  title = "No records found",
  description = "Try adjusting your search or filter criteria.",
  action = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#101828]">{title}</p>
            {description && (
              <p className="text-xs text-[#64748B]">{description}</p>
            )}
          </div>
        }
      >
        {action}
      </Empty>
    </div>
  );
}

export function AdminErrorState({
  title = "Unable to load data",
  description = "Something went wrong while fetching records. Please try again.",
  onRetry,
  retrying = false,
}) {
  return (
    <Alert
      type="error"
      showIcon
      title={title}
      description={description}
      action={
        onRetry ? (
          <Button
            size="small"
            danger
            icon={<RefreshCw size={13} className={retrying ? "animate-spin" : ""} />}
            onClick={onRetry}
            disabled={retrying}
          >
            Retry
          </Button>
        ) : null
      }
    />
  );
}
