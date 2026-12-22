import Link from "next/link";
import { CookieChoice } from "@/components/CookieChoice";

// Set on Vercel, so the address stays out of the public repository.
const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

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
        “Quero ir”, “Já fui”, suas listas, o nome que você digita para chamar um amigo, o tema e sua
        escolha sobre cookies ficam só no seu aparelho.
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
          Se você enviar uma foto, a imagem, sem os dados de localização e da câmera. Ela só aparece
          depois de revisada.
        </li>
        <li>
          Um código embaralhado da sua rede combinado com aquele café, enquanto a avaliação existir.
          Ele serve para impedir avaliações repetidas e não liga um café a outro.
        </li>
        <li>
          Ao avaliar, sugerir um café ou enviar uma foto, um código embaralhado da sua rede para
          limitar envios, apagado depois de 24 horas (no máximo 48). Ele não diz qual café você
          avaliou.
        </li>
      </ul>
      <h2>Por quanto tempo</h2>
      <ul className="mb-4 list-disc space-y-2 pl-5">
        <li>Avaliações e fotos publicadas: enquanto estiverem no site.</li>
        <li>Sugestões e fotos em revisão: até serem aprovadas ou descartadas.</li>
        <li>
          Fotos recusadas são apagadas. Nomes de itens recusados ficam guardados, sem identificar
          quem os escreveu, para não voltarem à fila.
        </li>
      </ul>
      <h2>Quem recebe dados</h2>
      <p>
        O Supabase guarda os dados e as fotos, a Vercel hospeda o site, a Cloudflare (Turnstile)
        verifica se você não é um robô, o OpenFreeMap entrega o mapa e o PostHog e a Vercel recebem
        as estatísticas. Todos recebem seu IP para funcionar e podem processar dados fora do Brasil.
        O site não grava seu IP, mas esses serviços podem registrá-lo nos próprios logs. Sua
        localização no mapa fica só no seu aparelho.
      </p>
      <h2>Seus direitos e remoção de fotos</h2>
      <p>
        O site é mantido por uma pessoa física. Contamos visitas e limitamos envios com base no
        legítimo interesse; os cookies, só com o seu consentimento. Pela LGPD (art. 18), você pode
        pedir acesso, correção ou exclusão dos seus dados. Como não há cadastro, diga o café e a
        data: nem sempre dá para confirmar quem enviou. Você também pode reclamar à ANPD.
      </p>
      <p>
        Quer que uma foto saia do site, por ser sua, por aparecer nela ou por representar seu café?
        Diga qual é o café e o motivo. A foto pode ser retirada enquanto o pedido é analisado.
      </p>
      {CONTACT && (
        <p>
          Contato:{" "}
          <a className="underline" href={`mailto:${CONTACT}`}>
            {CONTACT}
          </a>
        </p>
      )}
    </main>
  );
}
