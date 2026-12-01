import { useEffect, useRef } from "react";
import { applyGamepad, type FlightInput } from "./gamepad";

export function useKeyboard() {
  const keys = useRef<FlightInput>({});
  useEffect(() => {
    let frame = 0;
    let menuHeld = false;
    const clear = () => { keys.current = {}; menuHeld = false; };
    const onKeyDown = (event: KeyboardEvent) => {
      keys.current[event.code] = true;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => { keys.current[event.code] = false; };
    const poll = () => {
      if (document.hasFocus() && !document.hidden) {
        const pad = Array.from(navigator.getGamepads?.() ?? []).find(p => p?.connected && p.mapping === 'standard');
        applyGamepad(keys.current, pad);
        const menu = Boolean(keys.current.PadMenu);
        if (menu && !menuHeld) window.dispatchEvent(new Event('ark-controller-menu'));
        menuHeld = menu;
      } else clear();
      frame = requestAnimationFrame(poll);
    };
    frame = requestAnimationFrame(poll);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clear);
    window.addEventListener('gamepaddisconnected', clear);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
      window.removeEventListener('gamepaddisconnected', clear);
    };
  }, []);
  return keys;
}
