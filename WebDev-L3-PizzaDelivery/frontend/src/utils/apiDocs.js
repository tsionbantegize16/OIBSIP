// Swagger UI lives next to the API: http://localhost:5000/api -> /api-docs
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const API_DOCS_URL = API_URL.replace(/\/api\/?$/, "") + "/api-docs";
