
import "dotenv/config";

import app from "./app.js";
import { connectDB } from "./config/db.js";
import { verifyMailer } from "./config/mailer.js";
import { logSafeError } from "./utils/safe-log.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    console.log("ELEZIO BACKEND STARTING...");

    await connectDB();

    app.listen(PORT, () => {
      console.log(`ELEZIO API running on port ${PORT}`);
    });

    // SMTP verification (non-blocking)
    verifyMailer()
      .then(() => {
        console.log("SMTP READY");
      })
      .catch((error) => {
        logSafeError("SMTP verification failed", error);
      });
  } catch (error) {
    logSafeError("Server startup failed", error);
    process.exit(1);
  }
};

startServer();
