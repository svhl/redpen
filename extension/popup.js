document.addEventListener("DOMContentLoaded", () => {
	const chkPolitics = document.getElementById("chkPolitics");
	const chkEntertainment = document.getElementById("chkEntertainment");
	const chkNews = document.getElementById("chkNews");

	// Load saved prefs
	chrome.storage.local.get(["categoryPrefs"], (res) => {
		const prefs = res.categoryPrefs || {};
		chkPolitics.checked = !!prefs.politics;
		chkEntertainment.checked = !!prefs.entertainment;
		chkNews.checked = !!prefs.news;
	});

	// Save prefs on change
	[chkPolitics, chkEntertainment, chkNews].forEach((chk) => {
		chk.addEventListener("change", () => {
			const prefs = {
				politics: chkPolitics.checked,
				entertainment: chkEntertainment.checked,
				news: chkNews.checked,
			};
			chrome.storage.local.set({ categoryPrefs: prefs });
		});
	});

	// Check if backend running
	fetch("http://127.0.0.1:5937/predict", { method: "OPTIONS" })
		.then((res) => {
			// Only display error if not running
			if (res.ok) {
				backendError.style.display = "none";
			} else {
				backendError.style.display = "block";
			}
		})
		.catch(() => {
			backendError.style.display = "block";
		});
});
