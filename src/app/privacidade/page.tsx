import Link from "next/link";

export default function Privacy() {
  return (
    <main className="mx-auto max-w-xl p-4">
      <p>
        <Link href="/">Voltar ao mapa</Link>
      </p>
      <h1>Privacidade</h1>
      <p>Não há cadastro nem texto livre nas avaliações.</p>
      <h2>O que guardamos</h2>
      <ul className="list-disc pl-5">
        <li>Os itens que você marcou, o café e a data.</li>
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
