import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, HeadContent, Scripts, type ErrorComponentProps } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider } from "@/hooks/use-auth";

function NotFoundComponent() {
  return <div className="paper-surface flex min-h-screen items-center justify-center px-4"><div className="max-w-md text-center"><p className="font-serif text-8xl text-primary">404</p><h1 className="mt-4 font-serif text-3xl font-semibold">Esta página saiu do diário</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">O endereço que você procura não existe ou foi guardado em outro capítulo.</p><Link to="/" className="mt-7 inline-flex h-11 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground">Voltar ao nosso diário</Link></div></div>;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return <div className="paper-surface flex min-h-screen items-center justify-center px-4"><div className="max-w-md text-center"><BookErrorMark /><h1 className="mt-4 font-serif text-3xl font-semibold">Esta página não pôde ser aberta</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">Tente novamente ou volte para a primeira página do diário.</p><div className="mt-7 flex justify-center gap-3"><button onClick={() => { router.invalidate(); reset(); }} className="cursor-pointer rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground">Tentar novamente</button><a href="/" className="rounded-md border border-input bg-card px-5 py-3 text-sm font-medium">Voltar ao início</a></div></div></div>;
}

function BookErrorMark() { return <span className="font-serif text-7xl text-primary">!</span>; }

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "O diário da Catita" },
      { name: "description", content: "Um diário privado de memórias, cartas e músicas para duas pessoas." },
      { name: "author", content: "Garoto Bobo" },
      { property: "og:title", content: "O diário da Catita" },
      { property: "og:description", content: "Nossa história em fotografias, cartas e canções." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=DM+Sans:wght@400;500;600;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return <QueryClientProvider client={queryClient}><AuthProvider><Outlet /><Toaster position="bottom-right" richColors closeButton /></AuthProvider></QueryClientProvider>;
}
