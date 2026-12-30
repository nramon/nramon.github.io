// Type commands in a page with a shell and check what the shell answers. Run by "make shell".
const HOME = "DeepLearning.AI GitHub LinkedIn Mail";
const ALL = `.bash_aliases ${HOME}`;
const BOOKS =
	"The Annotated Turing The New Turing Omnibus The Computer and the Brain Computer Power and Human Reason Computer Viruses, Artificial Life and Evolution";
const CV_ALIAS = "alias cv='lynx http://localhost/~ramon/cv.html'";
const ALIASES = `alias bbs='telnet vert.synchro.net' ${CV_ALIAS} alias hack='telnet telehack.com'`;
const REFUSED = (host) =>
	`Trying ${host}... telnet: Unable to connect to remote host: Connection refused`;
const CONNECTED = (host, url) =>
	`Trying ${host}... Connected to ${host}. Escape character is '^]'. -> ${url}`;
const BBS_URL = new URL("bbs.html", document.baseURI).href;

const TESTS = [
	["ls /usr/share/doc/PRIVACY", "/usr/share/doc/PRIVACY"],
	[
		"ls /usr/share/doc",
		"ls: cannot open directory '/usr/share/doc': Permission denied",
	],
	["", ""],
	["ls", HOME],
	["ls -lrt", HOME],
	["ls --color=auto", HOME],
	["  ls   -la  ", ALL],
	["ls -a ~/", ALL],
	["ls /home/ramon", HOME],
	["ls /usr/local/books/", BOOKS],
	["ls /etc", "ls: cannot open directory '/etc': Permission denied"],
	["ls .bash_aliases", ".bash_aliases"],
	["ls -la ~/.bash_aliases", "/home/ramon/.bash_aliases"],
	["ls foo", "ls: cannot access 'foo': No such file or directory"],
	["ls GitHub/", "ls: cannot open directory 'GitHub/': Permission denied"],
	[
		'ls "/usr/local/books/The Annotated Turing"',
		"/usr/local/books/The Annotated Turing",
	],
	[
		"ls /usr/local/books/foo",
		"ls: cannot access '/usr/local/books/foo': No such file or directory",
	],
	["cat .bash_aliases", ALIASES],
	["cat ~/.bash_aliases", ALIASES],
	["alias", ALIASES],
	["alias cv", CV_ALIAS],
	["alias foo", "bash: alias: foo: not found"],
	["cat GitHub", "cat: GitHub: Is a directory"],
	["cat /etc/passwd", "cat: /etc/passwd: Permission denied"],
	["cat foo", "cat: foo: No such file or directory"],
	[
		'cat "The Annotated Turing"',
		"cat: The Annotated Turing: No such file or directory",
	],
	[
		"cat /usr/local/books/The Turing",
		"cat: /usr/local/books/The: No such file or directory cat: Turing: No such file or directory",
	],
	[
		'cat "/usr/local/books/The Annotated Turing"',
		"-> https://archive.org/details/annotatedturingg0000petz",
	],
	[
		"cat /usr/local/books/The\\ Annotated\\ Turing",
		"-> https://archive.org/details/annotatedturingg0000petz",
	],
	[
		"cat “/usr/local/books/The Annotated Turing”",
		"-> https://archive.org/details/annotatedturingg0000petz",
	],
	["cd", ""],
	["cd GitHub", "-> https://github.com/nramon"],
	["cd ~/Mail/", "-> mailto:ramon@novoasuner.com"],
	["cd /etc", "bash: cd: /etc: Permission denied"],
	["lynx", "lynx: Start file could not be found."],
	[
		"lynx http://example.com/",
		"Looking up example.com Unable to connect to remote host. lynx: Can't access startfile http://example.com/",
	],
	["hack", CONNECTED("telehack.com", "https://telehack.com/")],
	["bbs", CONNECTED("vert.synchro.net", BBS_URL)],
	["telnet telehack.com", CONNECTED("telehack.com", "https://telehack.com/")],
	["telnet", "usage: telnet host [port]"],
	[
		"telnet example.com",
		"Trying example.com... telnet: Unable to connect to remote host: Connection refused",
	],
	// Only the hosts in the list can be opened, whatever the user types.
	["telnet https://example.com/", REFUSED("https://example.com/")],
	["telnet javascript:alert(1)", REFUSED("javascript:alert(1)")],
	["telnet telehack.com.example.com", REFUSED("telehack.com.example.com")],
	["telnet telehack.com@example.com", REFUSED("telehack.com@example.com")],
	["telnet telehack.com 8080", REFUSED("telehack.com")],
	["telnet __proto__", REFUSED("__proto__")],
	["telnet constructor", REFUSED("constructor")],
	["telnet <img/src=x>", REFUSED("<img/src=x>")],
	["bbs example.com", REFUSED("vert.synchro.net")],
	[
		"cd javascript:alert(1)",
		"bash: cd: javascript:alert(1): Permission denied",
	],
	[
		"lynx javascript:alert(1)",
		"Looking up javascript:alert(1) Unable to connect to remote host. lynx: Can't access startfile javascript:alert(1)",
	],
	["foo -a", "bash: foo: command not found"],
	["toString", "bash: toString: command not found"],
	["<b>x</b>", "bash: <b>x</b>: command not found"],
	['"', 'bash: ": command not found'],
	// Last, because the shell stops listening while the CV loads.
	["cv", "Looking up localhost"],
];

// What an agent gets from the WebMCP tool.
const AGENT_TESTS = [
	["ls -a", ALL],
	["cat .bash_aliases", ALIASES],
	["cv", "Full text: https://novoasuner.com/cv.md <cv.md>"],
	["cd GitHub", "https://github.com/nramon"],
	[
		"hack",
		`${CONNECTED("telehack.com", "https://telehack.com/").replace("-> ", "")}`,
	],
	["exit", "logout"],
	["clear", ""],
	["ls /etc", "ls: cannot open directory '/etc': Permission denied"],
	["telnet javascript:alert(1)", REFUSED("javascript:alert(1)")],
	["<img src=x>", "bash: <img: command not found"],
];

// Fake WebMCP and network, to run without an agent or a server.
let tool;
Object.defineProperty(document, "modelContext", {
	configurable: true,
	value: {
		registerTool: (definition) => {
			tool = definition;
		},
	},
});
window.fetch = async (url) => ({
	text: async () => (url.endsWith(".html") ? readFile(url) : `<${url}>`),
});

// fetch can't read local files.
function readFile(url) {
	const request = new XMLHttpRequest();
	request.open("GET", url, false);
	request.send();
	return request.responseText;
}

function press(key, options) {
	document.dispatchEvent(new KeyboardEvent("keydown", { key, ...options }));
}

function type(text) {
	for (const key of text) {
		press(key);
	}
}

// Run a command on a clean screen and return its output in one line.
function run(command) {
	type("clear");
	press("Enter");
	type(command);
	press("Enter");
	return output();
}

// What is on the screen, in one line and without the prompts.
function output() {
	return [...document.querySelectorAll("#main > p:not(.prompt)")]
		.map((p) => p.textContent)
		.join(" ")
		.replace(/\s+/g, " ")
		.trim();
}

document.addEventListener("DOMContentLoaded", async () => {
	const failures = [];
	const isHome = document.getElementById("home") !== null;
	const policy = new DOMParser()
		.parseFromString(readFile("privacy.html"), "text/html")
		.getElementById("privacy")
		.textContent.replace(/\s+/g, " ")
		.trim();
	// Outside the home page, the shell has to load the files first.
	for (let i = 0; i < 1000 && !tool; i++) {
		await null;
	}
	function check(name, actual, expected) {
		if (actual !== expected) {
			failures.push(
				`FAIL ${name}\n  got:      ${actual}\n  expected: ${expected}`,
			);
		}
	}

	// Show the links instead of opening them.
	HTMLAnchorElement.prototype.click = function () {
		const p = document.createElement("p");
		p.textContent = `-> ${this.href}`;
		const prompt = document.getElementById("prompt");
		prompt.parentNode.insertBefore(p, prompt);
	};

	// Shortcuts must reach the browser, but AltGr and Option type characters.
	press("r", { ctrlKey: true });
	press("d", { altKey: true });
	press("\\", { ctrlKey: true, altKey: true, modifierAltGraph: true });
	press("~", { altKey: true });
	press("x");
	press("Backspace");
	const typed = document.getElementById("prompt").textContent;
	check("special keys", typed, "ramon@novoasuner:~$ \\~|");
	press("Enter");

	// Tapping the screen brings up the keyboard, but only on touch screens.
	const keyboard = document.querySelector(".keyboard");
	const main = document.getElementById("main");
	for (const touch of [false, true]) {
		window.matchMedia = () => ({ matches: touch });
		main.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		check(
			`tap: touch ${touch}`,
			String(document.activeElement === keyboard),
			String(touch),
		);
	}

	// Android: the text comes from the field, and Enter may be a line break.
	press("Unidentified");
	keyboard.value = "foo";
	keyboard.dispatchEvent(new Event("input"));
	check(
		"android: typing",
		document.getElementById("prompt").textContent,
		"ramon@novoasuner:~$ foo|",
	);
	keyboard.dispatchEvent(
		new InputEvent("beforeinput", {
			inputType: "insertLineBreak",
			cancelable: true,
		}),
	);
	check(
		"android: enter",
		`${document.getElementById("prompt").previousSibling.textContent}${keyboard.value}`,
		"bash: foo: command not found",
	);
	keyboard.blur();

	// The user sees what the agent runs, and doesn't lose what they were typing.
	type("cle");
	await tool.execute({ command: "ls -a" });
	const prompts = [...document.querySelectorAll("#main > .prompt")];
	check(
		"agent: echo",
		prompts
			.slice(-2)
			.map((p) => p.textContent)
			.join(" "),
		"ramon@novoasuner:~$ ls -a ramon@novoasuner:~$ cle|",
	);
	type("ar");
	press("Enter");

	// Exit reloads the home page, and goes back to it from the others.
	let destination = "";
	window.navigation.addEventListener(
		"navigate",
		(event) => {
			event.preventDefault();
			destination = `${event.navigationType} ${event.destination.url}`;
		},
		{ once: true },
	);
	run("exit");
	check(
		"exit",
		destination.replace(/^(push|replace) /, ""),
		isHome
			? `reload ${window.location.href}`
			: new URL("index.html", document.baseURI).href,
	);

	// The policy comes from its own page, so it takes a moment.
	const catPrivacy = "cat /usr/share/doc/PRIVACY";
	run(catPrivacy);
	for (let i = 0; i < 1000 && output() === ""; i++) {
		await null;
	}
	check(catPrivacy, output(), policy);
	const answer = await tool.execute({ command: catPrivacy });
	check(`agent: ${catPrivacy}`, answer.replace(/\s+/g, " "), policy);
	const { fetch } = window;
	window.fetch = () => Promise.reject(new Error("offline"));
	check(
		"cat PRIVACY: offline",
		await tool.execute({ command: catPrivacy }),
		"cat: /usr/share/doc/PRIVACY: Input/output error",
	);
	window.fetch = fetch;

	// Leaving the CV goes back to the page it was opened from, if it's ours.
	const here = window.location.href;
	for (const [referrer, expected] of [
		[here, here],
		["", "index.html"],
		["https://example.com/", "index.html"],
	]) {
		check(`quit: ${referrer}`, previousPage(referrer), expected);
	}

	for (const [command, expected] of AGENT_TESTS) {
		const output = await tool.execute({ command });
		check(`agent: ${command}`, output.replace(/\s+/g, " "), expected);
	}

	for (const [command, expected] of TESTS) {
		check(command, run(command), expected);
	}

	const report = document.createElement("pre");
	report.textContent =
		failures.length > 0
			? `\n${failures.join("\n")}\n\n`
			: `\nAll ${TESTS.length + AGENT_TESTS.length + 13} shell tests passed\n`;
	document.body.replaceChildren(report);
});
