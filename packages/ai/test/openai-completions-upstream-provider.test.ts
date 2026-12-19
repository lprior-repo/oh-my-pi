import { describe, expect, it } from "bun:test";
import { chunk, gpt4oMini, runStream, userContext } from "./helpers/tai8";

// Aggregators (OpenRouter, …) report the serving upstream via a top-level `provider`
// field on every chunk; it is surfaced on the assistant message for attribution.
describe("openai-completions upstream provider capture", () => {
	it("keeps the request identity and the first different model across trailing frames", async () => {
		const { result } = await runStream(gpt4oMini, userContext(), [
			[
				chunk({ model: gpt4oMini.id, choices: [] }),
				chunk({ model: "  ", choices: [] }),
				chunk({ model: "bad\nid", choices: [] }),
				chunk({ model: " routed-model ", choices: [{ index: 0, delta: { content: "Hi" } }] }),
				chunk({ model: "other", choices: [{ index: 0, delta: {}, finish_reason: "stop" }] }),
			],
		]);
		expect(result.model).toBe(gpt4oMini.id);
		expect(result.upstreamModel).toBe("routed-model");
	});

	it("does not report a route when the provider echoes the request", async () => {
		const { result } = await runStream(gpt4oMini, userContext(), [
			[chunk({ model: gpt4oMini.id, choices: [{ index: 0, delta: { content: "Hi" }, finish_reason: "stop" }] })],
		]);
		expect(result.upstreamModel).toBeUndefined();
	});

	it.each([["Anthropic"], [undefined]])("records upstream provider %p", async provider => {
		const { result } = await runStream(gpt4oMini, userContext(), [
			[
				chunk({ provider, choices: [{ index: 0, delta: { content: "Hi" } }] }),
				chunk({ provider, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] }),
			],
		]);

		expect(result.upstreamProvider).toBe(provider);
		expect(result.content).toEqual([{ type: "text", text: "Hi" }]);
	});
});
