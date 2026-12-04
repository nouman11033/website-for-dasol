import { redirect } from "next/navigation";
import { HOME_KINGDOM } from "@/lib/kvk/rules";

export default function Home() {
  redirect(`/kingdom/${HOME_KINGDOM}/race`);
}
