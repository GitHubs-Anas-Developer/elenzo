import test from "node:test";
import assert from "node:assert/strict";

import {
  hasSupportedImageSignature,
  hasSupportedVideoSignature,
} from "../src/utils/file-signatures.js";

const makeFtypFile = (brand) => {
  const buffer = Buffer.alloc(12);
  buffer.writeUInt32BE(buffer.length, 0);
  buffer.write("ftyp", 4, "ascii");
  buffer.write(brand, 8, "ascii");
  return buffer;
};

test("image upload signature checks require the MIME type to match content", () => {
  assert.equal(
    hasSupportedImageSignature({
      mimetype: "image/jpeg",
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0x00]),
    }),
    true,
  );
  assert.equal(
    hasSupportedImageSignature({
      mimetype: "image/png",
      buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    }),
    true,
  );
  assert.equal(
    hasSupportedImageSignature({
      mimetype: "image/webp",
      buffer: Buffer.from("RIFF0000WEBP", "ascii"),
    }),
    true,
  );
  assert.equal(
    hasSupportedImageSignature({
      mimetype: "image/png",
      buffer: Buffer.from([0xff, 0xd8, 0xff]),
    }),
    false,
  );
});

test("video upload signature checks distinguish MP4, MOV, and WebM content", () => {
  assert.equal(
    hasSupportedVideoSignature({
      mimetype: "video/mp4",
      buffer: makeFtypFile("isom"),
    }),
    true,
  );
  assert.equal(
    hasSupportedVideoSignature({
      mimetype: "video/quicktime",
      buffer: makeFtypFile("qt  "),
    }),
    true,
  );
  assert.equal(
    hasSupportedVideoSignature({
      mimetype: "video/webm",
      buffer: Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x00]),
    }),
    true,
  );
  assert.equal(
    hasSupportedVideoSignature({
      mimetype: "video/mp4",
      buffer: makeFtypFile("qt  "),
    }),
    false,
  );
  assert.equal(
    hasSupportedVideoSignature({
      mimetype: "video/mp4",
      buffer: Buffer.from("not a video"),
    }),
    false,
  );
});
