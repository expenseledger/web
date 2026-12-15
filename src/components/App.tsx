import React, { useEffect } from "react";
import { Route, BrowserRouter as Router, Routes } from "react-router-dom";
import Layout from "./Layout";
import SignIn from "./signIn/SignIn";
import Home from "./Home";
import { Theme } from "@radix-ui/themes";
import { color } from "../common/constants";
import { useAtom } from "jotai";
import { pageSettingState } from "../common/shareState";
import Toast from "./bases/Toast";

const TransactionList = React.lazy(() => import("./transactionList/TransactionList"));
const More = React.lazy(() => import("./More"));
const CategorySetting = React.lazy(() => import("./setting/CategorySetting"));
const AccountSetting = React.lazy(() => import("./setting/AccountSetting"));
const PageSetting = React.lazy(() => import("./setting/PageSetting"));
const Report = React.lazy(() => import("./report/Report"));

// Radix Themes' page background (--color-background) in each appearance.
const themeColor = { light: "#ffffff", dark: "#111113" };

const App: React.FC = () => {
    const [setting] = useAtom(pageSettingState);

    // Colours the browser/status bar to match the in-app theme.
    useEffect(() => {
        document
            .querySelector('meta[name="theme-color"]')
            ?.setAttribute("content", setting.isDarkTheme ? themeColor.dark : themeColor.light);
    }, [setting.isDarkTheme]);

    return (
        <Theme accentColor={color.primary} appearance={setting.isDarkTheme ? "dark" : "light"}>
            <Router>
                <Routes>
                    <Route path="/signIn" element={<SignIn />} />
                    <Route element={<Layout />}>
                        <Route path="/" element={<Home />} />
                        <Route
                            path="/account/:accountId/transactionList"
                            element={<TransactionList />}
                        />
                        <Route path="/more" element={<More />} />
                        <Route path="/category/setting" element={<CategorySetting />} />
                        <Route path="/account/setting" element={<AccountSetting />} />
                        <Route path="/page/setting" element={<PageSetting />} />
                        <Route path="/report" element={<Report />} />
                    </Route>
                </Routes>
            </Router>
            <Toast position="top-right" />
        </Theme>
    );
};

export default App;
