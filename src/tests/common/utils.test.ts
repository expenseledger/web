import { formatMoney } from "../../common/utils";

describe("formatMoney", () => {
    it("negative amount puts the minus before the currency", () => {
        expect(formatMoney(-1234, "฿")).toBe("-฿1,234.00");
        expect(formatMoney(1234, "฿")).toBe("฿1,234.00");
        expect(formatMoney(0, "฿")).toBe("฿0.00");
        expect(formatMoney(-0.001, "฿")).toBe("฿0.00");
    });
});
