import { describe, expect, it } from "bun:test";
import { ServedModelTracker } from "../../src/session/transcript/served-model-marker";
import { createAssistantMessage } from "../helpers/agent-session-setup";

describe("served model markers", () => {
	it("announces each distinct answer to a router alias once", () => {
		const tracker = new ServedModelTracker();
		const message = {
			...createAssistantMessage("answer"),
			api: "openai-completions" as const,
			provider: "gateway",
			model: "auto",
			upstreamModel: "deepseek-v4.1-flash-1017",
		};
		expect(tracker.check(message)).toEqual({ provider: "gateway", requested: "auto", served: message.upstreamModel });
		expect(tracker.check(message)).toBeUndefined();
		expect(tracker.check({ ...message, upstreamModel: "private-route" })?.served).toBe("private-route");
		expect(tracker.check({ ...message, upstreamModel: "auto" })).toBeUndefined();
	});

	it("does not mistake snapshot suffixes or opaque internal ids for a known model change", () => {
		const tracker = new ServedModelTracker();
		const message = { ...createAssistantMessage("answer"), model: "claude-haiku-4-5" };
		expect(tracker.check({ ...message, upstreamModel: "claude-haiku-4-5-20251001" })).toBeUndefined();
		expect(tracker.check({ ...message, upstreamModel: "numbat-v6-abc" })).toBeUndefined();
		expect(tracker.check({ ...message, upstreamModel: "claude-opus-5" })?.served).toBe("claude-opus-5");
	});
});
