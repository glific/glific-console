import { type ResolvedPage, useNavigation } from "@/features/shell/navigation";

/** The Library's pages this person can open, from the app's navigation, so the rail and the column agree. */
export function useLibraryPages(): ResolvedPage[] {
  const navigation = useNavigation();
  const section = navigation.section("library");
  return (section && navigation.resolve(section)?.pages) ?? [];
}
