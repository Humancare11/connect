import { r as getUserAuthToken } from "./api-Hy3yifFV.js";
import { io } from "socket.io-client";
//#region src/socket.js
var parseTransports = (value) => {
	const transports = String(value || "").split(",").map((transport) => transport.trim()).filter(Boolean);
	return transports.length ? transports : ["polling", "websocket"];
};
var socketUrl = window.location.origin;
var currentAuthRole = "";
var socket = io(socketUrl, {
	autoConnect: false,
	path: "/socket.io/",
	transports: parseTransports(void 0),
	reconnection: true,
	timeout: 2e4,
	reconnectionDelay: 1e3,
	reconnectionDelayMax: 3e4,
	reconnectionAttempts: Infinity,
	randomizationFactor: .5,
	withCredentials: true,
	auth: { token: getUserAuthToken() }
});
function setSocketAuthRole(role) {
	currentAuthRole = role || "";
	socket.auth = { token: getUserAuthToken(currentAuthRole || void 0) };
}
if (!socket.__hcDiagnosticsInstalled) {
	socket.__hcDiagnosticsInstalled = true;
	socket.on("connect", () => {
		console.info("[socket] connected", {
			id: socket.id,
			transport: socket.io.engine?.transport?.name,
			url: socketUrl
		});
		if (socket.io.engine && !socket.io.engine.__hcUpgradeDiagnosticsInstalled) {
			socket.io.engine.__hcUpgradeDiagnosticsInstalled = true;
			socket.io.engine.on("upgrade", (transport) => {
				console.info("[socket] transport_upgraded", { transport: transport?.name });
			});
		}
	});
	socket.on("disconnect", (reason) => {
		console.warn("[socket] disconnected", { reason });
	});
	socket.on("signaling-error", (info) => {
		console.warn("[socket] signaling-error", info);
	});
	socket.on("connect_error", (err) => {
		console.error("[socket] connect_error", {
			message: err?.message,
			description: err?.description,
			context: err?.context
		});
	});
	socket.io.on("reconnect_attempt", (attempt) => {
		socket.auth = { token: getUserAuthToken(currentAuthRole || void 0) };
		console.info("[socket] reconnect_attempt", { attempt });
	});
	socket.io.on("reconnect", (attempt) => {
		console.info("[socket] reconnected", {
			attempt,
			transport: socket.io.engine?.transport?.name
		});
	});
	socket.io.on("reconnect_failed", () => {
		console.error("[socket] reconnect_failed");
	});
}
//#endregion
export { socket as default, setSocketAuthRole };
