import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import type { NotificationProps } from "../components/bases/Notification";
import type Account from "../service/model/Account";
import type Category from "../service/model/Category";
import type PageSetting from "../service/model/configs/PageSetting";
import { orderAccounts, sumBalancesByCurrency } from "../service/helper/accountHelper";

/** Accounts as the server sends them, sorted by name. */
export const accountsState = atom<Account[]>([]);

/** Account ids in the order the user arranged them on Home, saved on this device. */
export const accountOrderState = atomWithStorage<string[]>("accountOrder", []);

/**
 * Card colors the user chose, by account id, saved on this device. An account that isn't
 * here gets an automatic color; read colors with `useCardTheme`.
 */
export const accountColorsState = atomWithStorage<Record<string, string>>(
    "accountColors",
    {},
    undefined,
    // Every card reads this, and Jotai doesn't tell cards that mount together about a
    // value loaded on the first one's subscription.
    { getOnInit: true }
);

/** Accounts in the user's order; use it wherever accounts are listed. */
export const orderedAccountsState = atom((get) =>
    orderAccounts(get(accountsState), get(accountOrderState))
);

/** Account balances summed per currency; accounts in different currencies can't be added up. */
export const totalBalancesByCurrencyState = atom((get) =>
    sumBalancesByCurrency(get(accountsState))
);

export const categoriesState = atom<Category[]>([]);

export const toastState = atom<NotificationProps[]>([]);

export const isSignInState = atom<boolean>(false);

export const pageSettingState = atomWithStorage<PageSetting>("pageSetting", {
    isDarkTheme: false,
});

export const isHideBalanceOnMenuState = atomWithStorage<boolean>("isHideBalanceOnMenu", false);
