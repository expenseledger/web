export const color = {
    primary: "blue" as any,
    primaryIcon: "#007aff" as any,
};

const bottomMenuGap = "max(12px, env(safe-area-inset-bottom, 0px))";

export const bottomMenu = {
    /** Space between the menu and the bottom of the screen. */
    gap: bottomMenuGap,
    /** Space the menu takes up at the bottom of the screen: its 64px height plus the gap. */
    space: `calc(64px + ${bottomMenuGap})`,
};
