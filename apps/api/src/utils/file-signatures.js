const isBuffer = (value) => Buffer.isBuffer(value);

export const hasSupportedImageSignature = (file) => {
  if (!isBuffer(file?.buffer)) return false;

  switch (file.mimetype) {
    case "image/jpeg":
      return (
        file.buffer.length >= 3 &&
        file.buffer[0] === 0xff &&
        file.buffer[1] === 0xd8 &&
        file.buffer[2] === 0xff
      );
    case "image/png":
      return file.buffer.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      );
    case "image/webp":
      return (
        file.buffer.length >= 12 &&
        file.buffer.toString("ascii", 0, 4) === "RIFF" &&
        file.buffer.toString("ascii", 8, 12) === "WEBP"
      );
    default:
      return false;
  }
};

export const hasSupportedVideoSignature = (file) => {
  if (!isBuffer(file?.buffer)) return false;

  if (file.mimetype === "video/webm") {
    return file.buffer.subarray(0, 4).equals(
      Buffer.from([0x1a, 0x45, 0xdf, 0xa3]),
    );
  }

  if (file.mimetype === "video/mp4" || file.mimetype === "video/quicktime") {
    if (file.buffer.length < 12 || file.buffer.toString("ascii", 4, 8) !== "ftyp") {
      return false;
    }

    const brand = file.buffer.toString("ascii", 8, 12);
    return file.mimetype === "video/quicktime"
      ? brand === "qt  "
      : brand !== "qt  ";
  }

  return false;
};
