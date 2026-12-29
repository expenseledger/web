import { readFileSync } from "node:fs";
import AccountCard, {
    cardThemeFor,
    cardThemes,
    formatCardBalance,
} from "../components/AccountCard";
import { render } from "@testing-library/react";

const AA_CONTRAST = 4.5;

/** Hex values of one step of a Radix color scale: `[light, dark]`. */
function radixStep(color: string, step: number): string[] {
    const css = readFileSync(`node_modules/@radix-ui/themes/tokens/colors/${color}.css`, "utf8");
    const hexes = css.matchAll(new RegExp(`--${color}-${step}:\\s*(#[0-9a-f]{6});`, "g"));

    return Array.from(hexes, (match) => match[1]);
}

function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5]
        .map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255)
        .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
    const [darker, lighter] = [luminance(a), luminance(b)].sort((x, y) => x - y);

    return (lighter + 0.05) / (darker + 0.05);
}

describe("<AccountCard>", () => {
    it("renders without crashing", () => {
        const { container } = render(
            <AccountCard accountId="1" balance={12.34} name="test" currency="฿" />
        );

        expect(container).toMatchSnapshot();
    });

    it("every card's text is readable", () => {
        expect(cardThemes).toHaveLength(12);

        for (const { color } of cardThemes) {
            const text = radixStep(color, 12);
            const background = radixStep(color, 5);
            const icon = radixStep(color, 7);

            // The scale is found in both modes, or the checks below prove nothing.
            expect([text, background, icon].map((x) => x.length)).toEqual([2, 2, 2]);

            for (const mode of [0, 1]) {
                expect(contrast(text[mode], background[mode])).toBeGreaterThanOrEqual(AA_CONTRAST);
                expect(contrast(text[mode], icon[mode])).toBeGreaterThanOrEqual(AA_CONTRAST);
            }
        }
    });

    it("every color has its own icon", () => {
        expect(new Set(cardThemes.map((x) => x.color)).size).toBe(12);
        expect(new Set(cardThemes.map((x) => x.Icon)).size).toBe(12);
    });

    it("an account keeps its color", () => {
        const ids = ["8", "9", "10", "3f2b8c1e-5a77-4c0e-9d55-0f6f1f6f2b11"];

        for (const id of ids) {
            expect(cardThemes).toContain(cardThemeFor(id));
            expect(cardThemeFor(id)).toBe(cardThemeFor(id));
        }
        expect(new Set(ids.map((id) => cardThemeFor(id))).size).toBeGreaterThan(1);
    });

    it("uses the color saved for the account, if there is one", () => {
        const automatic = cardThemeFor("8");
        const other = cardThemes.find((x) => x !== automatic);

        expect(cardThemeFor("8", other.color)).toBe(other);
        expect(cardThemeFor("8", undefined)).toBe(automatic);
        // E.g. a color that a later version of the app no longer has.
        expect(cardThemeFor("8", "no-such-color")).toBe(automatic);
    });

    it("negative balance puts the minus before the currency", () => {
        expect(formatCardBalance(-1234, "฿")).toBe("-฿1,234.00");
        expect(formatCardBalance(1234, "฿")).toBe("฿1,234.00");
        expect(formatCardBalance(0, "฿")).toBe("฿0.00");
        expect(formatCardBalance(-0.001, "฿")).toBe("฿0.00");
    });
});
