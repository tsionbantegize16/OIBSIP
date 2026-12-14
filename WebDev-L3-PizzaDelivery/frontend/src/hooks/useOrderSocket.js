import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

/**
 * Connects to the backend Socket.io server with the user's JWT and calls
 * onStatusUpdate(payload) for every "order:statusUpdated" event.
 *
 * The server puts each socket in its rooms automatically:
 *   customers -> user:<userId>     admins -> admins (every order)
 *
 * Returns "connecting" | "live" | "offline".
 */
export function useOrderSocket(token, onStatusUpdate) {
  const [status, setStatus] = useState("connecting");
  const handlerRef = useRef(onStatusUpdate);

  useEffect(() => {
    handlerRef.current = onStatusUpdate;
  }, [onStatusUpdate]);

  useEffect(() => {
    if (!token) return undefined;

    const socket = io(SOCKET_URL, {
      auth: { token },
      reconnectionDelayMax: 10000,
    });

    socket.on("connect", () => setStatus("live"));
    socket.on("disconnect", () => setStatus("offline"));
    socket.on("connect_error", () => setStatus("offline"));
    socket.on("order:statusUpdated", (payload) => handlerRef.current?.(payload));

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [token]);

  return token ? status : "offline";
}
