function getPostTitle(postElement) {
	const faceplateContent = postElement.querySelector(
		"faceplate-screen-reader-content",
	);
	return faceplateContent?.textContent?.trim().toLowerCase() || "";
}

async function classify(text) {
	return new Promise((resolve) => {
		chrome.runtime.sendMessage({ type: "PREDICT", text }, (response) => {
			resolve(response?.category || "other");
		});
	});
}

async function processPosts() {
	const prefs = await new Promise((r) =>
		chrome.storage.local.get(["categoryPrefs"], (v) =>
			r(v.categoryPrefs || {}),
		),
	);

	const posts = document.querySelectorAll("shreddit-post");

	for (const post of posts) {
		if (post.dataset.aiDone) continue;
		post.dataset.aiDone = "1";

		const title = getPostTitle(post);
		if (!title) continue;

		const category = await classify(title);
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

	if (
		(cat === "politics" && prefs.politics) ||
		(cat === "entertainment" && prefs.entertainment) ||
		(cat === "news" && prefs.news)
	) {
		post.style.display = "none";
	} else {
		post.style.display = "";
	}
}

function reapplyAllFilters() {
	chrome.storage.local.get(["categoryPrefs"], (res) => {
		const prefs = res.categoryPrefs || {};
		document
			.querySelectorAll("shreddit-post")
			.forEach((post) => applyFilter(post, prefs));
	});
}

const observer = new MutationObserver(processPosts);
observer.observe(document.body, { childList: true, subtree: true });

chrome.storage.onChanged.addListener((c, a) => {
	if (a === "local" && c.categoryPrefs) reapplyAllFilters();
});

processPosts();
