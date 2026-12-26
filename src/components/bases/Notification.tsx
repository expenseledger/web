import React from "react";
import * as RadixToast from "@radix-ui/react-toast";
import { Card, Flex, IconButton, Text } from "@radix-ui/themes";
import { Cross2Icon } from "@radix-ui/react-icons";
import styled, { keyframes } from "styled-components";
import { color } from "../../common/constants";

export interface NotificationProps {
    id: string;
    text: React.ReactNode | string;
    type: NotificationType;
}

export interface NotificationPropsWithOnclose extends NotificationProps {
    /** Called once the exit animation has played; remove the toast from the queue here. */
    onClose?: (id: string) => Promise<void> | void;
    /** Called as soon as the toast starts leaving (timer, ✕, swipe or Escape). */
    onDismiss?: (id: string) => void;
    /** Reports the card's natural height, so `Toast` can lay out the deck. */
    onHeightChange?: (id: string, height: number) => void;
    /** Deck layout from `Toast`: `--toast-y`, `--toast-scale`, `height`, `zIndex`… */
    style?: React.CSSProperties;
    /** The newest toast, in front of the deck. Defaults to true. */
    isFront?: boolean;
    /** The deck is fanned out into a list. */
    isExpanded?: boolean;
}

/** How long the exit animation runs before `onClose` removes the toast. */
export const EXIT_DURATION_MS = 300;

/** Errors and warnings stay longer so there is time to read them. */
export function getDuration(type: NotificationType): number {
    return type === "danger" || type === "warning" ? 5000 : 3000;
}

/** Radix colour scale for each type. */
function mapColor(type: NotificationType): string {
    switch (type) {
        case "primary":
            return color.primary;
        case "danger":
            return "red";
        case "info":
        case "link":
            return "sky";
        case "success":
            return "grass";
        case "warning":
            return "amber";
        case "none":
            return "gray";
    }
}

/** A soft tint of the type's colour, with text and icon from the same scale's readable steps. */
function colorVars(type: NotificationType): Record<string, string> {
    const hue = mapColor(type);

    return {
        "--toast-bg": `var(--${hue}-4)`,
        "--toast-icon": `var(--${hue}-11)`,
        "--toast-text": `var(--${hue}-12)`,
    };
}

const TypeIcon: React.FC<{ type: NotificationType }> = ({ type }) => {
    const svgProps = {
        width: 16,
        height: 16,
        viewBox: "0 0 16 16",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.5,
        strokeLinecap: "round" as const,
        strokeLinejoin: "round" as const,
    };

    switch (type) {
        case "success":
            return (
                <svg {...svgProps}>
                    <circle className="draw" pathLength={1} cx="8" cy="8" r="7" />
                    <path
                        className="draw draw--second"
                        pathLength={1}
                        d="M5 8.25l2.1 2.1L11 6.15"
                    />
                </svg>
            );
        case "danger":
            return (
                // Not a ✕: that would repeat the dismiss button on the other side.
                <svg {...svgProps}>
                    <circle className="draw" pathLength={1} cx="8" cy="8" r="7" />
                    <path className="draw draw--second" pathLength={1} d="M8 4.5v4" />
                    <circle
                        className="dot"
                        cx="8"
                        cy="11.25"
                        r="1"
                        fill="currentColor"
                        stroke="none"
                    />
                </svg>
            );
        case "warning":
            return (
                <svg {...svgProps}>
                    <path
                        className="draw"
                        pathLength={1}
                        d="M8 1.5l6.75 12a.6.6 0 0 1-.5.9H1.75a.6.6 0 0 1-.5-.9z"
                    />
                    <path className="draw draw--second" pathLength={1} d="M8 6v3.5" />
                    <circle
                        className="dot"
                        cx="8"
                        cy="11.9"
                        r="0.9"
                        fill="currentColor"
                        stroke="none"
                    />
                </svg>
            );
        case "primary":
        case "info":
        case "link":
            return (
                <svg {...svgProps}>
                    <circle className="draw" pathLength={1} cx="8" cy="8" r="7" />
                    <circle
                        className="dot"
                        cx="8"
                        cy="4.75"
                        r="1"
                        fill="currentColor"
                        stroke="none"
                    />
                    <path className="draw draw--second" pathLength={1} d="M8 7.5v4" />
                </svg>
            );
        case "none":
            return null;
    }
};

const Notification: React.FC<NotificationPropsWithOnclose> = (props) => {
    const { id, type, onClose, onDismiss, onHeightChange, isFront = true, isExpanded } = props;
    const [isOpen, setIsOpen] = React.useState(true);
    const [card, setCard] = React.useState<HTMLDivElement | null>(null);
    const closeTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
    const duration = getDuration(type);

    React.useEffect(() => () => clearTimeout(closeTimer.current), []);

    // Radix renders the toast into the viewport only once the viewport exists, so measure
    // through a callback ref rather than on first mount.
    React.useLayoutEffect(() => {
        if (!card || !onHeightChange) return;
        // scrollHeight is the natural height even while the deck clips a card behind the front.
        const report = () => onHeightChange(id, card.scrollHeight);
        report();
        if (typeof ResizeObserver === "undefined") return;
        const observer = new ResizeObserver(report);
        observer.observe(card);

        return () => observer.disconnect();
    }, [card, id, onHeightChange]);

    const handleOpenChange = (open: boolean) => {
        if (open || !isOpen) return;
        setIsOpen(false);
        onDismiss?.(id);
        closeTimer.current = setTimeout(() => onClose?.(id), EXIT_DURATION_MS);
    };

    return (
        <ToastRoot
            forceMount
            open={isOpen}
            onOpenChange={handleOpenChange}
            duration={duration}
            type={type === "danger" || type === "warning" ? "foreground" : "background"}
            data-type={type}
            data-front={isFront}
            data-expanded={isExpanded ?? false}
            style={{ ...colorVars(type), ...props.style } as React.CSSProperties}>
            <Card ref={setCard} className="toast-card" size="1" variant="surface">
                <Flex className="toast-content" align="center" gap="3">
                    {type !== "none" && (
                        <span className="toast-badge" aria-hidden>
                            <TypeIcon type={type} />
                        </span>
                    )}
                    <RadixToast.Description asChild>
                        <Text className="toast-text" size="2" weight="medium">
                            {props.text}
                        </Text>
                    </RadixToast.Description>
                    <RadixToast.Close asChild>
                        <IconButton
                            className="toast-close"
                            size="2"
                            variant="ghost"
                            color="gray"
                            radius="full"
                            aria-label="Dismiss notification">
                            <Cross2Icon />
                        </IconButton>
                    </RadixToast.Close>
                </Flex>
            </Card>
        </ToastRoot>
    );
};

const springOut = "cubic-bezier(0.21, 1.02, 0.73, 1)";
const overshoot = "cubic-bezier(0.34, 1.56, 0.64, 1)";
/** Off-screen on the toast's own edge: `--toast-dir` is 1 on the right, -1 on the left. */
const offscreenX = "calc((100% + 24px) * var(--toast-dir, 1))";

const cardIn = keyframes`
    from {
        opacity: 0;
        transform: translateX(${offscreenX}) scale(0.92);
        filter: blur(6px);
    }
`;
const cardOut = keyframes`
    to {
        opacity: 0;
        transform: translateX(${offscreenX}) scale(0.96);
    }
`;
const swipeOut = keyframes`
    from { transform: translateX(var(--radix-toast-swipe-end-x)); }
    to { opacity: 0; transform: translateX(${offscreenX}); }
`;
const fadeIn = keyframes`
    from { opacity: 0; }
`;
const fadeOut = keyframes`
    to { opacity: 0; }
`;
const badgePop = keyframes`
    from { opacity: 0; transform: scale(0.4) rotate(-20deg); }
`;
const draw = keyframes`
    from { stroke-dashoffset: 1; }
`;
const dotPop = keyframes`
    from { transform: scale(0); }
`;
const shake = keyframes`
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-3px) rotate(-6deg); }
    40% { transform: translateX(3px) rotate(6deg); }
    60% { transform: translateX(-2px) rotate(-3deg); }
    80% { transform: translateX(2px) rotate(3deg); }
`;
const pulse = keyframes`
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.18); }
`;
const bounce = keyframes`
    0%, 100% { transform: translateY(0); }
    40% { transform: translateY(-3px); }
    70% { transform: translateY(1px); }
`;

const ToastRoot = styled(RadixToast.Root)`
    position: absolute;
    inset-inline: 0;
    top: var(--toast-anchor-top, 0);
    bottom: var(--toast-anchor-bottom, auto);
    list-style: none;
    outline: none;
    transform: translateY(var(--toast-y, 0)) scale(var(--toast-scale, 1));
    transform-origin: var(--toast-origin, center bottom);
    opacity: var(--toast-opacity, 1);
    transition:
        transform 400ms ${springOut},
        opacity 300ms ease,
        height 300ms ${springOut};

    &:focus-visible .toast-card {
        outline: 2px solid var(--focus-8);
        outline-offset: 2px;
    }

    /* Minimal solid card on Radix Themes' Card: opaque soft tint, no border. */
    .toast-card {
        --card-padding: var(--space-2);
        --card-border-width: 0px;
        --card-background-color: var(--toast-bg);
        color: var(--toast-text);
        width: 100%;
        height: 100%;
        padding-left: var(--space-3);
        border-radius: var(--radius-4);
        /* Not a --shadow-N token: those draw a ring that looks like a border. */
        box-shadow:
            0 1px 2px var(--black-a2),
            0 8px 24px -8px var(--black-a5);
        animation: ${cardIn} 450ms ${springOut} backwards;

        &::before {
            border-radius: inherit;
        }
        &::after {
            border-radius: inherit;
            box-shadow: none;
        }
    }

    &[data-state="closed"] .toast-card {
        animation: ${cardOut} ${EXIT_DURATION_MS}ms ease-in forwards;
    }
    &[data-swipe="move"] .toast-card {
        transform: translateX(var(--radix-toast-swipe-move-x));
    }
    &[data-swipe="cancel"] .toast-card {
        transform: translateX(0);
        transition: transform 200ms ${springOut};
    }
    &[data-swipe="end"] .toast-card {
        animation: ${swipeOut} 200ms ease-out forwards;
    }

    /* Cards tucked behind the front one show only their edge. */
    .toast-content {
        transition: opacity 200ms ease;
    }
    &[data-front="false"][data-expanded="false"] .toast-content {
        opacity: 0;
    }

    .toast-text {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .toast-badge {
        position: relative;
        display: grid;
        place-items: center;
        flex: none;
        width: 20px;
        height: 20px;
        color: var(--toast-icon);
        animation: ${badgePop} 400ms ${overshoot} 80ms backwards;

        svg {
            overflow: visible;
        }
        .draw {
            stroke-dasharray: 1;
            stroke-dashoffset: 0;
            animation: ${draw} 350ms ease-out 220ms backwards;
        }
        .draw--second {
            animation-delay: 360ms;
        }
        .dot {
            transform-box: fill-box;
            transform-origin: center;
            animation: ${dotPop} 300ms ${overshoot} 420ms backwards;
        }
    }
    &[data-type="danger"] .toast-badge {
        animation:
            ${badgePop} 400ms ${overshoot} 80ms backwards,
            ${shake} 450ms ease-in-out 650ms;
    }
    &[data-type="warning"] .toast-badge {
        animation:
            ${badgePop} 400ms ${overshoot} 80ms backwards,
            ${pulse} 500ms ease-in-out 650ms;
    }
    &[data-type="info"] .toast-badge,
    &[data-type="link"] .toast-badge,
    &[data-type="primary"] .toast-badge {
        animation:
            ${badgePop} 400ms ${overshoot} 80ms backwards,
            ${bounce} 500ms ease-out 650ms;
    }

    .toast-close {
        flex: none;
        margin: 0;
        color: var(--toast-icon);
    }

    @media (prefers-reduced-motion: reduce) {
        transition: opacity 200ms ease;

        .toast-card {
            animation-name: ${fadeIn};
        }
        &[data-state="closed"] .toast-card,
        &[data-swipe="end"] .toast-card {
            animation-name: ${fadeOut};
        }
        .toast-badge,
        &[data-type] .toast-badge,
        .toast-badge .draw,
        .toast-badge .dot {
            animation: none;
        }
    }
`;

export type NotificationType =
    "primary" | "info" | "success" | "link" | "warning" | "danger" | "none";

export default Notification;
