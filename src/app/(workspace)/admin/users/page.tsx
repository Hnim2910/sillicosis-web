import { Suspense } from "react";
import { UserManagement } from "@/components/admin/UserManagement";
import { Loading } from "@/components/common/Loading";
export default function AdminUsersPage() {
  // UserManagement reads ?focus= (useSearchParams), which needs a Suspense boundary.
  return (
    <Suspense fallback={<Loading />}>
      <UserManagement />
    </Suspense>
  );
}
