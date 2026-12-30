// Pad hours, minutes or seconds to two digits.
function pad(num) {
	return num < 10 ? "0" + num : num;
}

// Print the current date to the element #date.
function printDate() {
	const d = new Date();
	const date_str = d.toDateString();
	const time_str =
		pad(d.getHours()) +
		":" +
		pad(d.getMinutes()) +
		":" +
		pad(d.getSeconds()) +
		" ";
	document.getElementById("date").innerHTML =
		date_str.substring(0, date_str.length - 4) +
		time_str +
		date_str.substring(date_str.length - 4);
}

// Split a command into words, minding quotes and backslashes like bash does.
function splitWords(command) {
	// Phones like to type curly quotes.
	const plain = command.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
	const words = plain.match(/(?:[^\s"'\\]|\\.|"[^"]*"|'[^']*')+/g) || [];
	return words.map((word) =>
		word.replace(
			/\\(.)|"([^"]*)"|'([^']*)'/g,
			(_, escaped = "", double = "", single = "") => escaped + double + single,
		),
	);
}

// Tell browser shortcuts from typing. Characters like \ and ~ may need AltGr
// (reported as Ctrl+Alt on Windows) or Option (reported as Alt on macOS).
function isShortcut(event) {
	if (event.getModifierState("AltGraph")) {
		return false;
	}
	return (
		event.ctrlKey ||
		event.metaKey ||
		(event.altKey && /^\w|^ $/.test(event.key))
	);
}

// Turn the last prompt into a tiny shell. The files it lists are in homePage.
function startShell(homePage) {
	const prompt = document.getElementById("prompt");
	const screen = prompt.parentNode;
	const cursor = prompt.querySelector(".cursor");
	const input = document.createTextNode("");
	const CV_URL = "localhost/~ramon/cv.html";
	const ALIASES = {
		bbs: "telnet vert.synchro.net",
		cv: `lynx http://${CV_URL}`,
		hack: "telnet telehack.com",
	};
	const PRIVACY_FILE = "/usr/share/doc/PRIVACY";
	const HOME_PREFIX = /^(\.|~|\/home\/ramon)\//;
	// Outside home, only the books can be read.
	const FORBIDDEN = /^\/(?!usr\/local\/books\/)/;
	// Hosts that have a terminal on the web.
	const HOSTS = {
		"vert.synchro.net": "bbs.html",
		"telehack.com": "https://telehack.com/",
	};
	const home = document.importNode(homePage.getElementById("home"), true);
	const books = document.importNode(homePage.getElementById("books"), true);
	home.removeAttribute("id");
	books.removeAttribute("id");
	let busy = false;
	let agent = false; // Is an AI agent running the command?
	prompt.insertBefore(input, cursor);

	// Phones only show their keyboard for a text field, so hide one after the prompt.
	const keyboard = document.createElement("input");
	keyboard.className = "keyboard";
	keyboard.type = "text";
	keyboard.maxLength = 100;
	keyboard.tabIndex = -1;
	keyboard.spellcheck = false;
	keyboard.setAttribute("aria-label", "Command");
	keyboard.setAttribute("autocapitalize", "none");
	keyboard.setAttribute("autocomplete", "off");
	keyboard.setAttribute("autocorrect", "off");
	screen.appendChild(keyboard);

	function print(node) {
		screen.insertBefore(node, prompt);
	}

	function printText(text) {
		const p = document.createElement("p");
		p.className = "output";
		p.textContent = text;
		print(p);
	}

	function listAll() {
		const all = home.cloneNode(true);
		const hidden = document.createElement("span");
		hidden.textContent = ".bash_aliases";
		hidden.className = "hidden";
		all.insertBefore(hidden, all.firstChild);
		print(all);
	}

	function clear() {
		while (screen.firstChild !== prompt) {
			screen.removeChild(screen.firstChild);
		}
	}

	function printAliases(names) {
		for (const name of names) {
			if (Object.hasOwn(ALIASES, name)) {
				printText(`alias ${name}='${ALIASES[name]}'`);
			} else {
				printText(`bash: alias: ${name}: not found`);
			}
		}
	}

	// Agents get the address, as they can't follow a new tab.
	function openLink(link) {
		if (agent) {
			printText(link.href);
		} else {
			link.click();
		}
	}

	// Show lynx's connection messages, then open the CV. Agents get its text.
	function openCV() {
		if (agent) {
			// The address goes first, in case the agent cuts long outputs.
			return fetch("cv.md")
				.then((response) => response.text())
				.then((cv) => `Full text: https://novoasuner.com/cv.md\n\n${cv}`);
		}
		busy = true;
		printText("Looking up localhost");
		setTimeout(() => {
			printText("HTTP request sent; waiting for response.");
			window.scrollTo(0, document.body.scrollHeight);
		}, 500);
		setTimeout(() => {
			busy = false;
			window.location.href = "cv.html";
		}, 1100);
	}

	function lynx(url) {
		const address = url.replace(/^http:\/\//, "");
		if (address === CV_URL) {
			return openCV();
		} else {
			return printText(
				`Looking up ${address.split("/")[0]}\nUnable to connect to remote host.\n\nlynx: Can't access startfile ${url}`,
			);
		}
	}

	// List the home and books directories. Of all the flags, only -a does something.
	function ls(args) {
		const flags = args.filter((arg) => /^-[^-]/.test(arg)).join("");
		const paths = args.filter((arg) => !arg.startsWith("-"));
		for (const path of paths.length > 0 ? paths : ["."]) {
			const dir = path.replace(/(.)\/+$/, "$1");
			if ([".", "~", "/home/ramon"].includes(dir)) {
				if (/a/i.test(flags)) {
					listAll();
				} else {
					print(home.cloneNode(true));
				}
			} else if (dir === "/usr/local/books") {
				print(books.cloneNode(true));
			} else {
				lsFile(path);
			}
		}
	}

	// List anything but the directories that ls can open.
	function lsFile(path) {
		const file = path.replace(HOME_PREFIX, "");
		if (file === ".bash_aliases" || path === PRIVACY_FILE || findBook(path)) {
			printText(path.replace(/^~/, "/home/ramon"));
		} else if (
			findLink(home, file.replace(/\/+$/, "")) ||
			FORBIDDEN.test(file)
		) {
			printText(`ls: cannot open directory '${path}': Permission denied`);
		} else {
			printText(`ls: cannot access '${path}': No such file or directory`);
		}
	}

	function findLink(list, name) {
		return [...list.querySelectorAll("a")].find((a) => a.textContent === name);
	}

	// Books are only found by their full path.
	function findBook(path) {
		return path.startsWith("/usr/local/books/")
			? findLink(books, path.slice("/usr/local/books/".length))
			: undefined;
	}

	// Print the privacy policy, which is only in its own page.
	async function printPrivacy() {
		busy = true;
		try {
			const page = await fetchPage("privacy.html");
			for (const p of page.getElementById("privacy").children) {
				print(document.importNode(p, true));
			}
		} catch {
			printText(`cat: ${PRIVACY_FILE}: Input/output error`);
		}
		busy = false;
		scrollToPrompt();
	}

	// Books open their link, but only with their full path.
	function cat(args) {
		let pending;
		for (const path of args) {
			const file = path.replace(HOME_PREFIX, "");
			const book = findBook(path);
			if (book) {
				openLink(book);
			} else if (path === PRIVACY_FILE) {
				pending = printPrivacy();
			} else if (file === ".bash_aliases") {
				printAliases(Object.keys(ALIASES));
			} else if (findLink(home, file)) {
				printText(`cat: ${path}: Is a directory`);
			} else if (FORBIDDEN.test(file)) {
				printText(`cat: ${path}: Permission denied`);
			} else {
				printText(`cat: ${path}: No such file or directory`);
			}
		}
		return pending;
	}

	// The directories in home open their link. The user never leaves home.
	function cd(args) {
		const path = args[0] || "~";
		const dir = path.replace(/(.)\/+$/, "$1");
		const link = findLink(home, dir.replace(HOME_PREFIX, ""));
		if (link) {
			openLink(link);
		} else if (![".", "~", "/home/ramon"].includes(dir)) {
			printText(`bash: cd: ${path}: Permission denied`);
		}
	}

	// Open the terminal that the host has on the web.
	function telnet(args) {
		const host = (args[0] || "").toLowerCase();
		const port = args[1] || "23";
		if (host === "") {
			printText("usage: telnet host [port]");
		} else if (Object.hasOwn(HOSTS, host) && port === "23") {
			printText(
				`Trying ${host}...\nConnected to ${host}.\nEscape character is '^]'.`,
			);
			const link = document.createElement("a");
			link.href = HOSTS[host];
			link.target = "_blank";
			link.rel = "noopener";
			openLink(link);
		} else {
			printText(
				`Trying ${host}...\ntelnet: Unable to connect to remote host: Connection refused`,
			);
		}
	}

	// Log in again, or go back to the home page from any other.
	function exit() {
		if (agent) {
			printText("logout");
		} else if (homePage === document) {
			window.location.reload();
		} else {
			window.location.href = "index.html";
		}
	}

	const commands = {
		lynx: () => printText("lynx: Start file could not be found."),
		clear: clear,
		exit: exit,
		help: () => printText("Not everything shows up in a plain ls."),
	};

	function run(line) {
		const echo = prompt.cloneNode(true);
		echo.removeAttribute("id");
		echo.removeChild(echo.querySelector(".cursor"));
		print(echo);

		const command = line.trim().replace(/\s+/g, " ");
		let [name = command, ...args] = splitWords(command);
		if (Object.hasOwn(ALIASES, name)) {
			const words = splitWords(ALIASES[name]);
			name = words[0];
			args = [...words.slice(1), ...args];
		}
		if (Object.hasOwn(commands, command)) {
			commands[command]();
		} else if (name === "ls") {
			ls(args);
		} else if (name === "cat") {
			return cat(args);
		} else if (name === "cd") {
			cd(args);
		} else if (name === "alias") {
			printAliases(args.length > 0 ? args : Object.keys(ALIASES));
		} else if (name === "telnet") {
			telnet(args);
		} else if (name === "lynx") {
			return lynx(args[0]);
		} else if (command !== "") {
			printText(`bash: ${name}: command not found`);
		}
	}

	// Run a command for an agent, in full view of the user, and return its output.
	async function runForAgent({ command }) {
		const line = String(command).slice(0, 100);
		const start = document.createElement("span");
		print(start);
		// Show the command, and keep whatever the user was typing.
		const typed = input.data;
		input.data = line;
		agent = true;
		let text;
		try {
			text = run(line);
		} finally {
			agent = false;
			input.data = typed;
		}
		text = await text;
		const output = [];
		if (start.parentNode) {
			// Skip the echo of the command.
			let node = start.nextSibling.nextSibling;
			for (; node !== prompt; node = node.nextSibling) {
				output.push(node.textContent.trim().replace(/\s*\n\s*/g, "\n"));
			}
			start.remove();
		}
		window.scrollTo(0, document.body.scrollHeight);
		return text || output.join("\n");
	}

	// WebMCP: https://developer.chrome.com/docs/ai/webmcp
	document.modelContext?.registerTool({
		name: "run_command",
		description:
			"Run a command in the tiny shell of Ramon Novoa's home page and get its output. Good places to start: help, ls -a.",
		inputSchema: {
			type: "object",
			properties: {
				command: {
					type: "string",
					description: "The command line, for example: ls -a",
					maxLength: 100,
				},
			},
			required: ["command"],
		},
		annotations: { readOnlyHint: true },
		execute: runForAgent,
	});

	function scrollToPrompt() {
		window.scrollTo(0, document.body.scrollHeight);
		if (document.activeElement === keyboard) {
			keyboard.scrollIntoView({ block: "nearest" });
		}
	}

	function enter() {
		const line = input.data;
		run(line);
		input.data = "";
		keyboard.value = "";
	}

	screen.addEventListener("click", (event) => {
		if (
			window.matchMedia("(pointer: coarse)").matches &&
			!event.target.closest("a")
		) {
			keyboard.focus();
		}
	});

	// Android keyboards don't say which key was pressed, only what was typed.
	keyboard.addEventListener("input", () => {
		if (busy) {
			keyboard.value = input.data;
			return;
		}
		input.data = keyboard.value;
		scrollToPrompt();
	});
	keyboard.addEventListener("beforeinput", (event) => {
		if (event.inputType === "insertLineBreak") {
			event.preventDefault();
			if (!busy) {
				enter();
				scrollToPrompt();
			}
		}
	});

	document.addEventListener("keydown", (event) => {
		if (busy || event.isComposing || isShortcut(event)) {
			return;
		}
		if (event.key === "Enter") {
			// Let Enter follow a focused link.
			if (
				input.data === "" &&
				![document.body, keyboard].includes(document.activeElement)
			) {
				return;
			}
			enter();
		} else if (event.key === "Backspace") {
			input.data = input.data.slice(0, -1);
		} else if (event.key.length === 1 && input.data.length < 100) {
			input.data += event.key;
		} else {
			return;
		}
		keyboard.value = input.data;
		event.preventDefault();
		scrollToPrompt();
	});
}

// Get another page of the site, to use parts of it in this one.
async function fetchPage(url) {
	const response = await fetch(url);
	return new DOMParser().parseFromString(await response.text(), "text/html");
}

// The page to go back to when leaving the CV: the one it was opened from, but
// only if it's on this site.
function previousPage(referrer) {
	if (referrer && new URL(referrer).origin === window.location.origin) {
		return referrer;
	}
	return "index.html";
}

// Handle the keys of the lynx-like CV page.
function startLynx() {
	const quit = document.querySelector('a[href="index.html"]');
	quit.href = previousPage(document.referrer);
	document.getElementById("print").addEventListener("click", () => {
		window.print();
	});
	document.addEventListener("keydown", (event) => {
		if (isShortcut(event)) {
			return;
		}
		if (event.key === "q") {
			quit.click();
		} else if (event.key === "p") {
			window.print();
		}
	});
}

document.addEventListener("DOMContentLoaded", () => {
	// For screen readers. XHTML 1.0 has no role attribute.
	document.getElementById("main").setAttribute("role", "main");
	if (document.getElementById("home")) {
		printDate();
		startShell(document);
	} else if (document.getElementById("prompt")) {
		// Get the files from the home page.
		fetchPage("index.html").then(startShell);
	} else {
		startLynx();
	}
});
