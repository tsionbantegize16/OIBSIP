const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";
const SCRIPT_ID = "razorpay-checkout-js";

let loading = null; // one shared promise -> never two <script> tags

/**
 * Loads Razorpay Checkout into window.Razorpay once.
 * Resolves true when ready, false if the script can't load (offline, blocked).
 * A failed attempt is forgotten so the next call can retry.
 */
export default function loadRazorpay() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (loading) return loading;

  loading = new Promise((resolve) => {
    let script = document.getElementById(SCRIPT_ID);
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = SCRIPT_SRC;
      script.async = true;
      document.body.appendChild(script);
    }

    const done = (ok) => {
      script.removeEventListener("load", onLoad);
      script.removeEventListener("error", onError);
      if (!ok) {
        script.remove();
        loading = null;
      }
      resolve(ok);
    };
    const onLoad = () => done(Boolean(window.Razorpay));
    const onError = () => done(false);

    script.addEventListener("load", onLoad);
    script.addEventListener("error", onError);
  });

  return loading;
}
