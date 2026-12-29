import {
    mapAccountFromServer,
    mergeAccountOrder,
    orderAccounts,
    replaceAccounts,
    sumBalancesByCurrency,
} from "../../../service/helper/accountHelper";

const cash = { id: "1", name: "Cash", balance: 100, currency: "THB" as const };
const bank = { id: "2", name: "Bank", balance: 5, currency: "EUR" as const };
const wallet = { id: "3", name: "Wallet", balance: 20, currency: "THB" as const };

describe("accountHelper", () => {
    describe("mapAccountFromServer", () => {
        it("flattens the balance money", () => {
            expect(
                mapAccountFromServer({
                    id: "1",
                    name: "Cash",
                    balance: { amount: 100, currency: "THB" },
                })
            ).toEqual(cash);
        });
    });

    describe("orderAccounts", () => {
        it("keeps name order when nothing was arranged", () => {
            expect(orderAccounts([bank, cash, wallet], [])).toEqual([bank, cash, wallet]);
        });

        it("puts arranged accounts first, then the rest by name", () => {
            expect(orderAccounts([wallet, cash, bank], ["3"])).toEqual([wallet, bank, cash]);
        });

        it("ignores ids of accounts that are gone", () => {
            expect(orderAccounts([bank, cash], ["9", "1", "2"])).toEqual([cash, bank]);
        });
    });

    describe("mergeAccountOrder", () => {
        it("saves the new order and keeps ids it doesn't know, in their order", () => {
            expect(mergeAccountOrder(["9", "1", "8", "2"], ["2", "1"])).toEqual([
                "2",
                "1",
                "9",
                "8",
            ]);
        });
    });

    describe("replaceAccounts", () => {
        it("replaces accounts by id and ignores missing ones", () => {
            const updated = { ...bank, balance: 1 };

            expect(replaceAccounts([cash, bank], [updated, null])).toEqual([cash, updated]);
        });
    });

    describe("sumBalancesByCurrency", () => {
        it("sums balances per currency in order of first appearance", () => {
            expect(sumBalancesByCurrency([cash, bank, wallet])).toEqual([
                { currency: "THB", balance: 120 },
                { currency: "EUR", balance: 5 },
            ]);
        });
    });
});
