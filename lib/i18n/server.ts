import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";
import { dictionary, LANG_COOKIE, toLang } from ".";

export const getLang = cache(async () => toLang((await cookies()).get(LANG_COOKIE)?.value));
export const getDictionary = async () => dictionary(await getLang());
