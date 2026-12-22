import React, { useEffect, useRef, useState } from "react";
import {
    Announcements,
    DndContext,
    DragEndEvent,
    DragOverlay,
    DragStartEvent,
    KeyboardSensor,
    Modifier,
    MouseSensor,
    TouchSensor,
    UniqueIdentifier,
    closestCenter,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import {
    SortableContext,
    arrayMove,
    horizontalListSortingStrategy,
    sortableKeyboardCoordinates,
    useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Flex, Text } from "@radix-ui/themes";
import styled from "styled-components";
import Account from "../service/model/Account";
import { cardThemeFor } from "./AccountCard";
import Button from "./bases/Button";

interface AccountArrangeProps {
    /** Accounts in their current order. */
    accounts: Account[];
    selectedId: string;
    onReorder: (ids: string[]) => void;
    onDone: () => void;
}

/** No scroll snapping: it follows the snapped card on a reorder and hides the dropped one. */
const Strip = styled.ul`
    display: flex;
    gap: 8px;
    margin: 0;
    padding: 4px 0 8px;
    list-style: none;
    overflow-x: auto;
`;

const Item = styled.li`
    /* About 3.5 cards in view, so the cut-off one shows the strip scrolls. */
    flex: 0 0 calc((100% - 3 * 8px) / 3.5);
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
`;

interface CardFaceProps {
    account: Account;
    isLifted?: boolean;
}

const CardFace: React.FC<CardFaceProps> = ({ account, isLifted = false }) => {
    const { color } = cardThemeFor(account.id);

    return (
        <Flex
            height="72px"
            p="2"
            align="end"
            justify="end"
            style={{
                backgroundColor: `var(--${color}-5)`,
                borderRadius: "max(var(--radius-3), var(--radius-full))",
                boxShadow: isLifted ? "var(--shadow-5)" : "none",
                textAlign: "right",
                transform: isLifted ? "scale(1.05)" : "none",
                transition: "box-shadow 150ms, transform 150ms",
                wordBreak: "break-word",
            }}>
            <Text weight="bold" size="2" color={color} highContrast>
                {account.name}
            </Text>
        </Flex>
    );
};

const horizontalOnly: Modifier = ({ transform }) => ({ ...transform, y: 0 });

interface SortableCardProps {
    account: Account;
    isSelected: boolean;
}

const SortableCard: React.FC<SortableCardProps> = ({ account, isSelected }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: account.id,
    });
    const ref = useRef<HTMLLIElement>(null);

    useEffect(() => {
        if (isSelected) {
            ref.current?.scrollIntoView?.({ inline: "center", block: "nearest" });
        }
    }, [isSelected]);

    return (
        <Item
            ref={(node) => {
                setNodeRef(node);
                ref.current = node;
            }}
            style={{
                transform: CSS.Translate.toString(transform),
                transition,
                // The lifted card is drawn by DragOverlay; this marks its slot.
                opacity: isDragging ? 0.4 : undefined,
            }}
            {...attributes}
            {...listeners}
            aria-roledescription="sortable account"
            aria-label={account.name}>
            <CardFace account={account} />
        </Item>
    );
};

const AccountArrange: React.FC<AccountArrangeProps> = (props) => {
    const ids = props.accounts.map((a) => a.id);
    const [activeId, setActiveId] = useState<string>(null);
    const active = props.accounts.find((a) => a.id === activeId);
    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
        // A hold picks a card up; a quick swipe still scrolls the strip.
        useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const onDragStart = ({ active }: DragStartEvent) => setActiveId(String(active.id));

    const onDragEnd = ({ active, over }: DragEndEvent) => {
        setActiveId(null);
        if (over && active.id !== over.id) {
            const from = ids.indexOf(String(active.id));
            const to = ids.indexOf(String(over.id));

            props.onReorder(arrayMove(ids, from, to));
        }
    };

    const nameOf = (id: UniqueIdentifier) => props.accounts.find((a) => a.id === id)?.name;
    const positionOf = (id: UniqueIdentifier) =>
        `position ${ids.indexOf(String(id)) + 1} of ${ids.length}`;
    /** For screen readers; dnd-kit's own messages read out the account ids. */
    const announcements: Announcements = {
        onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}: ${positionOf(active.id)}.`,
        onDragOver: ({ active, over }) =>
            over ? `Moving ${nameOf(active.id)}: ${positionOf(over.id)}.` : undefined,
        onDragEnd: ({ active, over }) =>
            `${nameOf(active.id)} dropped at ${positionOf((over ?? active).id)}.`,
        onDragCancel: ({ active }) =>
            `Move cancelled. ${nameOf(active.id)} is back at ${positionOf(active.id)}.`,
    };

    return (
        <Flex direction="column" gap="2" aria-label="Arrange accounts" role="region">
            <Flex justify="between" align="center">
                <Text size="2" color="gray">
                    Hold a card and drag it
                </Text>
                <Button value="Done" type="primary" size="small" onClickHandler={props.onDone} />
            </Flex>
            <DndContext
                accessibility={{ announcements }}
                sensors={sensors}
                collisionDetection={closestCenter}
                modifiers={[horizontalOnly]}
                autoScroll={{ threshold: { x: 0.2, y: 0 } }}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
                onDragCancel={() => setActiveId(null)}>
                <SortableContext items={ids} strategy={horizontalListSortingStrategy}>
                    <Strip>
                        {props.accounts.map((a) => (
                            <SortableCard
                                key={a.id}
                                account={a}
                                isSelected={a.id === props.selectedId}
                            />
                        ))}
                    </Strip>
                </SortableContext>
                {/* Drawn outside the strip, so it can't widen the strip while auto-scrolling. */}
                <DragOverlay>{active && <CardFace account={active} isLifted />}</DragOverlay>
            </DndContext>
        </Flex>
    );
};

export default AccountArrange;
