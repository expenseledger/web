import React from "react";
import { Outlet, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import styled from "styled-components";
import pj from "../../package.json";
import {
    accountsState,
    categoriesState,
    orderedAccountsState,
    totalBalancesByCurrencyState,
} from "../common/shareState";
import { log } from "../common/utils";
import { auth } from "../lib/firebase";
import { getUserData } from "../service/userService";
import Loading from "./bases/Loading";
import { useSignIn } from "./hoc/WithAuthProtection";
import Menu from "./menu/Menu";
import { Box, Container, Heading } from "@radix-ui/themes";
import { color } from "../common/constants";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { AnimatePresence } from "motion/react";
import withRetry from "../service/helper/retryHelper";
import { useNotification } from "../service/helper/notificationHelper";

const Header = styled.div`
    padding-top: 12px;
    top: 0px;
    z-index: 10;
`;
const Title = styled.div`
    text-align: center;
    cursor: pointer;
`;

export interface BackToHomeParam {
    accountId: string;
}

export type ContextType = {
    setBackToHomeParam: React.Dispatch<React.SetStateAction<BackToHomeParam>>;
};

export function useBackToHome() {
    return useOutletContext<ContextType>();
}

const Layout: React.FC = () => {
    const setAccounts = useSetAtom(accountsState);
    const orderedAccounts = useAtomValue(orderedAccountsState);
    const [, setCategories] = useAtom(categoriesState);
    const totalBalances = useAtomValue(totalBalancesByCurrencyState);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isSignIn, redirectToSignIn, isSignInLoading] = useSignIn();
    const navigate = useNavigate();
    const location = useLocation();
    const [backToHomeParam, setBackToHomeParam] = React.useState<BackToHomeParam>(null);
    const { addNotification } = useNotification();

    React.useEffect(() => {
        if (!isSignInLoading && !isSignIn) {
            redirectToSignIn();
            return;
        }

        if (isSignInLoading || !isSignIn) {
            return;
        }

        withRetry(getUserData)
            .then(({ categories, accounts }) => {
                setCategories(categories);
                setAccounts(accounts);
                setIsLoading(false);
            })
            .catch((err) => {
                addNotification(
                    "Couldn’t load your data. Please try restarting the app.",
                    "danger"
                );
                log("getUserData failed", err);
            });
    }, [isSignIn, isSignInLoading, redirectToSignIn, setAccounts, setCategories]);

    return isLoading ? (
        <Loading />
    ) : (
        <>
            <Header className="header">
                <Title className="py-2">
                    <Box p="4" onClick={() => navigate("/", { state: backToHomeParam })}>
                        <Heading
                            size="8"
                            color={color.primary as any}
                            align="center"
                            style={{ fontWeight: 800 }}>
                            Expense Ledger
                        </Heading>
                    </Box>
                </Title>
            </Header>
            <Container
                size="2"
                pt="3"
                px="6"
                pb="0"
                className="mainContainer"
                style={{ paddingBottom: "calc(88px + env(safe-area-inset-bottom, 0px))" }}>
                <React.Suspense fallback={<Loading />}>
                    <AnimatePresence mode="wait">
                        <Outlet
                            key={location.pathname}
                            context={{ setBackToHomeParam } satisfies ContextType}
                        />
                    </AnimatePresence>
                </React.Suspense>
            </Container>
            <Menu
                accounts={orderedAccounts}
                totalBalances={totalBalances}
                signOutFunc={() => auth.signOut()}
                version={pj.version}
            />
        </>
    );
};

export default Layout;
