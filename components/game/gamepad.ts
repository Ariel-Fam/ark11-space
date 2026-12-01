export type FlightInput = Record<string, boolean | number>;

/** Rescale outside the deadzone so small inputs remain smooth. */
export function deadzone(value: number, threshold = 0.18): number {
  if (!Number.isFinite(value) || Math.abs(value) <= threshold) return 0;
  return Math.sign(value) * Math.min(1, (Math.abs(value) - threshold) / (1 - threshold));
}

export function applyGamepad(input: FlightInput, pad?: Gamepad | null) {
  const active = pad?.connected && pad.mapping === 'standard' ? pad : null;
  const pressed = (index: number) => (active?.buttons[index]?.value ?? 0) > 0.2;
  input.PadConnected = Boolean(active);
  input.PadX = deadzone(active?.axes[0] ?? 0);
  input.PadY = deadzone(active?.axes[1] ?? 0);
  input.PadLookX = deadzone(active?.axes[2] ?? 0);
  input.PadLookY = deadzone(active?.axes[3] ?? 0);
  input.PadAscend = pressed(0); // Cross / A
  input.PadDescend = pressed(1); // Circle / B
  input.PadFire = pressed(7); // R2 / RT
  input.PadBoost = pressed(6); // L2 / LT
  input.PadMenu = pressed(9); // Options / Menu
}
