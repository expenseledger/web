import { screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Menu from "../../components/menu/Menu";
import { renderWithProviders } from "../bases/testUtils";

describe("Menu", () => {
    it("sits 12px from the bottom, or just above the phone's safe area", () => {
        renderWithProviders(
            <MemoryRouter>
                <Menu accounts={[]} totalBalances={[]} signOutFunc={jest.fn()} version="1.0.0" />
            </MemoryRouter>
        );

        let wrapper = screen.getByRole("button", { name: "Home" }).parentElement!;
        while (getComputedStyle(wrapper).position !== "fixed") {
            wrapper = wrapper.parentElement!;
        }

        const style = getComputedStyle(wrapper);
        expect(style.bottom).toBe("max(12px, env(safe-area-inset-bottom, 0px))");

        // jsdom's getComputedStyle drops a padding that uses env(), so read the CSS rules.
        const wrapperCss = Array.from(document.styleSheets)
            .flatMap((sheet) => Array.from(sheet.cssRules) as CSSStyleRule[])
            .filter((rule) => wrapper.matches(rule.selectorText))
            .map((rule) => rule.cssText)
            .join("\n");
        expect(wrapperCss).not.toContain("padding");
    });
});
