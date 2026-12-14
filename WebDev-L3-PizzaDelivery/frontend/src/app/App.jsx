import AppProviders from "./providers/AppProviders";
import AppRoutes from "./router/AppRoutes";
import Navbar from "./layout/Navbar";

/** Composition root: providers + layout + routes. No business logic here. */
export default function App() {
  return (
    <AppProviders>
      <Navbar />
      <AppRoutes />
    </AppProviders>
  );
}
