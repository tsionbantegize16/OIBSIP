import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "@/features/auth/context/AuthContext";
import { OrderDraftProvider } from "@/features/checkout/context/OrderDraftContext";
import { useAuth } from "@/features/auth/hooks/useAuth";

// One order draft per signed-in user (re-mounts when the user changes).
function DraftScope({ children }) {
  const { user } = useAuth();
  const userId = user?.id || user?._id || null;
  return (
    <OrderDraftProvider key={userId || "guest"} userId={userId}>
      {children}
    </OrderDraftProvider>
  );
}

/** Global providers, outermost first: router -> auth session -> order draft. */
export default function AppProviders({ children }) {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DraftScope>{children}</DraftScope>
      </AuthProvider>
    </BrowserRouter>
  );
}
