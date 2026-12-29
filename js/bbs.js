// Connect to Vertrauen, the home BBS of Synchronet, with fTelnet (https://www.ftelnet.ca/).
const options = new fTelnetOptions();
options.Hostname = "vert.synchro.net";
options.Port = 11235; // The BBS's secure WebSocket port.
options.ForceWss = true;
options.ConnectionType = "telnet";
options.Emulation = "ansi-bbs";
options.SendLocation = false;
new fTelnetClient("fTelnetContainer", options).Connect();
