import { t as api } from "./api-Hy3yifFV.js";
//#region src/pages/admin/userAdminActions.js
async function deleteUserAccount(userId, userName, confirm) {
	if (!await confirm({
		title: "Delete user",
		message: `Delete user "${userName}"? This cannot be undone.`,
		confirmText: "Delete",
		tone: "danger"
	})) return { done: false };
	try {
		await api.delete(`/api/admin/users/${userId}`);
		return {
			done: true,
			ok: true,
			message: "User deleted."
		};
	} catch {
		return {
			done: true,
			ok: false,
			message: "Failed to delete user."
		};
	}
}
async function approveUserDeletion(userId, userName, confirm) {
	if (!await confirm({
		title: "Approve deletion request",
		message: `Approve deletion request for "${userName}"? Their account will be permanently deleted.`,
		confirmText: "Approve and delete",
		tone: "danger"
	})) return { done: false };
	try {
		await api.put(`/api/admin/users/${userId}/delete-request/approve`, {});
		return {
			done: true,
			ok: true,
			message: "Account deletion approved and account deleted."
		};
	} catch (err) {
		return {
			done: true,
			ok: false,
			message: err?.response?.data?.msg || "Failed to approve deletion request."
		};
	}
}
async function rejectUserDeletion(userId, userName, confirm) {
	if (!await confirm({
		title: "Reject deletion request",
		message: `Reject deletion request for "${userName}"?`,
		confirmText: "Reject request"
	})) return { done: false };
	try {
		return {
			done: true,
			ok: true,
			message: "Deletion request rejected.",
			user: (await api.put(`/api/admin/users/${userId}/delete-request/reject`, {})).data?.user
		};
	} catch (err) {
		return {
			done: true,
			ok: false,
			message: err?.response?.data?.msg || "Failed to reject deletion request."
		};
	}
}
function mergeUpdatedUser(current, updated) {
	if (!updated) return current;
	return {
		...current,
		...updated,
		signupMethod: current?.signupMethod ?? updated.signupMethod
	};
}
//#endregion
export { rejectUserDeletion as i, deleteUserAccount as n, mergeUpdatedUser as r, approveUserDeletion as t };
