import { redirect } from "next/navigation";

export default async function KingdomHome({ params }: { params: Promise<{ kid: string }> }) {
  redirect(`/kingdom/${encodeURIComponent((await params).kid)}/race`);
}
