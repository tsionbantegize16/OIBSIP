import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react";

const ICONS = { success: CircleCheck, error: CircleX, warning: TriangleAlert, info: Info };

export default function Alert({ type = "info", title, children }) {
  if (!children && !title) return null;
  const Icon = ICONS[type] || Info;
  return (
    <div className={`alert alert-${type}`} role={type === "error" ? "alert" : "status"}>
      <Icon size={20} className="alert-icon" aria-hidden="true" />
      <div>
        {title && <strong className="alert-title">{title}</strong>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}
