import { useContext } from "react";
import { OrderDraftContext } from "@/features/checkout/context/orderDraftContextValue";

export const useOrderDraft = () => {
  const ctx = useContext(OrderDraftContext);
  if (!ctx) throw new Error("useOrderDraft must be used inside <OrderDraftProvider>");
  return ctx;
};
