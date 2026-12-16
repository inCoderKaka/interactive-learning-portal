import { redirect } from "next/navigation";

// Keywords moved into Apply (req7), now Applications (req8): each job you add there has its own keywords.
export default function KeywordsPage() {
  redirect("/career/applications");
}
