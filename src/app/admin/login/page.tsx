import { GoogleLoginButton } from "@/components/admin/GoogleLoginButton";

export default async function AdminLogin({ searchParams }: PageProps<"/admin/login">) {
  // /auth/callback sends failed sign-ins back here with ?erro=1.
  const failed = (await searchParams).erro !== undefined;
  return (
    <>
      <h1>Entrar no painel</h1>
      <p>Área só para quem cuida do mapa.</p>
      {failed && <p role="alert">Não deu para entrar com o Google. Tente de novo.</p>}
      <GoogleLoginButton />
    </>
  );
}
