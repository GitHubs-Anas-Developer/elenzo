"use client";

import { useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { Alert, Button, Card, Input, Progress, Tag, Tooltip } from "antd";
import { ImagePlus, Sparkles, Star, Trash2, Wand2 } from "lucide-react";

const getImagePreview = (img) => {
  if (!img) return "";
  if (typeof File !== "undefined" && img instanceof File) {
    return URL.createObjectURL(img);
  }
  return img.url || "";
};

export default function ProductSmartAIGenerator({
  productName = "",
  onProductNameChange,
  supplierDescription = "",
  onSupplierDescriptionChange,
  images = [],
  primaryIndex = 0,
  onAddImages,
  onRemoveImage,
  onSetPrimary,
  onGenerate,
  generating = false,
  progress = null,
  error = "",
  lastGeneratedMeta = null,
}) {
  const fileInputRef = useRef(null);

  const previews = useMemo(
    () => images.map((img) => getImagePreview(img)),
    [images],
  );

  useEffect(() => {
    return () => {
      previews.forEach((src) => {
        if (src.startsWith("blob:")) {
          URL.revokeObjectURL(src);
        }
      });
    };
  }, [previews]);

  return (
    <Card
      className="!border-[#0755E9]/25 !bg-gradient-to-br from-[#EFF6FF]/60 via-white to-white shadow-xs"
      title={
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0755E9] text-white shadow-xs">
              <Sparkles size={17} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="!m-0 text-base font-bold text-[#101828]">
                  Smart AI Product Generator
                </h2>
                <Tag color="blue" className="!m-0 !text-[11px] !font-bold">
                  Vision AI
                </Tag>
              </div>
              <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                Enter a product name, paste supplier notes, and attach photos to auto-fill descriptions, highlights, specifications, SEO &amp; category.
              </p>
            </div>
          </div>

          {lastGeneratedMeta && (
            <Tag color="green" className="!m-0 !text-[11px] !font-semibold">
              Generated ({lastGeneratedMeta.provider} · {lastGeneratedMeta.model})
            </Tag>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {error && <Alert type="error" showIcon title={error} />}

        {progress?.active && (
          <div className="rounded-xl border border-[#0755E9]/25 bg-[#EFF6FF] p-3.5">
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#082B70]">
              <span>{progress.label || "Generating product details..."}</span>
              <span>{progress.percent ?? 0}%</span>
            </div>
            <Progress
              percent={progress.percent ?? 0}
              status="active"
              strokeColor="#0755E9"
              showInfo={false}
              size="small"
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Product Name & Supplier Description */}
          <div className="space-y-[18px] lg:col-span-7">
            <div>
              <label
                htmlFor="ai-product-name"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]"
              >
                Product Name *
              </label>
              <Input
                id="ai-product-name"
                size="large"
                maxLength={150}
                value={productName}
                onChange={(e) => onProductNameChange(e.target.value)}
                placeholder="e.g. Sony WH-1000XM5 Wireless Noise Cancelling Headphones"
                disabled={generating}
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="ai-supplier-desc"
                  className="!mb-0 block text-xs font-semibold uppercase tracking-wide text-[#475569]"
                >
                  Supplier Description / Spec Sheet
                </label>
                <span className="text-[11px] text-[#64748B]">
                  {supplierDescription.length}/8000
                </span>
              </div>
              <Input.TextArea
                id="ai-supplier-desc"
                rows={4}
                maxLength={8000}
                value={supplierDescription}
                onChange={(e) => onSupplierDescriptionChange(e.target.value)}
                placeholder="Paste raw supplier specs, bullet points, or catalog notes here. AI will never invent prices, SKUs, stock, or hidden technical specs."
                disabled={generating}
              />
            </div>
          </div>

          {/* Right: Multi-Image Upload & Primary Thumbnail Selector */}
          <div className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 lg:col-span-5">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Product Images ({images.length}/7)
                </span>
                <Button
                  size="small"
                  icon={<ImagePlus size={14} />}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={generating || images.length >= 7}
                >
                  Add Images
                </Button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={onAddImages}
                className="hidden"
              />

              {images.length === 0 ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={generating}
                  className="flex min-h-[132px] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-center transition hover:border-[#0755E9] hover:bg-[#EFF6FF]/60"
                >
                  <ImagePlus size={24} className="text-[#0755E9]" />
                  <span className="mt-2 text-xs font-semibold text-[#101828]">
                    Upload product photos for Vision AI
                  </span>
                  <span className="mt-1 text-[11px] text-[#64748B]">
                    JPG, PNG, WEBP (max 5MB each) · Uploaded once to Cloudinary
                  </span>
                </button>
              ) : (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {images.map((img, idx) => {
                    const src = previews[idx];
                    const isPrimary = idx === primaryIndex;
                    return (
                      <div
                        key={`ai-img-${idx}`}
                        className={`group relative overflow-hidden rounded-lg border bg-[#F8FAFC] ${
                          isPrimary
                            ? "border-[#0755E9] ring-2 ring-[#0755E9]/20"
                            : "border-[#E2E8F0]"
                        }`}
                      >
                        <div className="relative aspect-square w-full">
                          {src && (
                            <Image
                              src={src}
                              alt={`Product ${idx + 1}`}
                              fill
                              unoptimized
                              className="object-contain p-1.5"
                            />
                          )}
                        </div>
                        <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-white px-1.5 py-1">
                          <Tooltip title={isPrimary ? "Primary Thumbnail" : "Set as Primary"}>
                            <button
                              type="button"
                              onClick={() => onSetPrimary(idx)}
                              disabled={generating}
                              className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${
                                isPrimary
                                  ? "text-[#0755E9]"
                                  : "text-[#64748B] hover:text-[#0755E9]"
                              }`}
                            >
                              <Star
                                size={11}
                                className={isPrimary ? "fill-[#0755E9]" : ""}
                              />
                              <span>{isPrimary ? "Main" : "Set"}</span>
                            </button>
                          </Tooltip>
                          <Tooltip title="Remove">
                            <button
                              type="button"
                              onClick={() => onRemoveImage(idx)}
                              disabled={generating}
                              className="text-[#64748B] hover:text-red-600"
                              aria-label={`Remove image ${idx + 1}`}
                            >
                              <Trash2 size={11} />
                            </button>
                          </Tooltip>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
              <span className="text-[11px] text-[#64748B]">
                SKU, MRP, Price, Stock &amp; Warranty remain manual.
              </span>
              <Button
                type="primary"
                icon={<Wand2 size={15} />}
                loading={generating}
                onClick={onGenerate}
              >
                {generating ? "Generating..." : "Generate with AI"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
