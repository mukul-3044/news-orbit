const KEY = "newsbloom-auth-flow";
const MAX_AGE = 10 * 60 * 1000;

type Mode = "setup" | "reset";

function sessionId(token: string): string {
  try {
    const part = token.split(".")[1];

    const base64 = part
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const payload = JSON.parse(atob(base64));

    return typeof payload.session_id === "string"
      ? payload.session_id
      : "";
  } catch {
    return "";
  }
}

export function clearAuthFlow() {
  sessionStorage.removeItem(KEY);
}

export function saveAuthFlow(
  userId: string,
  token: string,
  mode: Mode
) {
  const id = sessionId(token);

  if (!id) {
    throw new Error("Invalid session identifier");
  }

  sessionStorage.setItem(
    KEY,
    JSON.stringify({
      userId,
      sessionId: id,
      mode,
      createdAt: Date.now(),
    })
  );
}

export function verifyAuthFlow(
  userId: string,
  token: string,
  mode: Mode
): boolean {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return false;

    const flow = JSON.parse(raw);
    const id = sessionId(token);
    const age = Date.now() - flow.createdAt;

    return (
      Boolean(id) &&
      flow.userId === userId &&
      flow.sessionId === id &&
      flow.mode === mode &&
      age >= 0 &&
      age <= MAX_AGE
    );
  } catch {
    return false;
  }
}
