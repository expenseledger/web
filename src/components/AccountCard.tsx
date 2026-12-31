import React from "react";
import { animated, config, useSpring } from "react-spring";
import {
    BanknoteIcon,
    CalculatorIcon,
    ChartLineIcon,
    CoinsIcon,
    GemIcon,
    HandCoinsIcon,
    LandmarkIcon,
    LucideIcon,
    PercentIcon,
    PiggyBankIcon,
    ReceiptTextIcon,
    VaultIcon,
    WalletIcon,
} from "lucide-react";
import { Box, Flex, Text } from "@radix-ui/themes";
import { useAtomValue } from "jotai";
import { accountColorsState } from "../common/shareState";
import { formatNumber } from "../common/utils";

interface AccountCardProps {
    accountId: string;
    name: string;
    balance: number;
    currency: string;
}

interface CardTheme {
    color: React.ComponentProps<typeof Text>["color"];
    Icon: LucideIcon;
}

const ICON_SIZE = 120;

/**
 * Radix color scales, ordered so that neighbours differ in hue. The icon comes with the
 * color, not the account's type, so none may name one type or currency (a credit card, `$`).
 */
export const cardThemes: CardTheme[] = [
    { color: "pink", Icon: PiggyBankIcon },
    { color: "mint", Icon: LandmarkIcon },
    { color: "violet", Icon: GemIcon },
    { color: "amber", Icon: CoinsIcon },
    { color: "sky", Icon: BanknoteIcon },
    { color: "tomato", Icon: CalculatorIcon },
    { color: "lime", Icon: WalletIcon },
    { color: "plum", Icon: HandCoinsIcon },
    { color: "grass", Icon: VaultIcon },
    { color: "indigo", Icon: ReceiptTextIcon },
    { color: "orange", Icon: ChartLineIcon },
    { color: "bronze", Icon: PercentIcon },
];

/**
 * The theme with the saved color. Without one, picks by account id, so an account keeps
 * its color when the list changes.
 */
export function cardThemeFor(accountId: string, savedColor?: string): CardTheme {
    const saved = cardThemes.find((theme) => theme.color === savedColor);

    if (saved) {
        return saved;
    }

    const hash = Array.from(accountId).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0);

    return cardThemes[hash % cardThemes.length];
}

/** The account's theme, with the color the user chose in account settings. */
export function useCardTheme(accountId: string): CardTheme {
    return cardThemeFor(accountId, useAtomValue(accountColorsState)[accountId]);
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
    const { color, Icon } = useCardTheme(props.accountId);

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
                <Icon size={ICON_SIZE} strokeWidth={1.75} aria-hidden />
            </Flex>
            {/* Positioned, so the text is painted over the icon. The width limit wraps a long
                name without spaces, which would otherwise be cut off on the left. */}
            <Box position="relative" maxWidth="100%">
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
