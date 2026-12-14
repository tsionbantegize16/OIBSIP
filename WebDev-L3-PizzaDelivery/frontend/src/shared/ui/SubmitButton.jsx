import { LoaderCircle } from "lucide-react";

export default function SubmitButton({ loading, loadingText, children, variant = "primary", ...props }) {
  return (
    <button type="submit" className={`btn btn-${variant} btn-block`} disabled={loading} {...props}>
      {loading ? (
        <>
          <LoaderCircle size={18} className="spin" aria-hidden="true" />
          {loadingText || "Please wait…"}
        </>
      ) : (
        children
      )}
    </button>
  );
}
