import { act, renderHook } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { toastState } from "../../../common/shareState";
import {
    MAX_TOASTS,
    mapNotificationProps,
    useNotification,
} from "../../../service/helper/notificationHelper";

jest.mock("uuid", () => ({
    v4: jest.fn(() => "generated-uuid"),
}));

function renderUseNotification() {
    const store = createStore();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
        <Provider store={store}>{children}</Provider>
    );
    const { result } = renderHook(() => useNotification(), { wrapper });

    return { store, result };
}

describe("notificationHelper", () => {
    describe("mapNotificationProps", () => {
        it("maps props with a generated id when id is omitted", () => {
            expect(mapNotificationProps("hello", "success")).toEqual({
                text: "hello",
                type: "success",
                id: "generated-uuid",
            });
        });

        it("uses the provided id when given", () => {
            expect(mapNotificationProps("hello", "danger", "custom-id")).toEqual({
                text: "hello",
                type: "danger",
                id: "custom-id",
            });
        });
    });

    describe("useNotification", () => {
        it("adds a notification to toast state", () => {
            const store = createStore();
            const wrapper = ({ children }: { children: React.ReactNode }) => (
                <Provider store={store}>{children}</Provider>
            );

            const { result } = renderHook(() => useNotification(), { wrapper });

            act(() => {
                result.current.addNotification("Test message", "info");
            });

            expect(store.get(toastState)).toEqual([
                {
                    text: "Test message",
                    type: "info",
                    id: "generated-uuid",
                },
            ]);
        });

        it("replaces a queued toast with the same text and type instead of stacking it", () => {
            const { store, result } = renderUseNotification();
            store.set(toastState, [
                { id: "a", text: "Please add amount", type: "danger" },
                { id: "b", text: "Saved", type: "success" },
            ]);

            act(() => {
                result.current.addNotification("Please add amount", "danger");
            });

            expect(store.get(toastState)).toEqual([
                { id: "b", text: "Saved", type: "success" },
                { id: "generated-uuid", text: "Please add amount", type: "danger" },
            ]);
        });

        it("keeps a toast with the same text but a different type", () => {
            const { store, result } = renderUseNotification();
            store.set(toastState, [{ id: "a", text: "Done", type: "info" }]);

            act(() => {
                result.current.addNotification("Done", "success");
            });

            expect(store.get(toastState).map((x) => x.id)).toEqual(["a", "generated-uuid"]);
        });

        it(`keeps at most ${MAX_TOASTS} toasts, dropping the oldest`, () => {
            const { store, result } = renderUseNotification();
            store.set(
                toastState,
                Array.from({ length: MAX_TOASTS }, (_, i) => ({
                    id: `old-${i}`,
                    text: `Old ${i}`,
                    type: "info" as const,
                }))
            );

            act(() => {
                result.current.addNotification("Newest", "success");
            });

            const ids = store.get(toastState).map((x) => x.id);
            expect(ids).toHaveLength(MAX_TOASTS);
            expect(ids).not.toContain("old-0");
            expect(ids[ids.length - 1]).toBe("generated-uuid");
        });
    });
});
