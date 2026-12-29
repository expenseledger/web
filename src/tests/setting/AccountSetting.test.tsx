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
