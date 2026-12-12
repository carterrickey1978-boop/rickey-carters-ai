# Rickey Carter's AI

Private, pay-per-use (BYOK) AI PWA for Rickey Carter Jr. (@carterrisings). Static site on GitHub Pages.
Keys are encrypted on-device with a PIN (PBKDF2-SHA256 600k -> AES-GCM). Chats stay on the device.
Brain: OpenRouter (primary) plus optional direct Anthropic / OpenAI / xAI / Gemini keys; free fallback Gemini 4 Hydrogen (AI Studio free tier).
Voice: MediaRecorder -> Groq Whisper; replies via speechSynthesis. Offline: opt-in @mlc-ai/web-llm 0.2.89 (vendored, Apache-2.0).
