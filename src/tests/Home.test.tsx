import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createStore } from "jotai";
import { MemoryRouter, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { cardThemeFor, cardThemes } from "../components/AccountCard";
import Home from "../components/Home";
import {
    accountColorsState,
    accountOrderState,
    accountsState,
    categoriesState,
} from "../common/shareState";
import { createAccount } from "../service/accountService";
import { getUserData } from "../service/userService";
import { renderWithProviders } from "./bases/testUtils";
import { initializeUserWithoutAccounts, mockClient, resetMockV3 } from "./mock/mockClient";

jest.mock("../lib/apollo", () => ({
    __esModule: true,
    default: jest.requireActual("./mock/mockClient").mockClient,
}));

jest.mock("../common/utils", () => ({
    ...jest.requireActual("../common/utils"),
    log: jest.fn(),
}));

// Home imports useBackToHome from Layout, which pulls in Firebase.
jest.mock("../lib/firebase", () => ({
    auth: {},
}));

jest.mock("../components/hoc/WithAuthProtection", () => ({
    useSignIn: jest.fn(),
}));

jest.mock("uuid", () => ({
    v4: jest.fn(() => "generated-uuid"),
}));

// Swiper ships ESM only; a plain list is enough here.
jest.mock("swiper/react", () => ({
    Swiper: ({ children, loop = false }: { children: React.ReactNode; loop?: boolean }) => (
        <div data-testid="account-carousel" data-loop={String(loop)}>
            {children}
        </div>
    ),
    SwiperSlide: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock("swiper/modules", () => ({}));

const MoreStub = () => <output>{useLocation().state.accountId}</output>;

async function renderHome(store = createStore()) {
    await createAccount({ name: "Cash", currency: "THB" });
    const { accounts, categories } = await getUserData();
    store.set(accountsState, accounts);
    store.set(categoriesState, categories);
    renderWithProviders(
        <MemoryRouter initialEntries={["/"]}>
            <Routes>
                <Route element={<Outlet context={{ setBackToHomeParam: jest.fn() }} />}>
                    <Route path="/" element={<Home />} />
                    <Route path="/more" element={<MoreStub />} />
                </Route>
            </Routes>
        </MemoryRouter>,
        { store }
    );

    return store;
}

describe("Home", () => {
    beforeEach(async () => {
        jest.restoreAllMocks();
        localStorage.clear();
        await resetMockV3();
        await initializeUserWithoutAccounts();
    });

    it("lists only the categories that fit an expense", async () => {
        await renderHome();

        fireEvent.click(screen.getByRole("combobox"));

        expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
            "Bills",
            "Entertainment",
            "Food",
            "Groceries",
            "Other",
            "Transport",
        ]);
    });

    // Swiper's loop mode moves slides while the user swipes. With two or three
    // accounts it runs out of slides, so quick flicks are lost or land on the
    // wrong card. jsdom can't swipe, so this guards the setting itself.
    it("keeps the account cards in a fixed order, without looping", async () => {
        await renderHome();

        expect(screen.getByTestId("account-carousel")).toHaveAttribute("data-loop", "false");
    });

    it("adds the expense with the category shown", async () => {
        const store = await renderHome();
        const bills = store.get(categoriesState).find((c) => c.name === "Bills");
        const mutate = jest.spyOn(mockClient, "mutate");

        fireEvent.change(screen.getByLabelText("Amount"), { target: { value: "30" } });
        fireEvent.click(screen.getByRole("button", { name: "Add" }));

        await waitFor(() => expect(mutate).toHaveBeenCalled());
        expect(mutate.mock.calls[0][0].variables.categoryId).toBe(bills.id);
    });

    it("opens More with the id of the account on the front card", async () => {
        const store = await renderHome();

        fireEvent.click(screen.getByRole("button", { name: "More" }));

        expect((await screen.findByRole("status")).textContent).toBe(
            store.get(accountsState)[0].id
        );
    });

    describe("arranging accounts", () => {
        const cardNames = () =>
            screen
                .getAllByRole("button", { name: /hold to arrange accounts/ })
                .map((c) => c.getAttribute("aria-label").split(",")[0]);
        const arrangedNames = () =>
            within(screen.getByRole("region", { name: "Arrange accounts" }))
                .getAllByRole("button", { name: /^(?!Done)/ })
                .map((c) => c.getAttribute("aria-label"));

        /** dnd-kit adds its key listener on the next tick. */
        const nextTick = () => act(() => new Promise((r) => setTimeout(r, 0)));

        /** Opens the arrange view and moves Bank one place right, by keyboard. */
        async function moveBankRight() {
            // jsdom has no layout: place the strip's cards 100px apart.
            jest.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
                this: Element
            ) {
                const idx = this.matches("li") ? [...this.parentElement.children].indexOf(this) : 0;
                const left = idx * 100;

                return {
                    x: left,
                    y: 0,
                    left,
                    top: 0,
                    right: left + 90,
                    bottom: 72,
                    width: 90,
                    height: 72,
                } as DOMRect;
            });
            fireEvent.keyDown(
                screen.getByRole("button", { name: /^Bank,.*hold to arrange accounts/ }),
                {
                    key: "Enter",
                }
            );
            const bank = screen.getByRole("button", { name: "Bank" });
            bank.focus();
            fireEvent.keyDown(bank, { code: "Space" });
            await nextTick();
            fireEvent.keyDown(bank, { code: "ArrowRight" });
            await nextTick();
            fireEvent.keyDown(bank, { code: "Space" });
        }

        async function renderWithAccounts(order: string[] = []) {
            await createAccount({ name: "Bank", currency: "THB" });
            await createAccount({ name: "Wallet", currency: "THB" });
            const store = createStore();
            const { accounts } = await getUserData();
            const idOf = (name: string) => accounts.find((a) => a.name === name)?.id;
            store.set(accountOrderState, order.map(idOf));
            await renderHome(store);

            return {
                store,
                idOf: (name: string) => store.get(accountsState).find((a) => a.name === name).id,
            };
        }

        it("shows the cards in the saved order", async () => {
            await renderWithAccounts(["Wallet"]);

            expect(cardNames()).toEqual(["Wallet", "Bank", "Cash"]);
        });

        it("opens the arrange view when a card is held", async () => {
            jest.useFakeTimers();
            try {
                await renderWithAccounts();
                const card = screen.getByRole("button", {
                    name: /^Bank,.*hold to arrange accounts/,
                });

                fireEvent.pointerDown(card);
                act(() => jest.advanceTimersByTime(500));

                expect(arrangedNames()).toEqual(["Bank", "Cash", "Wallet"]);
            } finally {
                jest.useRealTimers();
            }
        });

        it("doesn't open the arrange view on a quick tap", async () => {
            jest.useFakeTimers();
            try {
                await renderWithAccounts();
                const card = screen.getByRole("button", {
                    name: /^Bank,.*hold to arrange accounts/,
                });

                fireEvent.pointerDown(card);
                act(() => jest.advanceTimersByTime(200));
                fireEvent.pointerUp(card);
                act(() => jest.advanceTimersByTime(500));

                expect(screen.queryByRole("region", { name: "Arrange accounts" })).toBeNull();
            } finally {
                jest.useRealTimers();
            }
        });

        it("keeps each account's color in the arrange view", async () => {
            const { idOf } = await renderWithAccounts();
            const expected = ["Bank", "Cash", "Wallet"].map((n) => cardThemeFor(idOf(n)).color);
            const colorOf = (name: string) =>
                screen
                    .getByText(name)
                    .closest("[data-accent-color]")
                    .getAttribute("data-accent-color");
            const colors = () => ["Bank", "Cash", "Wallet"].map(colorOf);

            expect(colors()).toEqual(expected);
            fireEvent.keyDown(
                screen.getByRole("button", { name: /^Bank,.*hold to arrange accounts/ }),
                { key: "Enter" }
            );

            expect(arrangedNames()).toEqual(["Bank", "Cash", "Wallet"]);
            expect(colors()).toEqual(expected);
        });

        it("shows the color saved for an account, also after it moves", async () => {
            const { store, idOf } = await renderWithAccounts();
            const automatic = cardThemeFor(idOf("Bank")).color;
            const saved = cardThemes.find((x) => x.color !== automatic).color;
            const colorOfBank = () =>
                screen
                    .getByText("Bank")
                    .closest("[data-accent-color]")
                    .getAttribute("data-accent-color");
            expect(colorOfBank()).toBe(automatic);

            act(() => store.set(accountColorsState, { [idOf("Bank")]: saved }));
            expect(colorOfBank()).toBe(saved);

            await moveBankRight();
            await waitFor(() => expect(arrangedNames()).toEqual(["Cash", "Bank", "Wallet"]));
            expect(colorOfBank()).toBe(saved);

            fireEvent.click(screen.getByRole("button", { name: "Done" }));
            expect(cardNames()).toEqual(["Cash", "Bank", "Wallet"]);
            expect(colorOfBank()).toBe(saved);
        });

        it("saves the new order and shows it after Done", async () => {
            const { store, idOf } = await renderWithAccounts();

            await moveBankRight();

            await waitFor(() =>
                expect(store.get(accountOrderState)).toEqual([
                    idOf("Cash"),
                    idOf("Bank"),
                    idOf("Wallet"),
                ])
            );
            expect(JSON.parse(localStorage.getItem("accountOrder"))).toEqual(
                store.get(accountOrderState)
            );

            fireEvent.click(screen.getByRole("button", { name: "Done" }));

            expect(cardNames()).toEqual(["Cash", "Bank", "Wallet"]);
        });

        it("doesn't let the strip snap, so a dropped card stays in view", async () => {
            await renderWithAccounts();
            fireEvent.keyDown(
                screen.getByRole("button", { name: /^Bank,.*hold to arrange accounts/ }),
                { key: "Enter" }
            );
            const strip = screen.getByRole("button", { name: "Bank" }).parentElement;
            const css = [...document.styleSheets]
                .flatMap((sheet) => [...sheet.cssRules] as CSSStyleRule[])
                .filter((rule) => rule.selectorText && strip.matches(rule.selectorText))
                .map((rule) => rule.cssText)
                .join("\n");

            // jsdom can't scroll. On a reorder, a snapping strip follows the card
            // it was snapped to and scrolls away from the dropped one.
            expect(css).toContain("overflow-x: auto");
            expect(css).not.toContain("scroll-snap-type");
        });

        it("keeps the front account selected when it moves", async () => {
            const { idOf } = await renderWithAccounts();

            await moveBankRight();
            await waitFor(() => expect(arrangedNames()).toEqual(["Cash", "Bank", "Wallet"]));
            fireEvent.click(screen.getByRole("button", { name: "Done" }));

            expect(screen.getByRole("link", { name: "Transactions" }).getAttribute("href")).toBe(
                `/account/${idOf("Bank")}/transactionList`
            );
        });

        it("keeps the order another user saved on this device", async () => {
            const { store, idOf } = await renderWithAccounts();
            act(() => store.set(accountOrderState, ["other-2", "other-1"]));

            await moveBankRight();

            await waitFor(() =>
                expect(store.get(accountOrderState)).toEqual([
                    idOf("Cash"),
                    idOf("Bank"),
                    idOf("Wallet"),
                    "other-2",
                    "other-1",
                ])
            );
        });

        it("announces moves by account name and position", async () => {
            await renderWithAccounts();
            const said: string[] = [];
            const observer = new MutationObserver(() => {
                const text = document.querySelector("[id^=DndLiveRegion]")?.textContent;
                if (text && text !== said[said.length - 1]) {
                    said.push(text);
                }
            });
            observer.observe(document.body, {
                childList: true,
                subtree: true,
                characterData: true,
            });

            await moveBankRight();
            await nextTick();
            observer.disconnect();

            expect(said[0]).toMatch(/Bank.*position 1 of 3/);
            expect(said).toContain("Moving Bank: position 2 of 3.");
            expect(said[said.length - 1]).toBe("Bank dropped at position 2 of 3.");
        });

        it("names each card with its balance", async () => {
            const { store } = await renderWithAccounts();
            const balances: Record<string, number> = { Bank: 25000, Cash: 120.5, Wallet: 0 };
            act(() =>
                store.set(accountsState, (accounts) =>
                    accounts.map((a) => ({ ...a, balance: balances[a.name] }))
                )
            );

            expect(
                screen
                    .getAllByRole("button", { name: /hold to arrange accounts/ })
                    .map((c) => c.getAttribute("aria-label"))
            ).toEqual([
                "Bank, ฿25,000.00, hold to arrange accounts",
                "Cash, ฿120.50, hold to arrange accounts",
                "Wallet, ฿0.00, hold to arrange accounts",
            ]);
        });

        it("lets Tab reach only the selected card", async () => {
            await renderWithAccounts();

            // Focusing an off-screen card would scroll it into view without selecting it.
            expect(
                screen
                    .getAllByRole("button", { name: /hold to arrange accounts/ })
                    .map((c) => c.tabIndex)
            ).toEqual([0, -1, -1]);
        });
    });
});
