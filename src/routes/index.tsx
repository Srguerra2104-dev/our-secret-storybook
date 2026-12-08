import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useCouple } from "@/hooks/use-couple";
import { AuthScreen } from "@/components/auth/auth-screen";
import { CoupleOnboarding } from "@/components/couple-onboarding";
import { MuralDashboard } from "@/components/mural/mural-dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "O diário da Catita — Nosso mural de memórias" },
      { name: "description", content: "O diário privado de Garoto Bobo e Pedra de Açúcar, com fotos, vídeos, cartas e a trilha sonora do casal." },
      { property: "og:title", content: "O diário da Catita" },
      { property: "og:description", content: "Um romance escrito a quatro mãos, entre fotografias, cartas e canções." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function LoadingPage() {
  return <main className="book-cover grid min-h-screen place-items-center text-center text-sidebar-foreground"><div><BookOpen className="mx-auto mb-5 size-10 text-gold" strokeWidth={1.2} /><p className="font-serif text-3xl">O diário da “Catita”</p><Loader2 className="mx-auto mt-5 size-5 animate-spin text-gold" /><p className="mt-2 text-xs tracking-widest text-sidebar-foreground/50">ABRINDO NOSSA HISTÓRIA</p></div></main>;
}

function Index() {
  const { user, loading } = useAuth();
  const coupleQuery = useCouple();
  if (loading) return <LoadingPage />;
  if (!user) return <AuthScreen />;
  if (coupleQuery.isLoading) return <LoadingPage />;
  if (coupleQuery.isError) return <main className="paper-surface grid min-h-screen place-items-center p-6 text-center"><div><h1 className="font-serif text-3xl font-semibold">Não conseguimos abrir o diário</h1><p className="mt-3 text-sm text-muted-foreground">Verifique sua conexão e tente novamente.</p><button type="button" className="mt-6 cursor-pointer rounded-md bg-primary px-5 py-3 text-sm text-primary-foreground" onClick={() => coupleQuery.refetch()}>Tentar novamente</button></div></main>;
  if (!coupleQuery.data) return <CoupleOnboarding />;
  return <MuralDashboard data={coupleQuery.data} />;
}
