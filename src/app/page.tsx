import { redirect } from "next/navigation";

/** "/" has no page of its own: members go Home, guests are sent on to /login by the middleware. */
export default function RootPage() {
  redirect("/home");
}
