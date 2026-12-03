const SAFE_CODE_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;

export const logSafeError = (context, error) => {
  const name =
    typeof error?.name === "string" && /^[A-Za-z][A-Za-z0-9]{0,79}$/.test(error.name)
      ? error.name
      : "Error";
  const details = { name };

  if (
    (typeof error?.code === "string" || typeof error?.code === "number") &&
    SAFE_CODE_PATTERN.test(String(error.code))
  ) {
    details.code = String(error.code);
  }

  if (Number.isInteger(error?.statusCode)) {
    details.statusCode = error.statusCode;
  }

  console.error(context, details);
};
