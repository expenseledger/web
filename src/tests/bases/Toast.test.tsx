import { act, fireEvent, screen } from "@testing-library/react";
import { createStore } from "jotai";
import { toastState } from "../../common/shareState";
import Toast from "../../components/bases/Toast";
import { EXIT_DURATION_MS } from "../../components/bases/Notification";
import { renderWithProviders } from "./testUtils";

function storeWith(...texts: string[]) {
    const store = createStore();
    store.set(
        toastState,
        texts.map((text, i) => ({ id: String(i + 1), text, type: "info" as const }))
    );

    return store;
}

function toastItem(text: string) {
    return screen.getByText(text).closest("li") as HTMLElement;
}

describe("Toast", () => {
    it("renders notifications from toast state", () => {
        const store = createStore();
        store.set(toastState, [
            { id: "1", text: "Hello", type: "success" },
            { id: "2", text: "World", type: "info" },
        ]);

        renderWithProviders(<Toast position="top-right" />, { store });

        expect(screen.getByText("Hello")).toBeInTheDocument();
        expect(screen.getByText("World")).toBeInTheDocument();
    });

    it("applies position styles to container", () => {
        const { container } = renderWithProviders(<Toast position="bottom-left" />);

        const toastContainer = container.firstElementChild as HTMLElement;
        expect(toastContainer).toBeInstanceOf(HTMLElement);

        const injectedStyles = Array.from(document.head.querySelectorAll("style"))
            .map((style) => style.textContent)
            .join("");

        expect(injectedStyles).toContain("bottom");
        expect(injectedStyles).toContain("left");
    });

    it("renders the toasts in a labelled landmark", () => {
        renderWithProviders(<Toast position="top-right" />, { store: storeWith("Hello") });

        expect(screen.getByRole("region", { name: /Notifications/ })).toBeInTheDocument();
    });

    it("doesn't reorder the toast queue for bottom positions", () => {
        const store = storeWith("Old", "New");

        renderWithProviders(<Toast position="bottom-right" />, { store });

        expect(store.get(toastState).map((x) => x.text)).toEqual(["Old", "New"]);
    });

    it("puts the newest toast in front and tucks older ones behind it", () => {
        renderWithProviders(<Toast position="top-right" />, {
            store: storeWith("Oldest", "Middle", "Newest"),
        });

        expect(toastItem("Newest")).toHaveAttribute("data-front", "true");
        expect(toastItem("Middle")).toHaveAttribute("data-front", "false");
        expect(toastItem("Newest").style.getPropertyValue("--toast-y")).toBe("0px");
        expect(toastItem("Middle").style.getPropertyValue("--toast-y")).toBe("10px");
        expect(toastItem("Oldest").style.getPropertyValue("--toast-y")).toBe("20px");
        expect(toastItem("Middle").style.getPropertyValue("--toast-scale")).toBe("0.95");
    });

    it("stacks the deck upward for bottom positions", () => {
        renderWithProviders(<Toast position="bottom-left" />, { store: storeWith("Old", "New") });

        expect(toastItem("Old").style.getPropertyValue("--toast-y")).toBe("-10px");
    });

    it("fans the deck out while a toast has focus", () => {
        renderWithProviders(<Toast position="top-right" />, { store: storeWith("Old", "New") });

        expect(toastItem("Old")).toHaveAttribute("data-expanded", "false");

        // A tap on a toast focuses it (Radix gives each toast tabIndex 0).
        act(() => toastItem("New").focus());

        expect(toastItem("Old")).toHaveAttribute("data-expanded", "true");
        expect(toastItem("Old").style.getPropertyValue("--toast-scale")).toBe("1");

        act(() => toastItem("New").blur());

        expect(toastItem("Old")).toHaveAttribute("data-expanded", "false");
    });

    it("removes a dismissed toast from the queue after its exit animation", () => {
        jest.useFakeTimers();
        try {
            const store = storeWith("Keep", "Close me");
            renderWithProviders(<Toast position="top-right" />, { store });

            const closeButtons = screen.getAllByRole("button", { name: "Dismiss notification" });
            const button = closeButtons.find((b) => toastItem("Close me").contains(b))!;
            fireEvent.click(button);

            // The remaining toast moves to the front while the other one leaves.
            expect(toastItem("Keep")).toHaveAttribute("data-front", "true");

            act(() => {
                jest.advanceTimersByTime(EXIT_DURATION_MS);
            });

            expect(store.get(toastState).map((x) => x.text)).toEqual(["Keep"]);
        } finally {
            jest.useRealTimers();
        }
    });
});
