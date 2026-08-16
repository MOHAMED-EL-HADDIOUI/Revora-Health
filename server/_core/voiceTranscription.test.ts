import { describe, expect, it, vi } from "vitest";
import { transcribeAudio } from "./voiceTranscription";

describe("protection SSRF de transcription", () => {
  it("refuse les URL non HTTPS et les hôtes internes avant tout téléchargement", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const insecure = await transcribeAudio({ audioUrl: "http://127.0.0.1/internal.wav" });
    const untrusted = await transcribeAudio({ audioUrl: "https://files.example.test/audio.wav" });

    expect(insecure).toMatchObject({ code: "INVALID_FORMAT" });
    expect(untrusted).toMatchObject({ code: "INVALID_FORMAT" });
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
