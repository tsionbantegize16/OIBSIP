import { createContext } from "react";

// Kept in its own file so AuthContext.jsx only exports a component
// (keeps React Fast Refresh working).
export const AuthContext = createContext(null);
