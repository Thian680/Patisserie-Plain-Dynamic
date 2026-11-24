import app from "./app.js";
import { config } from "./config/env.js";

app.listen(config.port, () => {
    console.log("---------------------------")
    console.log("AKOANG PATISERRIE IS ONLINE")
    console.log("---------------------------");

    console.log(`Server running at https://localhost:${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
    console.log("API is ready");
});