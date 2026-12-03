import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import "./StatusNotification.css";

type Notice = { message: string; kind: "success" | "error"; id: number };
type StatusNotifications = {
  success: (message: string) => void;
  error: (message: string) => void;
  clear: () => void;
};

const StatusNotificationContext = createContext<StatusNotifications | null>(null);

export function StatusNotificationProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const nextId = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const clear = useCallback(() => {
    window.clearTimeout(timer.current);
    setNotice(null);
  }, []);

  const show = useCallback((message: string, kind: Notice["kind"]) => {
    window.clearTimeout(timer.current);
    const id = ++nextId.current;
    setNotice({ message, kind, id });
    timer.current = window.setTimeout(() => setNotice(null), kind === "error" ? 6000 : 4500);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const success = useCallback((message: string) => show(message, "success"), [show]);
  const error = useCallback((message: string) => show(message, "error"), [show]);
  const value = useMemo(() => ({ success, error, clear }), [success, error, clear]);

  return (
    <StatusNotificationContext.Provider value={value}>
      {children}
      {notice && (
        <div className="status-notification-container" aria-live="polite">
          <div
            key={notice.id}
            className={`status-notification status-notification-${notice.kind}`}
            role={notice.kind === "error" ? "alert" : "status"}
          >
            {notice.message}
            <button type="button" className="status-notification-dismiss" onClick={clear} aria-label="Dismiss notification">×</button>
          </div>
        </div>
      )}
    </StatusNotificationContext.Provider>
  );
}

export function useStatusNotification() {
  const context = useContext(StatusNotificationContext);
  if (!context) throw new Error("useStatusNotification must be used within StatusNotificationProvider");
  return context;
}