import Link from "next/link";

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
      <h2>O que guardamos</h2>
      <ul className="mb-4 list-disc space-y-2 pl-5">
        <li>Os itens que você marcou ou escreveu, o café e a data.</li>
        <li>Se você sugerir um café, o nome e o endereço que escreveu.</li>
        <li>
          Um código embaralhado da sua rede combinado com aquele café, enquanto a avaliação existir.
          Ele serve para impedir avaliações repetidas e não liga um café a outro.
        </li>
        <li>
          Um código embaralhado da sua rede para limitar envios por hora, apagado depois de 24 horas
          (no máximo 48).
        </li>
      </ul>
      <p>
        O endereço IP não é guardado. A verificação contra robôs é da Cloudflare (Turnstile) e o
        mapa vem do OpenFreeMap; os dois recebem seu IP para funcionar. Sua localização no mapa fica
        só no seu aparelho.
      </p>
    </main>
  );
}
