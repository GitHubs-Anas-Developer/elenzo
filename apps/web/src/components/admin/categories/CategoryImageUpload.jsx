
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { App as AntdApp, Button, Card } from "antd";
import { ImagePlus, Trash2 } from "lucide-react";

export default function CategoryImageUpload({
  image,
  onImageChange,
  onImageRemove,
}) {
  const { notification } = AntdApp.useApp();
  const [previewUrl, setPreviewUrl] = useState("");
  const preview = image instanceof File ? previewUrl : image?.url || "";

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      notification.error({
        message: "Unsupported format",
        description: "Please select a JPG, PNG or WEBP image.",
      });
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      notification.error({
        message: "File too large",
        description: "Image size must be less than 5MB.",
      });
      e.target.value = "";
      return;
    }

    setPreviewUrl(URL.createObjectURL(file));
    onImageChange(file);
    e.target.value = "";
  };

  const handleImageRemove = () => {
    setPreviewUrl("");
    onImageRemove();
  };

  return (
    <Card
      className="!border-[#E2E8F0]"
      title={
        <div className="py-0.5">
          <h2 className="!m-0 text-base font-bold text-[#101828]">
            Category Image
          </h2>
          <p className="mt-0.5 text-xs font-normal text-[#64748B]">
            Upload a category image. JPG, PNG or WEBP, maximum 5MB.
          </p>
        </div>
      }
    >
      <div>
        {preview ? (
          <div className="relative max-w-sm">
            <div className="relative aspect-video overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <Image
                src={preview}
                alt="Category preview"
                fill
                unoptimized
                className="object-contain p-2"
              />
            </div>

            <Button
              type="primary"
              danger
              size="small"
              shape="circle"
              onClick={handleImageRemove}
              className="!absolute !-right-2 !-top-2 shadow-sm"
              aria-label="Remove category image"
              icon={<Trash2 size={14} />}
            />
          </div>
        ) : (
          <label className="flex min-h-48 max-w-sm cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center transition hover:border-[#0755E9] hover:bg-[#EFF6FF]/60">
            <ImagePlus size={32} className="text-[#94A3B8]" />

            <span className="mt-3 text-sm font-semibold text-[#101828]">
              Click to select category image
            </span>

            <span className="mt-1 text-xs text-[#64748B]">
              JPG, PNG or WEBP (Max 5MB)
            </span>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}

        {image instanceof File && (
          <p className="mt-3 max-w-sm truncate text-xs text-[#64748B]">
            Selected: {image.name}
          </p>
        )}
      </div>
    </Card>
  );
}
