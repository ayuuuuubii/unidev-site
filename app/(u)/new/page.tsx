import { redirect } from "next/navigation";

// The redesign preview now lives on the home page.
export default function NewHome() {
  redirect("/");
}
