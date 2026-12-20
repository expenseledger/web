import * as uuid from "uuid";
import { toastState } from "../../common/shareState";
import { NotificationProps, NotificationType } from "../../components/bases/Notification";
import { useAtom } from "jotai";

/** Toasts kept in the queue at once; adding another drops the oldest. */
export const MAX_TOASTS = 3;

/**
 * Appends a toast. An identical queued toast (same text and type) is dropped first, so a
 * repeated message moves to the front and restarts its timer instead of stacking.
 */
export function enqueueNotification(
    queue: NotificationProps[],
    toast: NotificationProps
): NotificationProps[] {
    const rest = queue.filter((x) => x.text !== toast.text || x.type !== toast.type);

    return rest.concat(toast).slice(-MAX_TOASTS);
}

export function mapNotificationProps(
    text: React.ReactNode,
    type: NotificationType,
    id?: string
): NotificationProps {
    return {
        text,
        type,
        id: id ?? uuid.v4(),
    };
}

export function useNotification(): {
    addNotification: (message: string, type: NotificationType) => void;
} {
    const [, setNotificationList] = useAtom(toastState);

    return {
        addNotification: (message: string, type: NotificationType) => {
            setNotificationList((prev) =>
                enqueueNotification(prev, mapNotificationProps(message, type))
            );
        },
    };
}
