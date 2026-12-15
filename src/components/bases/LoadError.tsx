import { ExclamationTriangleIcon } from "@radix-ui/react-icons";
import { Flex, Heading, Text } from "@radix-ui/themes";
import { motion } from "motion/react";
import React from "react";
import styled from "styled-components";
import Logo from "../../assets/pics/logo.svg";

const Halo = styled(motion.div)`
    position: relative;
    display: grid;
    place-items: center;
    width: 128px;
    height: 128px;
    border-radius: 50%;
    background: radial-gradient(circle at 30% 25%, var(--red-3), var(--red-5));
    box-shadow:
        0 0 0 10px var(--red-a2),
        0 0 0 22px var(--red-a1);
`;

const Badge = styled(motion.div)`
    position: absolute;
    right: 2px;
    bottom: 6px;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    color: white;
    background: var(--red-9);
    border: 3px solid var(--color-background);
`;

const enter = (delay: number) => ({
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.4, ease: "easeOut" as const },
});

const LoadError: React.FC = () => (
    <Flex
        role="alert"
        direction="column"
        align="center"
        justify="center"
        gap="5"
        minHeight="100dvh"
        px="6"
        py="8"
        style={{ textAlign: "center" }}>
        <Halo
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}>
            <img src={Logo} alt="" width="64" height="74" style={{ filter: "grayscale(0.6)" }} />
            <Badge
                initial={{ scale: 0 }}
                animate={{ scale: 1, rotate: [0, -14, 12, -8, 0] }}
                transition={{ delay: 0.35, duration: 0.6 }}>
                <ExclamationTriangleIcon width="18" height="18" />
            </Badge>
        </Halo>
        <Flex direction="column" gap="2" maxWidth="20rem" asChild>
            <motion.div {...enter(0.15)}>
                <Heading as="h1" size={{ initial: "6", sm: "8" }} style={{ textWrap: "balance" }}>
                    Couldn’t load your data
                </Heading>
                <Text size="3" color="gray">
                    Please try restarting the app.
                </Text>
            </motion.div>
        </Flex>
    </Flex>
);

export default LoadError;
