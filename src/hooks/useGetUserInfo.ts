import { useAuth } from "@/lib/auth/useAuth";

export const useGetUserInfo = () => {
  const { profile } = useAuth();
  return { fullName: profile?.name || "", email: profile?.email || "" };
};
