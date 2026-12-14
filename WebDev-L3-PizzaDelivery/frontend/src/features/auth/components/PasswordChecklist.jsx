import { Check, X } from "lucide-react";
import { PASSWORD_RULES } from "@/features/auth/lib/validation";

/** Live checklist of password rules under a password field. */
export default function PasswordChecklist({ password }) {
  return (
    <ul className="password-rules" aria-label="Password requirements">
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password);
        return (
          <li key={rule.id} className={ok ? "rule-ok" : "rule-pending"}>
            {ok ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
            {rule.label}
            <span className="sr-only">{ok ? " (met)" : " (not met)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
