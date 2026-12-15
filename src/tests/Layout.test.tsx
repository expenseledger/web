import { screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Layout from "../components/Layout";
import Toast from "../components/bases/Toast";
import { getUserData } from "../service/userService";
import { renderWithProviders } from "./bases/testUtils";

jest.mock("../lib/firebase", () => ({
    auth: {},
}));

jest.mock("../components/hoc/WithAuthProtection", () => ({
    useSignIn: () => [true, jest.fn(), false],
}));

jest.mock("../service/userService", () => ({
    getUserData: jest.fn(),
}));

jest.mock("../service/helper/retryHelper", () => ({
    __esModule: true,
    default: (fn: () => Promise<unknown>) => fn(),
}));

jest.mock("uuid", () => ({
    v4: jest.fn(() => "generated-uuid"),
}));

jest.mock("../common/utils", () => ({
    ...jest.requireActual("../common/utils"),
    log: jest.fn(),
}));

describe("Layout", () => {
    it("shows an error toast during loading when loading their data fails", async () => {
        (getUserData as jest.Mock).mockRejectedValue(new Error("Failed to fetch"));

        renderWithProviders(
            <>
                <MemoryRouter>
                    <Layout />
                </MemoryRouter>
                <Toast position="top-right" />
            </>
        );

        expect(
            await screen.findByText("Couldn’t load your data. Please try restarting the app.")
        ).toBeInTheDocument();
    });
});
