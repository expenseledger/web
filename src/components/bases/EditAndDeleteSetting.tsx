import React from "react";
import Button from "./Button";
import { Cross2Icon, Pencil1Icon } from "@radix-ui/react-icons";
import { Text, Card, Flex, Separator, Box, ScrollArea } from "@radix-ui/themes";
import { color } from "../../common/constants";

export interface Item {
    id: string;
    name: string;
    /** A Radix color, shown as a dot before the name. */
    color?: string;
    undeletable?: boolean;
    uneditable?: boolean;
}

export interface EditAndDelteSettingProps {
    deleteFuncHandler: (value: string) => Promise<void>;
    modifyModal?: (id: string, triggerer: React.ReactElement) => React.ReactElement;
    items: Item[];
}

interface ItemBoxProps {
    deleteFuncHandler: (value: string) => Promise<void>;
    modifyModal?: (id: string, triggerer: React.ReactElement) => React.ReactElement;
    item: Item;
}

const ItemBox: React.FC<ItemBoxProps> = (props) => {
    const [isLoading, setIsLoading] = React.useState(false);
    const [isClickedDelete, setIsClickedDelete] = React.useState(false);
    const onDeleteHandler = () => {
        setIsClickedDelete(true);
    };
    const onCancelHandler = () => {
        setIsClickedDelete(false);
    };
    const onConfirmHandler = async () => {
        if (!props.deleteFuncHandler) {
            return;
        }

        setIsLoading(true);

        await props.deleteFuncHandler(props.item.id);

        setIsLoading(false);
        setIsClickedDelete(false);
    };
    const renderButtonGroup = () => {
        if (isClickedDelete) {
            return (
                <Flex gap="1">
                    <Button
                        onClickHandler={onConfirmHandler}
                        size="small"
                        type="danger"
                        value="Confirm"
                        isLoading={isLoading}
                    />
                    <Button
                        onClickHandler={onCancelHandler}
                        size="small"
                        value="Cancel"
                        variant="soft"
                    />
                </Flex>
            );
        }

        return (
            <Flex>
                {props.modifyModal && !props.item.uneditable ? (
                    <Text mr="1" color={color.primary as any}>
                        {props.modifyModal(
                            props.item.id,
                            <Text mr="1" color={color.primary as any}>
                                <Pencil1Icon aria-label={`Edit ${props.item.name}`} />
                            </Text>
                        )}
                    </Text>
                ) : null}
                {props.item.undeletable ? null : (
                    <Text color="red">
                        <Cross2Icon
                            aria-label={`Delete ${props.item.name}`}
                            onClick={onDeleteHandler}
                        />
                    </Text>
                )}
            </Flex>
        );
    };

    return (
        <>
            <Flex width="100%" justify="between">
                <Text>
                    {props.item.color ? (
                        <Box
                            aria-hidden
                            data-accent-color={props.item.color}
                            display="inline-block"
                            width="12px"
                            height="12px"
                            mr="2"
                            style={{ backgroundColor: "var(--accent-9)", borderRadius: "50%" }}
                        />
                    ) : null}
                    {props.item.name}
                </Text>
                {renderButtonGroup()}
            </Flex>
        </>
    );
};

const EditAndDeleteSetting: React.FC<EditAndDelteSettingProps> = (props) => {
    return (
        <Card>
            <ScrollArea scrollbars="vertical" style={{ maxHeight: "70vh" }}>
                {props.items.map((i, idx) => (
                    <React.Fragment key={idx}>
                        <ItemBox
                            deleteFuncHandler={props.deleteFuncHandler}
                            key={i.id}
                            item={i}
                            modifyModal={props.modifyModal}
                        />
                        {idx == props.items.length - 1 ? null : (
                            <Box py="3">
                                <Separator size="4" />
                            </Box>
                        )}
                    </React.Fragment>
                ))}
            </ScrollArea>
        </Card>
    );
};

export default EditAndDeleteSetting;
