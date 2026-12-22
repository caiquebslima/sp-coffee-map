import { Suspense } from "react";
import { Home } from "@/components/Home";
import { getMapData } from "@/lib/places";

export default async function Page() {
  const data = await getMapData();
  return (
    // Home reads ?cafe= from the address, which needs a Suspense boundary to prerender.
    <Suspense fallback={<p className="p-4">Carregando o mapa…</p>}>
      <Home {...data} />
    </Suspense>
  );
}
