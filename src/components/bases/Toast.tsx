import React from "react";
import * as RadixToast from "@radix-ui/react-toast";
import styled from "styled-components";
import { useAtom } from "jotai";
import { toastState } from "../../common/shareState";
import Notification, { NotificationProps } from "./Notification";

interface ToastProps {
    position: Position;
}

/** How far each card behind the front one peeks out of the collapsed deck. */
const PEEK_PX = 10;
/** How much smaller each card behind the front one is. */
const SCALE_STEP = 0.05;
/** Gap between cards when the deck is fanned out. */
const GAP_PX = 8;
/** Cards shown in the collapsed deck; any further back fade out. */
const VISIBLE_IN_DECK = 3;

interface DeckLayout {
    styles: Record<string, React.CSSProperties>;
    height: number;
}

/**
 * Places each toast (newest first) in the deck. Collapsed, older toasts tuck behind the front
 * one, smaller and offset; expanded, they stack into a list below (or above) it.
 */
function layoutDeck(
    newestFirst: NotificationProps[],
    heights: Record<string, number>,
    isExpanded: boolean,
    isTop: boolean
): DeckLayout {
    const sign = isTop ? 1 : -1;
    const frontHeight = heights[newestFirst[0]?.id] ?? 0;
    const styles: Record<string, React.CSSProperties> = {};
    let offset = 0;

    newestFirst.forEach((toast, i) => {
        const y = isExpanded ? offset : i * PEEK_PX;
        offset += (heights[toast.id] ?? 0) + GAP_PX;
        styles[toast.id] = {
            "--toast-y": `${sign * y}px`,
            "--toast-scale": isExpanded ? 1 : 1 - i * SCALE_STEP,
            "--toast-opacity": i < VISIBLE_IN_DECK ? 1 : 0,
            zIndex: newestFirst.length - i,
            // Behind the front card, take its height so only a thin edge shows.
            height: !isExpanded && i > 0 && frontHeight ? frontHeight : undefined,
        } as React.CSSProperties;
    });

    const visible = Math.min(newestFirst.length, VISIBLE_IN_DECK);
    const height = isExpanded
        ? Math.max(offset - GAP_PX, 0)
        : visible
          ? frontHeight + (visible - 1) * PEEK_PX
          : 0;

    return { styles, height };
}

const Toast: React.FC<ToastProps> = ({ position }) => {
    const [notificationList, setNotificationList] = useAtom(toastState);
    const [heights, setHeights] = React.useState<Record<string, number>>({});
    const [leavingIds, setLeavingIds] = React.useState<string[]>([]);
    const [isHovered, setIsHovered] = React.useState(false);
    const [hasFocus, setHasFocus] = React.useState(false);
    const viewportRef = React.useRef<HTMLOListElement>(null);
    const isTop = position.startsWith("top");
    const isRight = position.endsWith("right");
    const isExpanded = isHovered || hasFocus;

    const onHeightChange = React.useCallback((id: string, height: number) => {
        setHeights((prev) => (prev[id] === height ? prev : { ...prev, [id]: height }));
    }, []);

    const onDismiss = React.useCallback((id: string) => {
        setLeavingIds((prev) => (prev.includes(id) ? prev : prev.concat(id)));
    }, []);

    const onClose = React.useCallback(
        (id: string) => {
            setNotificationList((prev) => prev.filter((x) => x.id !== id));
            setLeavingIds((prev) => prev.filter((x) => x !== id));
            setHeights((prev) => {
                const next = { ...prev };
                delete next[id];

                return next;
            });
        },
        [setNotificationList]
    );

    // Hover (mouse) or focus (keyboard, or a tap on touch screens) fans the deck out. Toasts are
    // portalled into the viewport, so React's synthetic events from them never reach it: listen
    // on the DOM node, as Radix does for its own pause handling.
    React.useEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;
        const onPointerEnter = (e: PointerEvent) => e.pointerType === "mouse" && setIsHovered(true);
        const onPointerLeave = (e: PointerEvent) =>
            e.pointerType === "mouse" && setIsHovered(false);
        const onFocusIn = () => setHasFocus(true);
        const onFocusOut = (e: FocusEvent) => {
            if (!viewport.contains(e.relatedTarget as Node | null)) setHasFocus(false);
        };
        viewport.addEventListener("pointerenter", onPointerEnter);
        viewport.addEventListener("pointerleave", onPointerLeave);
        viewport.addEventListener("focusin", onFocusIn);
        viewport.addEventListener("focusout", onFocusOut);

        return () => {
            viewport.removeEventListener("pointerenter", onPointerEnter);
            viewport.removeEventListener("pointerleave", onPointerLeave);
            viewport.removeEventListener("focusin", onFocusIn);
            viewport.removeEventListener("focusout", onFocusOut);
        };
    }, []);

    // Radix moves focus to the viewport when a focused toast closes, and keeps every timer paused
    // while focus stays there. Let go once the last toast is gone, or the next one would never hide.
    React.useEffect(() => {
        const focused = document.activeElement;
        if (notificationList.length || !(focused instanceof HTMLElement)) return;
        if (viewportRef.current?.contains(focused)) focused.blur();
    }, [notificationList.length]);

    // Newest first, without changing the atom's array.
    const newestFirst = [...notificationList].reverse();
    const staying = newestFirst.filter((x) => !leavingIds.includes(x.id));
    const deck = layoutDeck(staying, heights, isExpanded, isTop);
    // A leaving toast keeps the place it had in the full deck, so it slides out from there.
    const fullDeck = layoutDeck(newestFirst, heights, isExpanded, isTop);
    const viewportHeight = staying.length ? deck.height : fullDeck.height;

    return (
        <RadixToast.Provider swipeDirection={isRight ? "right" : "left"} label="Notification">
            {newestFirst.map((t) => (
                <Notification
                    key={t.id}
                    id={t.id}
                    text={t.text}
                    type={t.type}
                    isFront={staying[0]?.id === t.id}
                    isExpanded={isExpanded}
                    style={deck.styles[t.id] ?? fullDeck.styles[t.id]}
                    onHeightChange={onHeightChange}
                    onDismiss={onDismiss}
                    onClose={onClose}
                />
            ))}
            <Viewport
                ref={viewportRef}
                data-position={position}
                style={
                    {
                        height: viewportHeight,
                        "--toast-dir": isRight ? 1 : -1,
                        "--toast-origin": isTop ? "center bottom" : "center top",
                        "--toast-anchor-top": isTop ? "0" : "auto",
                        "--toast-anchor-bottom": isTop ? "auto" : "0",
                    } as React.CSSProperties
                }
            />
        </RadixToast.Provider>
    );
};

const edge = "12px";
const safeTop = `calc(env(safe-area-inset-top, 0px) + ${edge})`;
const safeBottom = `calc(env(safe-area-inset-bottom, 0px) + ${edge})`;
const safeLeft = `calc(env(safe-area-inset-left, 0px) + ${edge})`;
const safeRight = `calc(env(safe-area-inset-right, 0px) + ${edge})`;

const Viewport = styled(RadixToast.Viewport)`
    position: fixed;
    z-index: 1100;
    width: min(360px, calc(100vw - ${safeLeft} - ${safeRight}));
    margin: 0;
    padding: 0;
    list-style: none;
    outline: none;
    transition: height 300ms cubic-bezier(0.21, 1.02, 0.73, 1);

    &[data-position="top-right"] {
        top: ${safeTop};
        right: ${safeRight};
    }
    &[data-position="top-left"] {
        top: ${safeTop};
        left: ${safeLeft};
    }
    &[data-position="bottom-right"] {
        bottom: ${safeBottom};
        right: ${safeRight};
    }
    &[data-position="bottom-left"] {
        bottom: ${safeBottom};
        left: ${safeLeft};
    }
`;

type Position = "top-right" | "top-left" | "bottom-left" | "bottom-right";

export default Toast;
