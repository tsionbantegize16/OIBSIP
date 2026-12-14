const path = require("path");
const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");
const env = require("./env");

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Oasis Pizza Delivery API",
      version: "1.0.0",
      description: "REST API for the Oasis Infobyte Level 3 Pizza Delivery app.",
    },
    servers: [{ url: `http://localhost:${env.PORT}` }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Route not found - /api/unknown" },
          },
        },
      },
    },
  },
  // server.js holds the /api/health doc; routes/*.js will hold module docs.
  // Forward slashes so the glob also matches on Windows.
  apis: [
    path.join(__dirname, "..", "server.js"),
    path.join(__dirname, "..", "routes", "*.js"),
  ].map((p) => p.replace(/\\/g, "/")),
});

const setupSwagger = (app) => {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get("/api-docs.json", (req, res) => res.json(swaggerSpec));
};

module.exports = { setupSwagger, swaggerSpec };
