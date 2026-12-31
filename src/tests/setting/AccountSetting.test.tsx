import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { createStore } from "jotai";
import AccountSetting from "../../components/setting/AccountSetting";
import Toast from "../../components/bases/Toast";
import { accountColorsState, accountsState } from "../../common/shareState";
import { cardThemeFor, cardThemes } from "../../components/AccountCard";
import { createAccount, getAllAccount } from "../../service/accountService";
import { renderWithProviders } from "../bases/testUtils";
import { mockClient, resetMockV3 } from "../mock/mockClient";

jest.mock("../../lib/apollo", () => ({
    __esModule: true,
    default: jest.requireActual("../mock/mockClient").mockClient,
}));

jest.mock("../../common/utils", () => ({
    ...jest.requireActual("../../common/utils"),
    log: jest.fn(),
}));

jest.mock("uuid", () => ({
    v4: jest.fn(() => "generated-uuid"),
}));

async function renderWithAccounts(...names: string[]) {
    for (const name of names) {
        await createAccount({ name, currency: "THB" });
    }
    const store = createStore();
    store.set(accountsState, (await getAllAccount()).accounts);
    renderWithProviders(
        <>
            <AccountSetting />
            <Toast position="top-right" />
        </>,
        { store }
    );

    return store;
}

describe("AccountSetting", () => {
    beforeEach(async () => {
        jest.restoreAllMocks();
        localStorage.clear();
        await resetMockV3();
    });

    it("renames an account and sets its balance", async () => {
        const store = await renderWithAccounts("Cash");

        fireEvent.click(screen.getByLabelText("Edit Cash"));
        fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Wallet" } });
        fireEvent.change(screen.getByLabelText("Balance"), { target: { value: "12.5" } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        await waitFor(() => expect(screen.getByText("Wallet")).toBeInTheDocument());
        expect(store.get(accountsState)).toEqual([
            { id: expect.any(String), name: "Wallet", balance: 12.5, currency: "THB" },
        ]);
    });

    it("keeps the account when the new name is taken", async () => {
        const store = await renderWithAccounts("Bank", "Cash");

        fireEvent.click(screen.getByLabelText("Edit Cash"));
        fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Bank" } });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        await waitFor(() =>
            expect(
                screen.getByText("Edit account failed: the name is already taken")
            ).toBeInTheDocument()
        );
        expect(store.get(accountsState).map((a) => a.name)).toEqual(["Bank", "Cash"]);
    });

    it("shows the saved values again after a cancelled edit", async () => {
        await renderWithAccounts("Cash");

        fireEvent.click(screen.getByLabelText("Edit Cash"));
        fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Oops" } });
        fireEvent.change(screen.getByLabelText("Balance"), { target: { value: "99" } });
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        await waitFor(() => expect(screen.queryByLabelText("Name")).toBeNull());
        fireEvent.click(screen.getByLabelText("Edit Cash"));

        expect(screen.getByLabelText("Name")).toHaveValue("Cash");
        expect(screen.getByLabelText("Balance")).toHaveValue(0);
    });

    describe("reopening the edit dialog", () => {
        const openCash = () => fireEvent.click(screen.getByLabelText("Edit Cash"));
        const type = (label: string, value: string) =>
            fireEvent.change(screen.getByLabelText(label), { target: { value } });
        const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));
        const waitForClose = () =>
            waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
        const radio = (color: string) =>
            screen.getByRole("radio", { name: new RegExp(`^${color}$`, "i") });
        const cashId = (store: ReturnType<typeof createStore>) =>
            store.get(accountsState).find((a) => a.name === "Cash").id;
        /** Two colors that aren't Cash's automatic one. */
        const otherColors = (store: ReturnType<typeof createStore>) =>
            cardThemes
                .map((x) => x.color)
                .filter((color) => color !== cardThemeFor(cashId(store)).color);

        it("keeps what was typed when the API refused the save", async () => {
            const store = await renderWithAccounts("Bank", "Cash");
            const [color] = otherColors(store);

            openCash();
            type("Name", "Bank");
            type("Balance", "99");
            fireEvent.click(radio(color));
            save();
            await waitForClose();
            openCash();

            expect(screen.getByLabelText("Name")).toHaveValue("Bank");
            expect(screen.getByLabelText("Balance")).toHaveValue(99);
            expect(radio(color)).toBeChecked();
        });

        it("keeps what was typed when the balance was invalid", async () => {
            const store = await renderWithAccounts("Cash");
            const [color] = otherColors(store);

            openCash();
            type("Name", "Wallet");
            type("Balance", "");
            fireEvent.click(radio(color));
            save();
            await waitForClose();
            openCash();

            expect(screen.getByLabelText("Name")).toHaveValue("Wallet");
            expect(screen.getByLabelText("Balance")).toHaveValue(null);
            expect(radio(color)).toBeChecked();
        });

        it.each([
            ["Cancel", () => fireEvent.click(screen.getByRole("button", { name: "Cancel" }))],
            ["Escape", () => fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })],
            [
                "a tap outside",
                async () => {
                    // Radix listens for taps outside from the next tick on.
                    await act(() => new Promise((resolve) => setTimeout(resolve)));
                    fireEvent.pointerDown(document.body);
                    fireEvent.click(document.body);
                },
            ],
        ])("drops the refused name, balance and color after %s", async (_, dismiss) => {
            const store = await renderWithAccounts("Bank", "Cash");

            openCash();
            type("Name", "Bank");
            type("Balance", "99");
            fireEvent.click(radio(otherColors(store)[0]));
            save();
            await waitForClose();
            openCash();
            await dismiss();
            await waitForClose();
            openCash();

            expect(screen.getByLabelText("Name")).toHaveValue("Cash");
            expect(screen.getByLabelText("Balance")).toHaveValue(0);
            expect(radio(cardThemeFor(cashId(store)).color)).toBeChecked();
        });

        it("shows the saved values after a save, not the text as typed", async () => {
            const store = await renderWithAccounts("Cash");
            const [color] = otherColors(store);

            openCash();
            // The API trims the name, so the account doesn't change.
            type("Name", " Cash ");
            fireEvent.click(radio(color));
            save();
            await waitForClose();
            openCash();

            expect(screen.getByLabelText("Name")).toHaveValue("Cash");
            expect(radio(color)).toBeChecked();
        });

        it("shows a color changed elsewhere after a refused save that didn't touch it", async () => {
            const store = await renderWithAccounts("Bank", "Cash");
            const [color] = otherColors(store);

            openCash();
            type("Name", "Bank");
            save();
            await waitForClose();
            act(() => store.set(accountColorsState, { [cashId(store)]: color }));
            openCash();

            expect(screen.getByLabelText("Name")).toHaveValue("Bank");
            expect(radio(color)).toBeChecked();
        });

        it("doesn't overwrite a color changed elsewhere while the dialog is open", async () => {
            const store = await renderWithAccounts("Cash");
            const id = cashId(store);
            const [color] = otherColors(store);

            openCash();
            act(() => store.set(accountColorsState, { [id]: color }));
            type("Balance", "5");
            save();

            await waitFor(() => expect(store.get(accountsState)[0].balance).toBe(5));
            expect(store.get(accountColorsState)).toEqual({ [id]: color });
        });
    });

    describe("choosing a color", () => {
        type Store = Awaited<ReturnType<typeof renderWithAccounts>>;

        const idOf = (store: Store, name: string) =>
            store.get(accountsState).find((a) => a.name === name).id;
        const automaticColor = (store: Store, name: string) =>
            cardThemeFor(idOf(store, name)).color;
        /** A color the account doesn't have yet. */
        const anotherColor = (store: Store, name: string) =>
            cardThemes.find((x) => x.color !== automaticColor(store, name)).color;
        const option = (color: string) =>
            screen.getByRole("radio", { name: new RegExp(`^${color}$`, "i") });
        const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));
        const dotOf = (name: string) =>
            screen
                .getByText(name)
                .parentElement.querySelector("[data-accent-color][aria-hidden]")
                .getAttribute("data-accent-color");

        it("offers every card color, with the account's own one selected", async () => {
            const store = await renderWithAccounts("Cash");

            fireEvent.click(screen.getByLabelText("Edit Cash"));

            expect(screen.getAllByRole("radio")).toHaveLength(cardThemes.length);
            expect(option(automaticColor(store, "Cash"))).toBeChecked();
        });

        it("saves the color without calling the API, and shows it in the list", async () => {
            const store = await renderWithAccounts("Cash");
            const color = anotherColor(store, "Cash");
            const mutate = jest.spyOn(mockClient, "mutate");
            expect(dotOf("Cash")).toBe(automaticColor(store, "Cash"));

            fireEvent.click(screen.getByLabelText("Edit Cash"));
            fireEvent.click(option(color));
            save();

            await waitFor(() => expect(screen.getByText("Account updated")).toBeInTheDocument());
            expect(store.get(accountColorsState)).toEqual({ [idOf(store, "Cash")]: color });
            expect(JSON.parse(localStorage.getItem("accountColors"))).toEqual(
                store.get(accountColorsState)
            );
            expect(dotOf("Cash")).toBe(color);
            expect(mutate).not.toHaveBeenCalled();
        });

        it("saves the color together with a new name", async () => {
            const store = await renderWithAccounts("Cash");
            const color = anotherColor(store, "Cash");

            fireEvent.click(screen.getByLabelText("Edit Cash"));
            fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Wallet" } });
            fireEvent.click(option(color));
            save();

            await waitFor(() => expect(screen.getByText("Wallet")).toBeInTheDocument());
            expect(store.get(accountColorsState)).toEqual({ [idOf(store, "Wallet")]: color });
        });

        it("keeps the color when the API refuses the edit", async () => {
            const store = await renderWithAccounts("Bank", "Cash");

            fireEvent.click(screen.getByLabelText("Edit Cash"));
            fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Bank" } });
            fireEvent.click(option(anotherColor(store, "Cash")));
            save();

            await waitFor(() =>
                expect(screen.getByText(/the name is already taken/)).toBeInTheDocument()
            );
            expect(store.get(accountColorsState)).toEqual({});
        });

        it("doesn't store the automatic color when it wasn't changed", async () => {
            const store = await renderWithAccounts("Cash");

            fireEvent.click(screen.getByLabelText("Edit Cash"));
            fireEvent.change(screen.getByLabelText("Balance"), { target: { value: "5" } });
            save();

            await waitFor(() => expect(store.get(accountsState)[0].balance).toBe(5));
            expect(store.get(accountColorsState)).toEqual({});
        });

        it("keeps colors saved for other accounts", async () => {
            const store = await renderWithAccounts("Cash");
            const color = anotherColor(store, "Cash");
            act(() => store.set(accountColorsState, { "another-user": "lime" }));

            fireEvent.click(screen.getByLabelText("Edit Cash"));
            fireEvent.click(option(color));
            save();

            await waitFor(() =>
                expect(store.get(accountColorsState)).toEqual({
                    "another-user": "lime",
                    [idOf(store, "Cash")]: color,
                })
            );
        });
    });
});
