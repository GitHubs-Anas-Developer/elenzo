import { getShiprocketConfig } from "../config/shiprocket.config.js";
import { createError } from "../utils/createError.js";

const DEFAULT_TIMEOUT_MS = 15_000;

export class ShiprocketClient {
  constructor({ fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
    this.fetchImpl = fetchImpl;
    this.timeoutMs = timeoutMs;
    this.token = null;
    this.tokenExpiresAt = 0;
  }

  async request(path, { method = "GET", body, authenticated = true } = {}) {
    const config = getShiprocketConfig();
    const headers = { Accept: "application/json" };

    if (authenticated) {
      headers.Authorization = `Bearer ${await this.getToken(config)}`;
    }
    if (body !== undefined) headers["Content-Type"] = "application/json";

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    let response;
    try {
      response = await this.fetchImpl(`${config.baseURL}${path}`, {
        method,
        headers,
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        signal: controller.signal,
      });
    } catch (error) {
      throw createError(
        error?.name === "AbortError"
          ? "Shiprocket request timed out; check provider status before retrying"
          : "Unable to reach Shiprocket; check provider status before retrying",
        error?.name === "AbortError" ? 504 : 502,
      );
    } finally {
      clearTimeout(timeout);
    }

    let data;
    try {
      data = await response.json();
    } catch {
      throw createError("Shiprocket returned an invalid response", 502);
    }

    if (!response.ok) {
      const message = typeof data?.message === "string"
        ? data.message.slice(0, 300)
        : "Shiprocket request failed";
      throw createError(message, response.status >= 500 ? 502 : response.status);
    }

    return data;
  }

  async getToken(config = getShiprocketConfig()) {
    if (this.token && Date.now() < this.tokenExpiresAt - 30 * 60 * 1000) {
      return this.token;
    }

    const data = await this.request("/auth/login", {
      method: "POST",
      authenticated: false,
      body: { email: config.email, password: config.password },
    });

    if (typeof data?.token !== "string" || !data.token) {
      throw createError("Shiprocket authentication response did not include a token", 502);
    }

    const expiresIn = Number(data.expires_in) || 10 * 24 * 60 * 60;
    this.token = data.token;
    this.tokenExpiresAt = Date.now() + expiresIn * 1000;
    return this.token;
  }

  async get(path) {
    return this.request(path);
  }

  async post(path, body) {
    return this.request(path, { method: "POST", body });
  }
}

export const shiprocketClient = new ShiprocketClient();
