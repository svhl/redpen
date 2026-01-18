console.log("BACKGROUND WORKER LOADED");

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
	if (msg.type === "PREDICT") {
		fetch("http://127.0.0.1:5937/predict", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ text: msg.text }),
		})
			.then((r) => r.json())
			.then((data) => sendResponse(data))
			.catch((err) => {
				console.error("Backend fetch failed:", err);
				sendResponse({ category: "other" });
			});

		return true;
	}
});
