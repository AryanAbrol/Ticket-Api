const express = require("express");
const dotenv = require("dotenv");
const swaggerJsDoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const connectDB = require("./config/db");
const globalErrorHandler = require("./middleware/error");
const apiLimiter = require("./middleware/rate");
const { initWebSocket } = require("./websocket");

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Body Parser Middleware
app.use(express.json());

// Apply rate limiter to all API routes
app.use("/api", apiLimiter);

// Swagger Config
const swaggerOptions = {
  swaggerDefinition: {
    openapi: "3.0.0",
    info: {
      title: "TechSphere Ticket Management API",
      version: "1.0.0",
      description:
        "API for managing customer support tickets for TechSphere Solutions",
    },
    servers: [{ url: `http://localhost:${process.env.PORT || 5000}` }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ["./routes/*.js"],
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// --- API Routes ---
app.get("/", (req, res) => res.redirect("/api-docs")); // Redirect base URL to docs
app.use("/api/auth", require("./routes/auth"));
app.use("/api/tickets", require("./routes/ticket"));
app.use("/api/reports", require("./routes/report"));
app.use("/api/users", require("./routes/user"));

// Global Error Handler Middleware (should be the last middleware)
app.use(globalErrorHandler);

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () =>
  console.log(`Server running on port ${PORT}`)
);

initWebSocket(server);

// Handle unhandled promise rejections
process.on("unhandledRejection", (err, promise) => {
  console.log(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
