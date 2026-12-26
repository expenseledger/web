import { act, fireEvent, screen } from "@testing-library/react";
import * as RadixToast from "@radix-ui/react-toast";
import Notification, {
    EXIT_DURATION_MS,
    NotificationPropsWithOnclose,
    getDuration,
} from "../../components/bases/Notification";
import { renderWithProviders } from "./testUtils";

// A Radix toast renders only inside a Provider that has a Viewport.
function renderNotification(props: NotificationPropsWithOnclose) {
    return renderWithProviders(
        <RadixToast.Provider>
            <Notification {...props} />
            <RadixToast.Viewport />
        </RadixToast.Provider>
    );
}

describe("Notification", () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("renders notification text", () => {
        renderNotification({ id: "1", text: "Saved successfully", type: "success" });

        expect(screen.getByText("Saved successfully")).toBeInTheDocument();
    });

    it("calls onClose when the dismiss button is clicked", () => {
        const onClose = jest.fn();
        renderNotification({ id: "1", text: "Saved", type: "success", onClose });

        fireEvent.click(screen.getByRole("button", { name: "Dismiss notification" }));

        act(() => {
            jest.advanceTimersByTime(1000);
        });

        expect(onClose).toHaveBeenCalledWith("1");
    });

    it("auto-hides and calls onClose after timeout", () => {
        const onClose = jest.fn();
        renderNotification({ id: "2", text: "Auto hide", type: "info", onClose });

        act(() => {
            jest.advanceTimersByTime(3000);
        });
        act(() => {
            jest.advanceTimersByTime(1000);
        });

        expect(onClose).toHaveBeenCalledWith("2");
    });

    it("gives errors and warnings more time than other toasts", () => {
        expect(getDuration("danger")).toBe(5000);
        expect(getDuration("warning")).toBe(5000);
        expect(getDuration("success")).toBe(3000);
        expect(getDuration("info")).toBe(3000);
    });

    it("keeps an error up for its full duration", () => {
        const onClose = jest.fn();
        renderNotification({ id: "3", text: "Failed", type: "danger", onClose });

        act(() => {
            jest.advanceTimersByTime(3000 + EXIT_DURATION_MS);
        });
        expect(onClose).not.toHaveBeenCalled();

        act(() => {
            jest.advanceTimersByTime(2000 + EXIT_DURATION_MS);
        });
        expect(onClose).toHaveBeenCalledWith("3");
    });

    it("tells the deck it is leaving before the exit animation ends", () => {
        const onClose = jest.fn();
        const onDismiss = jest.fn();
        renderNotification({ id: "4", text: "Bye", type: "success", onClose, onDismiss });

        fireEvent.click(screen.getByRole("button", { name: "Dismiss notification" }));

        expect(onDismiss).toHaveBeenCalledWith("4");
        expect(onClose).not.toHaveBeenCalled();

        act(() => {
            jest.advanceTimersByTime(EXIT_DURATION_MS);
        });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("calls onClose once when dismissed twice", () => {
        const onClose = jest.fn();
        renderNotification({ id: "5", text: "Once", type: "info", onClose });

        const button = screen.getByRole("button", { name: "Dismiss notification" });
        fireEvent.click(button);
        fireEvent.click(button);
        act(() => {
            jest.advanceTimersByTime(5000);
        });

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("pauses its timer while the pointer is over the toasts", () => {
        const onClose = jest.fn();
        const { container } = renderNotification({
            id: "6",
            text: "Hover me",
            type: "info",
            onClose,
        });
        const region = container.querySelector("[role=region]")!;

        fireEvent.pointerMove(region);
        act(() => {
            jest.advanceTimersByTime(10000);
        });
        expect(onClose).not.toHaveBeenCalled();

        fireEvent.pointerLeave(region);
        act(() => {
            jest.advanceTimersByTime(3000 + EXIT_DURATION_MS);
        });
        expect(onClose).toHaveBeenCalledWith("6");
    });

    it("shows an icon for its type and none for 'none'", () => {
        const { container, unmount } = renderNotification({ id: "7", text: "Ok", type: "success" });
        expect(container.querySelector("[data-type=success] .toast-badge svg")).not.toBeNull();
        unmount();

        const plain = renderNotification({ id: "8", text: "Plain", type: "none" });
        expect(plain.container.querySelector(".toast-badge")).toBeNull();
    });
});
