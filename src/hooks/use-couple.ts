import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export function useCouple() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["couple", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return null;
      const { data: membership, error: membershipError } = await supabase
        .from("couple_members")
        .select("couple_id, joined_at")
        .eq("user_id", user.id)
        .maybeSingle();
      if (membershipError) throw membershipError;
      if (!membership) return null;

      const [coupleResult, profilesResult] = await Promise.all([
        supabase.from("couples").select("*").eq("id", membership.couple_id).single(),
        supabase.from("profiles").select("*").order("created_at"),
      ]);
      if (coupleResult.error) throw coupleResult.error;
      if (profilesResult.error) throw profilesResult.error;

      return { couple: coupleResult.data, membership, profiles: profilesResult.data };
    },
  });
}
