import { Suspense } from "react";
import { GoalView } from "@/components/GoalView";

// The goal id comes from ?id=..., so this page works as a static export.
export default function GoalPage() {
  return (
    <Suspense>
      <GoalView />
    </Suspense>
  );
}
