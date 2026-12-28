import { Currency } from "../constants";
import Account from "../model/Account";

export function mapAccountFromServer(account: any): Account {
    return {
        id: account.id,
        name: account.name,
        balance: account.balance.amount,
        currency: account.balance.currency,
    };
}

/**
 * Accounts in the order the user arranged (`ids`), then any not arranged yet
 * by name. Ids of accounts that no longer exist are ignored.
 */
export function orderAccounts(accounts: Account[], ids: string[]): Account[] {
    const rank = new Map(ids.map((id, idx) => [id, idx]));

    return [...accounts].sort((a, b) => {
        const [x, y] = [rank.get(a.id) ?? Infinity, rank.get(b.id) ?? Infinity];

        return x === y ? a.name.localeCompare(b.name) : x - y;
    });
}

/**
 * The order to save after the user arranged `ids`. Ids it doesn't know are
 * kept at the end: they can belong to another user of this device.
 */
export function mergeAccountOrder(saved: string[], ids: string[]): string[] {
    return [...ids, ...saved.filter((id) => !ids.includes(id))];
}

export function replaceAccounts(accounts: Account[], updated: Account[]): Account[] {
    const byId = new Map(updated.filter((a) => a).map((a) => [a.id, a]));

    return accounts.map((a) => byId.get(a.id) ?? a);
}

export function sumBalancesByCurrency(
    accounts: Account[]
): { currency: Currency; balance: number }[] {
    const totals = new Map<Currency, number>();
    accounts.forEach((a) => totals.set(a.currency, (totals.get(a.currency) ?? 0) + a.balance));

    return [...totals.entries()].map(([currency, balance]) => ({ currency, balance }));
}
