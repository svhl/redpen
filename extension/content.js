const SUBREDDIT_MAP = {
	politics: ["politics", "LeopardsAteMyFace"],
	entertainment: ["Fauxmoi", "nba", "formula1"],
	other: [
		"meirl",
		"me_irl",
		"anime_irl",
		"animemes",
		"sssdfg",
		"Shark_Park",
		"bald",
	],
};

function getPostTitle(post) {
	return (
		post
			.querySelector("faceplate-screen-reader-content")
			?.textContent?.trim()
			.toLowerCase() || ""
	);
}

function getSubreddit(post) {
	const link = post.querySelector("a[href^='/r/']");
	if (!link) return "";
	return link.textContent.replace("/r/", "").trim().toLowerCase();
}

function classifyBySubreddit(subreddit) {
	for (const [cat, list] of Object.entries(SUBREDDIT_MAP)) {
		if (list.includes(subreddit)) return cat;
	}
	return null;
}

async function classify(text) {
	return new Promise((resolve) => {
		chrome.runtime.sendMessage({ type: "PREDICT", text }, (r) =>
			resolve(r?.category || "other"),
		);
	});
}

async function processPosts() {
	const prefs = await new Promise((r) =>
		chrome.storage.local.get(["categoryPrefs"], (v) =>
			r(v.categoryPrefs || {}),
		),
	);

	for (const post of document.querySelectorAll("shreddit-post")) {
		if (post.dataset.aiDone) continue;
		post.dataset.aiDone = "1";

		const title = getPostTitle(post);
		const subreddit = getSubreddit(post);

		if (!title) continue;

		let category = classifyBySubreddit(subreddit);

		if (!category) category = await classify(title);

		post.dataset.aiCategory = category;

		applyFilter(post, prefs);
	}
}

function applyFilter(post, prefs) {
	const cat = post.dataset.aiCategory;

	if (!prefs.politics && !prefs.entertainment && !prefs.news) {
		post.style.display = "";
		return;
	}

	const hide =
		(cat === "politics" && prefs.politics) ||
		(cat === "entertainment" && prefs.entertainment) ||
		(cat === "news" && prefs.news);

	post.style.display = hide ? "none" : "";
}

function reapplyAllFilters() {
	chrome.storage.local.get(["categoryPrefs"], (res) => {
		const prefs = res.categoryPrefs || {};
		document
			.querySelectorAll("shreddit-post")
			.forEach((p) => applyFilter(p, prefs));
	});
}

const observer = new MutationObserver(processPosts);
observer.observe(document.body, { childList: true, subtree: true });

chrome.storage.onChanged.addListener((c, a) => {
	if (a === "local" && c.categoryPrefs) reapplyAllFilters();
});

processPosts();
