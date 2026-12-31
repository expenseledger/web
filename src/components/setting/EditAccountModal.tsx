import React from "react";
import { toNumber } from "../../common/utils";
import { currencySymbols } from "../../service/constants";
import Account from "../../service/model/Account";
import Modal from "../bases/Modal";
import TextBox from "../bases/TextBox";
import { useCardTheme } from "../AccountCard";
import AccountColorPicker from "./AccountColorPicker";
import { Box, Flex, Grid, Text } from "@radix-ui/themes";

interface EditAccountModalProps {
    account: Account;
    /** Resolves to whether the edit was saved. */
    onSave: (name: string, balance: number, color: string) => Promise<boolean>;
    triggerer: React.ReactElement;
}

/** What the user changed; a field that isn't here shows, and saves, the saved value. */
interface Draft {
    name?: string;
    balance?: string;
    color?: string;
}

/** Edits an account's name and color, and sets its balance directly (no transaction). */
const EditAccountModal: React.FC<EditAccountModalProps> = (props) => {
    const { color: savedColor } = useCardTheme(props.account.id);
    const [draft, setDraft] = React.useState<Draft>({});
    const name = draft.name ?? props.account.name;
    const balance = draft.balance ?? props.account.balance.toString();
    const color = draft.color ?? savedColor;
    const change = (changes: Draft) => setDraft((current) => ({ ...current, ...changes }));
    const dropDraft = () => setDraft({});
    const onConfirmHandler = async () => {
        // A refused save keeps the draft, so the user can reopen the dialog and correct it.
        if (await props.onSave(name, toNumber(balance), color)) {
            dropDraft();
        }
    };

    return (
        <Modal
            title="Edit Account"
            onCancel={dropDraft}
            onConfirmHandler={onConfirmHandler}
            cancelBtnTxt="Cancel"
            cancelBtnType="default"
            confirmBtnTxt="Save"
            confirmBtnType="primary"
            triggerer={props.triggerer}>
            <Grid columns="3" gap="3" align="center" width="100%">
                <Box>
                    <Text>Name</Text>
                </Box>
                <Box gridColumn="2 / span 2">
                    <TextBox
                        name="account-name"
                        ariaLabel="Name"
                        updateValue={(name) => change({ name })}
                        value={name}
                    />
                </Box>
                <Box>
                    <Text>Balance</Text>
                </Box>
                <Box gridColumn="2 / span 2">
                    <TextBox
                        name="account-balance"
                        ariaLabel="Balance"
                        type="number"
                        addOn={{ text: currencySymbols[props.account.currency], position: "front" }}
                        updateValue={(balance) => change({ balance })}
                        value={balance}
                    />
                </Box>
                {/* Full width, so the 12 options stay easy to tap on a phone. */}
                <Flex direction="column" gap="2" gridColumn="1 / -1">
                    <Text>Color</Text>
                    <AccountColorPicker value={color} onChange={(color) => change({ color })} />
                </Flex>
            </Grid>
        </Modal>
    );
};

export default EditAccountModal;
