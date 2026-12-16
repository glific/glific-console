import { Navigate } from "react-router";
import { Spinner } from "@/components/Spinner";
import { useNavigation } from "@/features/shell/navigation";
import { NotFoundPage } from "@/routes/NotFoundPage";
import { useLibraryPages } from "./use-library-pages";

/** `/library` opens its first page this person can see. */
export function LibraryIndex() {
  const pages = useLibraryPages();
  const { isLoading } = useNavigation();
  const first = pages[0]?.target;
  if (isLoading) {
    return (
      <div className="flex justify-center p-section">
        <Spinner />
      </div>
    );
  }
  if (!first || !("to" in first)) return <NotFoundPage />;
  return <Navigate to={first.to} replace />;
}
