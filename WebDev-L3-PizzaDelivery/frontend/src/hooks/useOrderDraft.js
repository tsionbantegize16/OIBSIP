import { useContext } from "react";
import { OrderDraftContext } from "../context/orderDraftContextValue";

export const useOrderDraft = () => {
  const ctx = useContext(OrderDraftContext);
  if (!ctx) throw new Error("useOrderDraft must be used inside <OrderDraftProvider>");
  return ctx;
};
