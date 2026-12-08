import {
  DEFAULT_ASSISTANT_MODEL,
  isAssistantModelId,
  type AssistantModelId,
} from "@/lib/assistant-models";
import type { AssistantUIMessage } from "./types";

/**
 * Where a conversation lives between renders.
 *
 * The thread goes in `sessionStorage`: it survives a reload and a click
 * through to a project page and back, and it dies with the tab. Nothing is
 * written server-side - there is no account here and no reason to keep a
 * stranger's questions after they have left.
 *
 * The model choice goes in `localStorage` instead, because it is a preference
 * rather than a conversation, and someone who picked the deep model once will
 * want it again tomorrow. It is re-validated on read here and *again* on the
 * server for every request; a tampered value is a 400, not a bill.
 */

const THREAD_KEY = "portfolio:assistant:thread:v1";
const MODEL_KEY = "portfolio:assistant:model:v1";

/**
 * Ceiling on what is worth persisting. Tool results carry image URLs and
 * galleries, so a long thread is heavier than it looks, and sessionStorage
 * throws rather than evicting when a browser's quota runs out.
 */
const MAX_STORED_CHARS = 400_000;

function session(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    // Private modes and blocked third-party storage both throw on access.
    return null;
  }
}

function local(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function looksLikeMessage(value: unknown): value is AssistantUIMessage {
  if (typeof value !== "object" || value === null) return false;
  const message = value as Partial<AssistantUIMessage>;
  return (
    typeof message.id === "string" &&
    (message.role === "user" || message.role === "assistant" || message.role === "system") &&
    Array.isArray(message.parts)
  );
}

export function loadThread(): AssistantUIMessage[] | null {
  const store = session();
  if (!store) return null;
  try {
    const raw = store.getItem(THREAD_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const messages = parsed.filter(looksLikeMessage);
    return messages.length ? messages : null;
  } catch {
    return null;
  }
}

export function saveThread(messages: AssistantUIMessage[]): void {
  const store = session();
  if (!store) return;
  try {
    if (messages.length === 0) {
      store.removeItem(THREAD_KEY);
      return;
    }
    const serialized = JSON.stringify(messages);
    if (serialized.length > MAX_STORED_CHARS) return;
    store.setItem(THREAD_KEY, serialized);
  } catch {
    // A full quota is not worth interrupting a conversation over.
  }
}

export function clearThread(): void {
  try {
    session()?.removeItem(THREAD_KEY);
  } catch {
    // ignored
  }
}

export function loadModelId(fallback: AssistantModelId = DEFAULT_ASSISTANT_MODEL): AssistantModelId {
  try {
    const stored = local()?.getItem(MODEL_KEY);
    return isAssistantModelId(stored) ? stored : fallback;
  } catch {
    return fallback;
  }
}

export function saveModelId(id: AssistantModelId): void {
  try {
    local()?.setItem(MODEL_KEY, id);
  } catch {
    // ignored
  }
}
