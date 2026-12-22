import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import styled from "styled-components";
import { Swiper, SwiperSlide } from "swiper/react";
import {
    accountOrderState,
    accountsState,
    categoriesState,
    orderedAccountsState,
} from "../common/shareState";
import { useLongPress } from "../common/useLongPress";
import { toNumber } from "../common/utils";
import dayjs from "../lib/dayjs";
import { currencySymbols } from "../service/constants";
import { mergeAccountOrder, replaceAccounts } from "../service/helper/accountHelper";
import { categoriesFor } from "../service/helper/categoryHelper";
import { useNotification } from "../service/helper/notificationHelper";
import { AddExpenseRequest } from "../service/model/Requests";
import { addExpense } from "../service/transactionService";
import AccountArrange from "./AccountArrange";
import AccountCard, { formatCardBalance } from "./AccountCard";
import Button from "./bases/Button";
import DateBox from "./bases/DateBox";
import Dropdown from "./bases/Dropdown";
import TextBox from "./bases/TextBox";
import { Box, Flex, Grid, Text } from "@radix-ui/themes";
import { FileIcon, ListBulletIcon } from "@radix-ui/react-icons";
import { color } from "../common/constants";
import { BackToHomeParam, useBackToHome } from "./Layout";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import AnimatedPage from "./AnimatedPage";
import { Navigation, Pagination } from "swiper/modules";
import { describeError } from "../service/helper/errorHelper";

interface CurrentValue {
    /** The account on the front card; the first account when unset. */
    accountId: string;
    categoryId: string;
    amount: string;
    date: string;
    description: string;
}

const LinkText = styled.span`
    vertical-align: middle;
`;

const StyledAddButton = styled(Button)`
    width: 100px;
`;

const StyledMoreButton = styled(Button)`
    width: 100px;
`;

const HoldArea = styled.div`
    height: 100%;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
`;

/** Lets the neighbour cards show in the page gutter, with the dots below the card. */
const CardSwiper = styled(Swiper)`
    && {
        --swiper-pagination-color: var(--accent-9);
        --swiper-pagination-bullet-inactive-color: var(--gray-8);
        --swiper-pagination-bullet-inactive-opacity: 1;
        overflow: visible;
        padding-bottom: var(--space-5);
    }

    .swiper-pagination {
        bottom: 0;
    }

    .swiper-pagination-bullet-active {
        width: 20px;
        border-radius: 4px;
    }

    /* Every card is as tall as the tallest one, e.g. when a long name wraps. */
    .swiper-slide {
        height: auto;
        transition:
            transform 0.3s,
            opacity 0.3s;
    }

    .swiper-slide:not(.swiper-slide-active) {
        transform: scaleY(0.9);
        opacity: 0.7;
    }

    @media (prefers-reduced-motion: reduce) {
        .swiper-slide {
            transition: none;
        }
    }
`;

const Home: React.FC = () => {
    const backToHomeParam = useLocation().state as BackToHomeParam;
    const initialState: CurrentValue = {
        // Coming back from another screen, start on the account used there.
        accountId: backToHomeParam?.accountId,
        categoryId: undefined,
        amount: "",
        date: dayjs().format("YYYY-MM-DD"),
        description: "",
    };
    const [baseAccounts, setAccounts] = useAtom(accountsState);
    const accounts = useAtomValue(orderedAccountsState);
    const setAccountOrder = useSetAtom(accountOrderState);
    const [isArranging, setIsArranging] = useState(false);
    /** Bumped when arranging ends, so the carousel restarts on the selected card. */
    const [carouselKey, setCarouselKey] = useState(0);
    const [categories] = useAtom(categoriesState);
    const categoryOptions = categoriesFor(categories, "EXPENSE");
    const { addNotification } = useNotification();
    const [currentValue, setCurrentValue] = React.useState<CurrentValue>(initialState);
    const [isLoading, setIsLoading] = React.useState(false);
    const navigate = useNavigate();
    const { setBackToHomeParam } = useBackToHome();

    const updateField = useCallback((field: keyof CurrentValue, value: any) => {
        setCurrentValue((prev) => ({
            ...prev,
            [field]: value,
        }));
    }, []);
    const updateDescription = (value: string) => updateField("description", value);
    const updateSelectedDate = (value: string) => updateField("date", value);
    const updateSelectedAccount = useCallback(
        (id: string) => updateField("accountId", id),
        [updateField]
    );
    const selectedIdx = Math.max(
        accounts.findIndex((x) => x.id === currentValue.accountId),
        0
    );
    const selectedAccount = accounts[selectedIdx];
    const startArranging = () => {
        // Pin the front card, so it stays selected wherever it moves.
        updateSelectedAccount(selectedAccount?.id);
        setIsArranging(true);
    };
    const longPress = useLongPress(startArranging);
    const selectedCategory =
        categoryOptions.find((x) => x.id === currentValue.categoryId) ?? categoryOptions[0];
    const updateSelectedCategory = (value: string) => {
        const category = categoryOptions.find((x) => x.name === value);

        updateField("categoryId", category?.id);
    };
    const updateExpense = (value: string) => updateField("amount", value);

    const addTransaction = async () => {
        const { amount, date, description } = currentValue;

        setIsLoading(true);

        try {
            const numberedAmount = toNumber(amount);

            if (!numberedAmount || numberedAmount === 0) {
                addNotification("Please add amount", "danger");
                setIsLoading(false);
                return;
            } else if (!numberedAmount || numberedAmount < 0) {
                addNotification("Amount should be more than 0", "danger");
                setIsLoading(false);
                return;
            }
            const account = selectedAccount;
            const request: AddExpenseRequest = {
                amount: { amount: numberedAmount, currency: account.currency },
                categoryId: selectedCategory?.id,
                fromAccountId: account.id,
                description,
                date: dayjs(date).toDate(),
            };

            const response = await addExpense(request);

            if (response.transaction) {
                setAccounts(replaceAccounts(baseAccounts, [response.transaction.fromAccount]));
                addNotification("AddExpense sucess", "success");

                setCurrentValue({
                    ...currentValue,
                    description: "",
                    amount: "",
                });
                setIsLoading(false);
                return;
            }

            addNotification(describeError(response.errorCode, "AddExpense failed"), "danger");
            setIsLoading(false);
        } catch {
            addNotification("Please add amount", "danger");
            setIsLoading(false);
        }
    };

    const toMorePage = () => {
        navigate("/more", {
            state: {
                ...currentValue,
                accountId: selectedAccount?.id,
                categoryId: selectedCategory?.id,
            },
        });
    };

    const finishArranging = () => {
        setIsArranging(false);
        setCarouselKey((k) => k + 1);
    };

    const renderAccountCards = () => {
        if (isArranging) {
            return (
                <AccountArrange
                    accounts={accounts}
                    selectedId={selectedAccount?.id}
                    onReorder={(ids) => setAccountOrder((saved) => mergeAccountOrder(saved, ids))}
                    onDone={finishArranging}
                />
            );
        }

        const accountCards = accounts.map((x) => (
            <SwiperSlide key={x.id}>
                <HoldArea
                    {...longPress}
                    role="button"
                    // Focusing an off-screen card would scroll it into view unselected.
                    tabIndex={selectedAccount?.id === x.id ? 0 : -1}
                    aria-label={`${x.name}, ${formatCardBalance(x.balance, currencySymbols[x.currency])}, hold to arrange accounts`}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            startArranging();
                        }
                    }}>
                    <AccountCard
                        accountId={x.id}
                        balance={selectedAccount?.id === x.id ? x.balance : 0}
                        currency={currencySymbols[x.currency]}
                        name={x.name}
                    />
                </HoldArea>
            </SwiperSlide>
        ));

        return (
            <Box mx="-6" px="6" overflow="hidden">
                <CardSwiper
                    key={carouselKey}
                    modules={[Navigation, Pagination]}
                    loop
                    spaceBetween={10}
                    pagination={true}
                    centeredSlides={true}
                    onSlideChange={(swipe) => updateSelectedAccount(accounts[swipe.realIndex]?.id)}
                    initialSlide={selectedIdx}>
                    {accountCards}
                </CardSwiper>
            </Box>
        );
    };

    useEffect(() => {
        if (backToHomeParam) {
            updateSelectedAccount(backToHomeParam.accountId);
            setBackToHomeParam(null);
        }
    }, [backToHomeParam, setBackToHomeParam, updateSelectedAccount]);

    return (
        <AnimatedPage>
            {renderAccountCards()}
            <Flex gap="4" my="4">
                <Text weight="bold" color={color.primary as any}>
                    <Link
                        to={{
                            pathname: `account/${selectedAccount?.id ?? 0}/transactionList`,
                        }}>
                        <Flex align="center" gap="1">
                            <ListBulletIcon />
                            <LinkText>Transactions</LinkText>
                        </Flex>
                    </Link>
                </Text>
                <Text weight="bold" color={color.primary as any}>
                    <Link to="/report" state={{ accountId: selectedAccount?.id ?? 0 }}>
                        <Flex align="center" gap="1">
                            <FileIcon />
                            <LinkText>Report</LinkText>
                        </Flex>
                    </Link>
                </Text>
            </Flex>
            <Grid rows="3" gap="3">
                <Flex direction="column">
                    <Box>
                        <Text weight="bold" size="1">
                            Amount
                        </Text>
                    </Box>
                    <Box>
                        <TextBox
                            updateValue={updateExpense}
                            name="expense"
                            ariaLabel="Amount"
                            type="number"
                            value={currentValue.amount}
                            addOn={{
                                text: currencySymbols[selectedAccount?.currency],
                                position: "front",
                            }}
                        />
                    </Box>
                </Flex>
                <Flex direction="column">
                    <Box>
                        <Text weight="bold" size="1">
                            Date
                        </Text>
                    </Box>
                    <Box>
                        <DateBox
                            name="date"
                            updateValue={updateSelectedDate}
                            value={currentValue.date}
                        />
                    </Box>
                </Flex>
                <Flex direction="column">
                    <Box>
                        <Text weight="bold" size="1">
                            Category
                        </Text>
                    </Box>
                    <Box>
                        <Dropdown
                            options={categoryOptions.map((c) => c.name)}
                            defaultValue={selectedCategory?.name}
                            updateSelectedValue={updateSelectedCategory}
                        />
                    </Box>
                </Flex>
                <Flex direction="column">
                    <Box>
                        <Text weight="bold" size="1">
                            Description
                        </Text>
                    </Box>
                    <Box>
                        <TextBox
                            name="description"
                            updateValue={updateDescription}
                            value={currentValue.description}
                            placeholder="Optional"
                        />
                    </Box>
                </Flex>
                <Flex mt="2" gap="4">
                    <StyledAddButton
                        onClickHandler={addTransaction}
                        value="Add"
                        type="primary"
                        isLoading={isLoading}
                    />
                    <StyledMoreButton
                        onClickHandler={toMorePage}
                        value="More"
                        type="primary"
                        variant="soft"
                    />
                </Flex>
            </Grid>
        </AnimatedPage>
    );
};

export default Home;
