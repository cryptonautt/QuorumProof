import { useEffect, useRef, useCallback, useState } from 'react';

export type ConnectionStatus = 'connecting' | 'connected' | 'polling' | 'disconnected';

export interface RealtimeOptions {
  /** WebSocket URL. If omitted, falls back directly to polling. */
  wsUrl?: string;
  /** Polling interval in ms (default: 15000) */
  pollIntervalMs?: number;
  /** Called whenever an update event arrives (WS message or poll tick) */
  onUpdate: () => void;
  /** Jitter percentage (default: 20, meaning ±20%) */
  jitterPercent?: number;
  /** Maximum backoff time in ms (default: 120000 = 2 minutes) */
  maxBackoffMs?: number;
}

/**
 * useRealtimeUpdates — WebSocket connection with automatic polling fallback.
 *
 * Tries to open a WebSocket. If the connection fails or is unavailable,
 * falls back to polling at `pollIntervalMs` intervals with exponential backoff
 * and jitter to prevent thundering herd during simultaneous failures.
 */
export function useRealtimeUpdates({
  wsUrl,
  pollIntervalMs = 15_000,
  onUpdate,
  jitterPercent = 20,
  maxBackoffMs = 120_000,
}: RealtimeOptions): { status: ConnectionStatus; reconnect: () => void } {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const wsRef = useRef<WebSocket | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onUpdateRef = useRef(onUpdate);
  const backoffMultiplierRef = useRef(1);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  /**
   * Calculate the polling interval with exponential backoff and jitter.
   * Jitter is added as a ±percentage of the base interval to prevent
   * synchronized reconnects from multiple clients.
   */
  const getPollingIntervalWithBackoff = useCallback(() => {
    const backoffInterval = Math.min(
      pollIntervalMs * backoffMultiplierRef.current,
      maxBackoffMs
    );

    // Add jitter: random value between -jitterPercent and +jitterPercent
    const jitterRange = (backoffInterval * jitterPercent) / 100;
    const jitter = (Math.random() - 0.5) * 2 * jitterRange;

    return Math.max(1000, backoffInterval + jitter); // Minimum 1 second
  }, [pollIntervalMs, jitterPercent, maxBackoffMs]);

  const stopPolling = useCallback(() => {
    if (pollRef.current !== null) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const startPolling = useCallback(() => {
    stopPolling();
    setStatus('polling');
    const interval = getPollingIntervalWithBackoff();
    pollRef.current = setInterval(() => {
      onUpdateRef.current();
    }, interval);
  }, [getPollingIntervalWithBackoff, stopPolling]);

  const closeWs = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    closeWs();
    stopPolling();

    if (!wsUrl) {
      startPolling();
      return;
    }

    setStatus('connecting');
    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus('connected');
        stopPolling();
        // Reset backoff on successful connection
        backoffMultiplierRef.current = 1;
      };

      ws.onmessage = () => {
        onUpdateRef.current();
      };

      ws.onerror = () => {
        // Fall back to polling on error
        closeWs();
        // Increase backoff multiplier for next reconnect attempt
        backoffMultiplierRef.current = Math.min(backoffMultiplierRef.current * 2, 8);
        startPolling();
      };

      ws.onclose = (ev) => {
        // Only fall back if not a clean close initiated by us
        if (ev.code !== 1000) {
          // Increase backoff multiplier for next reconnect attempt
          backoffMultiplierRef.current = Math.min(backoffMultiplierRef.current * 2, 8);
          startPolling();
        } else {
          setStatus('disconnected');
          backoffMultiplierRef.current = 1;
        }
      };
    } catch {
      // Increase backoff multiplier on exception
      backoffMultiplierRef.current = Math.min(backoffMultiplierRef.current * 2, 8);
      startPolling();
    }
  }, [wsUrl, closeWs, stopPolling, startPolling]);

  useEffect(() => {
    // `connect()` synchronously calls setStatus as part of establishing the
    // WebSocket/polling connection (an external system) on mount and whenever
    // wsUrl/pollIntervalMs change. Deferring this to a microtask would delay
    // the initial "connecting"/"polling" status by a tick, which callers and
    // tests rely on being synchronous with mount — so it is intentionally
    // called directly here rather than deferred.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    connect();
    return () => {
      closeWs();
      stopPolling();
      setStatus('disconnected');
    };
  }, [connect, closeWs, stopPolling]);

  return { status, reconnect: connect };
}
