describe("accountColorsState", () => {
    beforeEach(() => localStorage.clear());

    it("has the saved colors before anything subscribes to it", async () => {
        localStorage.setItem("accountColors", JSON.stringify({ "8": "lime", "9": "plum" }));

        await jest.isolateModulesAsync(async () => {
            const { createStore } = await import("jotai");
            const { accountColorsState } = await import("../../common/shareState");

            expect(createStore().get(accountColorsState)).toEqual({ "8": "lime", "9": "plum" });
        });
    });
});
