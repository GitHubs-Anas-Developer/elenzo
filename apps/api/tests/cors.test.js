import assert from "node:assert/strict";
import test from "node:test";
import express from "express";

import { createCorsMiddleware } from "../src/config/cors.js";

const preflight = async (clientUrls, origin) => {
  const app = express();
  app.use(createCorsMiddleware(clientUrls));
  app.use((req, res) => res.sendStatus(204));
  app.use((_error, _req, res, _next) => res.sendStatus(403));

  const server = await new Promise((resolve, reject) => {
    const listeningServer = app.listen(0, "127.0.0.1", () => {
      resolve(listeningServer);
    });
    listeningServer.once("error", reject);
  });

  try {
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api/v1/auth/refresh`,
      {
        method: "OPTIONS",
        headers: {
          Origin: origin,
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "content-type",
          Connection: "close",
        },
      },
    );

    return {
      status: response.status,
      allowOrigin: response.headers.get("access-control-allow-origin"),
      allowCredentials: response.headers.get(
        "access-control-allow-credentials",
      ),
    };
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
};

for (const clientUrl of [
  "http://localhost:3000",
  "http://localhost:3000/",
]) {
  test(`CORS allows browser origin when CLIENT_URL is ${clientUrl}`, async () => {
    assert.deepEqual(
      await preflight(clientUrl, "http://localhost:3000"),
      {
        status: 204,
        allowOrigin: "http://localhost:3000",
        allowCredentials: "true",
      },
    );
  });
}

test("CORS supports multiple comma-separated frontend URLs", async () => {
  assert.deepEqual(
    await preflight(
      "http://localhost:3000/, https://store.example.com/",
      "https://store.example.com",
    ),
    {
      status: 204,
      allowOrigin: "https://store.example.com",
      allowCredentials: "true",
    },
  );
});

test("CORS rejects unknown origins", async () => {
  assert.deepEqual(
    await preflight("http://localhost:3000/", "https://untrusted.example"),
    {
      status: 403,
      allowOrigin: null,
      allowCredentials: null,
    },
  );
});
