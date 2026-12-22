/** Asks the running site to drop its cached data. */
export async function refreshSite() {
  const { SITE_URL, CRON_SECRET } = process.env;
  const res = SITE_URL
    ? await fetch(`${SITE_URL}/api/cron`, {
        headers: { authorization: `Bearer ${CRON_SECRET}` },
      }).catch(() => null)
    : null;
  console.log(res?.ok ? "Site atualizado." : "Não deu para atualizar o site agora (SITE_URL/CRON_SECRET).");
}
