import React, { useCallback, useEffect, useRef } from "react";

/** Pixels the pointer may move before a hold counts as a swipe instead. */
const MOVE_TOLERANCE = 10;

/**
 * Props for an element that calls `onLongPress` once it is held for `ms`.
 * Moving the pointer cancels it, so swiping a carousel doesn't trigger it.
 */
export function useLongPress(onLongPress: () => void, ms = 500) {
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const start = useRef<{ x: number; y: number }>(undefined);

    const cancel = useCallback(() => {
        clearTimeout(timer.current);
        timer.current = undefined;
        start.current = undefined;
    }, []);

    useEffect(() => cancel, [cancel]);

    return {
        onPointerDown: (e: React.PointerEvent) => {
            cancel();
            start.current = { x: e.clientX ?? 0, y: e.clientY ?? 0 };
            timer.current = setTimeout(() => {
                cancel();
                navigator.vibrate?.(10);
                onLongPress();
            }, ms);
        },
        onPointerMove: (e: React.PointerEvent) => {
            if (!start.current) {
                return;
            }
            const dx = (e.clientX ?? 0) - start.current.x;
            const dy = (e.clientY ?? 0) - start.current.y;

            if (Math.hypot(dx, dy) > MOVE_TOLERANCE) {
                cancel();
            }
        },
        onPointerUp: cancel,
        onPointerCancel: cancel,
        onPointerLeave: cancel,
        // A hold opens the browser's menu on Android; the hold is ours.
        onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    };
}
