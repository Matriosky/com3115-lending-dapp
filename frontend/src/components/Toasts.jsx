import { AlertTriangle, CheckCircle2 } from "lucide-react";

export default function Toasts({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>
          {toast.type === "success" ? (
            <CheckCircle2 className="icon-sm text-emerald" />
          ) : (
            <AlertTriangle className="icon-sm text-rose" />
          )}
          <div>
            <p className="toast-title">{toast.title}</p>
            <p className="toast-msg">{toast.message}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
