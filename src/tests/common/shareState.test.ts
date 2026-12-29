describe("accountColorsState", () => {
    beforeEach(() => localStorage.clear());

    it("has the saved colors before anything subscribes to it", async () => {
        localStorage.setItem("accountColors", JSON.stringify({ "8": "lime", "9": "plum" }));

        // A fresh copy of the module, as when the app starts.
        await jest.isolateModulesAsync(async () => {
            const { createStore } = await import("jotai");
            const { accountColorsState } = await import("../../common/shareState");

            // When Jotai loads it on the first subscription instead, only the
            // first of the cards that mount together gets its saved color.
            expect(createStore().get(accountColorsState)).toEqual({ "8": "lime", "9": "plum" });
        });
    });
});
