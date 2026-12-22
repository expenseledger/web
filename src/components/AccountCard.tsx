import React from "react";
import { animated, config, useSpring } from "react-spring";
import {
    BackpackIcon,
    CookieIcon,
    GlobeIcon,
    HeartFilledIcon,
    LayersIcon,
    LightningBoltIcon,
    MagicWandIcon,
    MoonIcon,
    PaperPlaneIcon,
    RocketIcon,
    StarFilledIcon,
    SunIcon,
} from "@radix-ui/react-icons";
import { Box, Flex, Text } from "@radix-ui/themes";
import { formatNumber } from "../common/utils";

interface AccountCardProps {
    accountId: string;
    name: string;
    balance: number;
    currency: string;
}

interface CardTheme {
    color: React.ComponentProps<typeof Text>["color"];
    Icon: typeof SunIcon;
}

const ICON_SIZE = 120;

/** Radix color scales, ordered so that neighbours differ in hue. */
export const cardThemes: CardTheme[] = [
    { color: "pink", Icon: HeartFilledIcon },
    { color: "mint", Icon: LayersIcon },
    { color: "violet", Icon: StarFilledIcon },
    { color: "amber", Icon: SunIcon },
    { color: "sky", Icon: PaperPlaneIcon },
    { color: "tomato", Icon: RocketIcon },
    { color: "lime", Icon: GlobeIcon },
    { color: "plum", Icon: MagicWandIcon },
    { color: "grass", Icon: BackpackIcon },
    { color: "indigo", Icon: MoonIcon },
    { color: "orange", Icon: LightningBoltIcon },
    { color: "bronze", Icon: CookieIcon },
];

/** Picks by account id, so an account keeps its color when the list changes. */
export function cardThemeFor(accountId: string): CardTheme {
    const hash = Array.from(accountId).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0);

    return cardThemes[hash % cardThemes.length];
}

export function formatCardBalance(value: number, symbol: string): string {
    const amount = formatNumber(Math.abs(value));
    const sign = value < 0 && amount !== formatNumber(0) ? "-" : "";

    return `${sign}${symbol}${amount}`;
}

const AccountCardComponent: React.FC<AccountCardProps> = (props) => {
    const { number } = useSpring({
        reset: false,
        from: { number: 0 },
        number: props.balance,
        delay: 200,
        config: config.default,
    });
    const { color, Icon } = cardThemeFor(props.accountId);

    return (
        <Flex
            direction="column"
            align="end"
            justify="center"
            height="100%"
            p="5"
            position="relative"
            overflow="hidden"
            style={{
                backgroundColor: `var(--${color}-5)`,
                borderRadius: "max(var(--radius-3), var(--radius-full))",
                textAlign: "right",
            }}>
            <Flex
                position="absolute"
                top="50%"
                left="-8px"
                style={{
                    color: `var(--${color}-7)`,
                    transform: "translateY(-50%) rotate(-12deg)",
                }}>
                <Icon width={ICON_SIZE} height={ICON_SIZE} aria-hidden />
            </Flex>
            {/* Positioned, so the text is painted over the icon. */}
            <Box position="relative">
                <Text as="div" weight="bold" size="8" color={color} highContrast>
                    {props.name}
                </Text>
                <Text as="div" size="4" color={color} highContrast>
                    <animated.span>
                        {number.to((x) => formatCardBalance(x, props.currency))}
                    </animated.span>
                </Text>
            </Box>
        </Flex>
    );
};

const AccountCard = React.memo(AccountCardComponent);

export default AccountCard;
