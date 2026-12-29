// Type commands in index.html and check what the shell answers. Run by "make shell".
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
	["", ""],
	["ls", HOME],
	["ls -lrt", HOME],
	["ls --color=auto", HOME],
	["  ls   -la  ", ALL],
	["ls -a ~/", ALL],
	["ls /home/ramon", HOME],
	["ls /usr/local/books/", BOOKS],
	["ls /etc", "ls: cannot open directory '/etc': Permission denied"],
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
	return [...document.querySelectorAll("body > p:not(.prompt)")]
		.map((p) => p.textContent)
		.join(" ")
		.replace(/\s+/g, " ")
		.trim();
}

document.addEventListener("DOMContentLoaded", () => {
	const failures = [];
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
		document.body.insertBefore(p, document.getElementById("prompt"));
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

	for (const [command, expected] of TESTS) {
		check(command, run(command), expected);
	}

	const report = document.createElement("pre");
	report.textContent =
		failures.length > 0
			? `\n${failures.join("\n")}\n\n`
			: `\nAll ${TESTS.length + 1} shell tests passed\n`;
	document.body.replaceChildren(report);
});
