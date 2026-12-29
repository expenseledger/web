import React from "react";
import { Flex, RadioCards } from "@radix-ui/themes";
import { cardThemes } from "../AccountCard";

interface AccountColorPickerProps {
    value: string;
    onChange: (color: string) => void;
}

/** Every card color, each with the icon it puts on the card. */
const AccountColorPicker: React.FC<AccountColorPickerProps> = (props) => (
    <RadioCards.Root
        aria-label="Color"
        columns="6"
        gap="2"
        size="1"
        value={props.value}
        onValueChange={props.onChange}>
        {cardThemes.map(({ color, Icon }) => (
            <RadioCards.Item
                key={color}
                value={color}
                aria-label={color[0].toUpperCase() + color.slice(1)}
                style={{ height: "44px", padding: 0 }}>
                <Flex
                    align="center"
                    justify="center"
                    width="100%"
                    height="100%"
                    style={{
                        backgroundColor: `var(--${color}-5)`,
                        color: `var(--${color}-12)`,
                    }}>
                    <Icon size={20} aria-hidden />
                </Flex>
            </RadioCards.Item>
        ))}
    </RadioCards.Root>
);

export default AccountColorPicker;
