import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import mongoose from "mongoose";

import healthRoutes from "../src/routes/health.routes.js";

const requestHealth = async () => {
  const app = express();
  app.use("/api/v1/health", healthRoutes);

  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
    instance.once("error", reject);
  });

  try {
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api/v1/health`,
    );
    return { status: response.status, body: await response.json() };
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
};

test("health endpoint reports ready when MongoDB is connected", async () => {
  const originalReadyState = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;

  try {
    const result = await requestHealth();
    assert.equal(result.status, 200);
    assert.equal(result.body.success, true);
    assert.equal(result.body.status, "ready");
    assert.equal(result.body.checks.database, "connected");
    assert.ok(Number.isFinite(Date.parse(result.body.timestamp)));
  } finally {
    mongoose.connection.readyState = originalReadyState;
  }
});

test("health endpoint fails readiness when MongoDB is disconnected", async () => {
  const originalReadyState = mongoose.connection.readyState;
  mongoose.connection.readyState = 0;

  try {
    const result = await requestHealth();
    assert.equal(result.status, 503);
    assert.equal(result.body.success, false);
    assert.equal(result.body.status, "not_ready");
    assert.equal(result.body.checks.database, "disconnected");
  } finally {
    mongoose.connection.readyState = originalReadyState;
  }
});
