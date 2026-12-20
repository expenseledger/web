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

function colorVars(type: NotificationType): Record<string, string> {
    const hue = mapColor(type);

    return {
        "--toast-a8": `var(--${hue}-a8)`,
        "--toast-9": `var(--${hue}-9)`,
        // Readable on step 9: white for most scales, dark for light ones like amber and sky.
        "--toast-contrast": `var(--${hue}-contrast)`,
    };
}

const TypeIcon: React.FC<{ type: NotificationType }> = ({ type }) => {
    const svgProps = {
        width: 16,
        height: 16,
        viewBox: "0 0 16 16",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round" as const,
        strokeLinejoin: "round" as const,
    };

    switch (type) {
        case "success":
            return (
                <svg {...svgProps}>
                    <path className="draw" pathLength={1} d="M4 8.5l2.75 2.75L12 5.25" />
                </svg>
            );
        case "danger":
            return (
                <svg {...svgProps}>
                    <path className="draw" pathLength={1} d="M5 5l6 6" />
                    <path className="draw draw--second" pathLength={1} d="M11 5l-6 6" />
                </svg>
            );
        case "warning":
            return (
                <svg {...svgProps}>
                    <path className="draw" pathLength={1} d="M8 3.75v5" />
                    <circle
                        className="dot"
                        cx="8"
                        cy="12"
                        r="1.1"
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
                    <circle
                        className="dot"
                        cx="8"
                        cy="4.25"
                        r="1.1"
                        fill="currentColor"
                        stroke="none"
                    />
                    <path className="draw" pathLength={1} d="M8 7.25v5" />
                </svg>
            );
        case "none":
            return null;
    }
};

const Notification: React.FC<NotificationPropsWithOnclose> = (props) => {
    const { id, type, onClose, onDismiss, onHeightChange, isFront = true, isExpanded } = props;
    const [isOpen, setIsOpen] = React.useState(true);
    const [isPaused, setIsPaused] = React.useState(false);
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
            onPause={() => setIsPaused(true)}
            onResume={() => setIsPaused(false)}
            data-type={type}
            data-front={isFront}
            data-expanded={isExpanded ?? false}
            style={
                {
                    ...colorVars(type),
                    "--toast-duration": `${duration}ms`,
                    "--toast-play": isPaused ? "paused" : "running",
                    ...props.style,
                } as React.CSSProperties
            }>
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
                    <span className="toast-close">
                        <svg className="toast-ring" viewBox="0 0 36 36" aria-hidden>
                            <circle className="toast-ring-track" cx="18" cy="18" r="16.5" />
                            <circle
                                className="toast-ring-progress"
                                cx="18"
                                cy="18"
                                r="16.5"
                                pathLength={1}
                            />
                        </svg>
                        <RadixToast.Close asChild>
                            <IconButton
                                size="2"
                                variant="ghost"
                                color="gray"
                                radius="full"
                                aria-label="Dismiss notification">
                                <Cross2Icon />
                            </IconButton>
                        </RadixToast.Close>
                    </span>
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
const ripple = keyframes`
    from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--toast-contrast) 60%, transparent); }
    to { box-shadow: 0 0 0 10px transparent; }
`;
const countdown = keyframes`
    to { stroke-dashoffset: 1; }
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

    /* Solid card on Radix Themes' Card: filled with the type's step-9 colour, like Radix's
       "solid" variant, with text in that scale's contrast colour. */
    .toast-card {
        --card-padding: var(--space-2);
        --card-background-color: var(--toast-9);
        color: var(--toast-contrast);
        width: 100%;
        height: 100%;
        padding-left: var(--space-3);
        border-radius: var(--radius-5);
        box-shadow:
            var(--shadow-4),
            0 12px 28px -12px var(--toast-a8);
        animation: ${cardIn} 450ms ${springOut} backwards;

        /* A soft top highlight and a hairline edge give the flat fill some depth. */
        &::before {
            border-radius: inherit;
            background-image: linear-gradient(180deg, rgb(255 255 255 / 0.14), transparent 60%);
        }
        &::after {
            border-radius: inherit;
            box-shadow:
                inset 0 0 0 1px rgb(0 0 0 / 0.08),
                inset 0 1px 0 rgb(255 255 255 / 0.18);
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
        width: 28px;
        height: 28px;
        border-radius: 999px;
        color: var(--toast-9);
        background: var(--toast-contrast);
        box-shadow: 0 1px 2px rgb(0 0 0 / 0.15);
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
    &[data-type="success"] .toast-badge {
        animation:
            ${badgePop} 400ms ${overshoot} 80ms backwards,
            ${ripple} 700ms ease-out 450ms;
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

    /* Dismiss button inside a ring that drains as the toast's time runs out. */
    .toast-close {
        position: relative;
        display: grid;
        place-items: center;
        flex: none;
        width: 36px;
        height: 36px;

        .rt-IconButton {
            margin: 0;
            color: var(--toast-contrast);

            &:hover {
                background-color: color-mix(in srgb, var(--toast-contrast) 18%, transparent);
            }
        }
    }
    .toast-ring {
        position: absolute;
        inset: 0;
        transform: rotate(-90deg);
        pointer-events: none;
        fill: none;
        stroke-width: 2;
    }
    .toast-ring-track {
        stroke: color-mix(in srgb, var(--toast-contrast) 25%, transparent);
    }
    .toast-ring-progress {
        stroke: var(--toast-contrast);
        stroke-linecap: round;
        stroke-dasharray: 1;
        stroke-dashoffset: 0;
        animation: ${countdown} var(--toast-duration) linear forwards;
        animation-play-state: var(--toast-play, running);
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
