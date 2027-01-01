import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import Dropdown from "../../components/bases/Dropdown";
import { renderWithProviders } from "./testUtils";

const Parent = () => {
    const [value, setValue] = useState("Cash");
    const [, rerender] = useState(0);

    return (
        <>
            <Dropdown
                options={["Cash", "Bank"]}
                defaultValue={value}
                updateSelectedValue={jest.fn()}
            />
            <button onClick={() => setValue("Bank")}>Default to Bank</button>
            <button onClick={() => rerender((x) => x + 1)}>Rerender</button>
        </>
    );
};

describe("Dropdown", () => {
    it("renders with default selected option", () => {
        renderWithProviders(
            <Dropdown options={["Cash", "Bank"]} updateSelectedValue={jest.fn()} />
        );

        expect(screen.getByRole("combobox")).toBeInTheDocument();
        expect(screen.getByText("Cash")).toBeInTheDocument();
    });

    it("uses provided default value", () => {
        renderWithProviders(
            <Dropdown
                options={["Cash", "Bank"]}
                defaultValue="Bank"
                updateSelectedValue={jest.fn()}
            />
        );

        expect(screen.getByText("Bank")).toBeInTheDocument();
    });

    it("follows the default value when the parent changes it", () => {
        renderWithProviders(<Parent />);

        fireEvent.click(screen.getByRole("button", { name: "Default to Bank" }));

        expect(screen.getByRole("combobox")).toHaveTextContent("Bank");
    });

    it("keeps the picked option when the parent rerenders with the same default", () => {
        renderWithProviders(<Parent />);

        fireEvent.click(screen.getByRole("combobox"));
        fireEvent.click(screen.getByRole("option", { name: "Bank" }));
        fireEvent.click(screen.getByRole("button", { name: "Rerender" }));

        expect(screen.getByRole("combobox")).toHaveTextContent("Bank");
    });
});
