/**
 * Dev-only stand-in for `firebase/auth`, so the app can run signed in with no
 * Firebase project. The `mock-auth` plugin in vite.config.ts swaps it in for
 * app code when `yarn start` runs with VITE_MOCK_AUTH=true. Pair it with the
 * mock API (VITE_SERVER_URL=http://localhost:3000/mock/graphql), which ignores
 * the token. Never part of a production build.
 *
 * Everything not overridden here comes from the real `firebase/auth`.
 */
import type { FirebaseApp } from "firebase/app";
import type { Auth, NextOrObserver, Unsubscribe, User } from "firebase/auth";

export * from "firebase/auth";

const mockUser = {
    uid: "mock-user",
    email: "mock@example.com",
    displayName: "Mock User",
    emailVerified: true,
    isAnonymous: false,
    providerData: [],
    getIdToken: async () => "mock-token",
} as unknown as User;

let currentUser: User | null = mockUser;
const listeners = new Set<(user: User | null) => void>();

const mockAuth = {
    get currentUser() {
        return currentUser;
    },
    signOut: async () => {
        currentUser = null;
        listeners.forEach((listener) => listener(null));
    },
} as unknown as Auth;

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function getAuth(_app?: FirebaseApp): Auth {
    return mockAuth;
}

export function onAuthStateChanged(_auth: Auth, next: NextOrObserver<User | null>): Unsubscribe {
    const listener = typeof next === "function" ? next : (user: User | null) => next.next(user);
    listeners.add(listener);
    queueMicrotask(() => listener(currentUser));
    return () => listeners.delete(listener);
}
