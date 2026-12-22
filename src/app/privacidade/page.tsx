import Link from "next/link";
import { CookieChoice } from "@/components/CookieChoice";

export default function Privacy() {
  return (
    <main className="mx-auto max-w-prose px-5 py-6 leading-relaxed">
      <p>
        <Link href="/" className="button">
          ← Voltar ao mapa
        </Link>
      </p>
      <h1>Privacidade</h1>
      <p>
        Não há cadastro. O único texto que você pode escrever numa avaliação é o nome de um item,
        que só aparece no site depois de revisado.
      </p>
      <h2>Listas e amigos</h2>
      <p>
        “Quero ir”, “Já fui”, suas listas e o nome que você digita para chamar um amigo ficam só no
        seu aparelho.
      </p>
      <p>
        O link para chamar um amigo leva sua localização aproximada (uns 100 m) e seu nome depois de
        um “#”, parte que o navegador não envia ao nosso servidor. Quem receber o link, ou a quem
        ele for repassado, vê esses dados.
      </p>
      <h2>Estatísticas de uso e cookies</h2>
      <p>
        Usamos o PostHog e o Vercel Analytics para contar visitas e saber o que é usado: quais cafés
        são abertos, quais filtros são marcados e quando alguém avalia, compartilha ou sugere. Não
        gravamos a tela e não enviamos sua localização, seu nome nem o que você digita.
      </p>
      <p>
        Se você aceitar os cookies, o PostHog guarda no seu aparelho um identificador aleatório para
        saber que você voltou. Se recusar, as visitas são contadas sem guardar nada. O Vercel
        Analytics não usa cookies.
      </p>
      <CookieChoice />
      <h2>O que guardamos</h2>
      <ul className="mb-4 list-disc space-y-2 pl-5">
        <li>Os itens que você marcou ou escreveu, o café e a data.</li>
        <li>Se você sugerir um café, o nome e o endereço que escreveu.</li>
        <li>
          Um código embaralhado da sua rede combinado com aquele café, enquanto a avaliação existir.
          Ele serve para impedir avaliações repetidas e não liga um café a outro.
        </li>
        <li>
          Se você sugerir um café, um código embaralhado da sua rede para limitar sugestões por
          hora, apagado depois de 24 horas (no máximo 48).
        </li>
      </ul>
      <p>
        O endereço IP não é guardado. A verificação contra robôs é da Cloudflare (Turnstile), o mapa
        vem do OpenFreeMap e as estatísticas vão para o PostHog e a Vercel; todos recebem seu IP
        para funcionar. Sua localização no mapa fica só no seu aparelho.
      </p>
    </main>
  );
}
