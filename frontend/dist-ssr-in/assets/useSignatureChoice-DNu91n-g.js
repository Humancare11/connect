import { V as signaturesApi } from "./EmailParts-2NS1eXzB.js";
import { i as startsTicked, t as SIGNATURES_KEY } from "./signatureUtils-BTe6TtA6.js";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
//#region src/pages/admin/email/useSignatureChoice.js
function useSignatureChoice() {
	const q = useQuery({
		queryKey: SIGNATURES_KEY,
		queryFn: signaturesApi.get,
		staleTime: 1e4,
		refetchOnWindowFocus: "always"
	});
	const signature = q.data?.signature || null;
	const [chosen, setChosen] = useState(null);
	const use = Boolean(signature?.image) && (chosen ?? startsTicked(signature));
	return {
		signature,
		loading: q.isLoading,
		use,
		setUse: setChosen
	};
}
//#endregion
export { useSignatureChoice as t };
